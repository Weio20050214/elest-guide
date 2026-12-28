#!/usr/bin/env node
/**
 * sync_official_wiki.mjs — エレスト官方 Wiki／官方消息／外部攻略情報每 12 小時自動同步（零依賴，Node.js 20+）
 *
 * 做四件事：
 *  1. 官方 Wiki（https://elementalstory.com/monster_<ID>/ 與 /weapon_<ID>/）
 *     從資料庫目前最大 ID + 1 往後逐號檢查，找到新角色／武器／輔助專用角色時，
 *     「只新增、不覆寫」地附加到 public/assets/db.v9.js，並核對新角色的戰鬥資料。
 *  2. 官方 X（@elementalstory）盡力抓取（免費帳號索引與 X 公開嵌入驗證），失敗只記錄、不讓流程失敗。
 *  3. note.com/elest_altema（RSS，備援公開創作者 API）與 Altema エレスト（https://altema.jp/elesto/）最新更新，
 *     失敗時保留上次成功保存的項目，不讓流程失敗。
 *  4. 官方 NEWS（https://elementalstory.com/feed/ RSS，備援 /category/news-all/）
 *     與 X 的最新消息一起寫入 public/assets/official-news.json。
 *
 * 用法：
 *   node scripts/sync_official_wiki.mjs --dry-run          # 只檢查、只印結果，不寫任何檔案
 *   node scripts/sync_official_wiki.mjs                    # 有新資料才寫入
 *   選項：--db <path>  --news-out <path>  --delay <ms>  --miss-limit <n>
 *         --gap-lookback <n>（0 = 不檢查）  --skip-wiki  --skip-news  --summary <path>
 *
 * 安全原則：
 *  - 既有條目（人工查證的評級、倍率、取得方式）一律不修改。
 *  - 新條目的主觀欄位一律標「待評級」，官方沒寫的倍率一律標「公式未標」，不自行推測。
 *  - 官方技能與已核對的倍率一致，且型態能力可處理時，才新增 DB.AU。武器戰鬥模型依既有人工查核。
 *  - 沒有新資料時不改 db.v9.js，避免產生無意義的 commit。
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { compareOfficialCombat, officialSkillShape } from "./official_combat.mjs";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, "..");
const SITE = "https://elementalstory.com";
const UA = "Mozilla/5.0 (compatible; elest-guide-wei-wiki-sync/1.0; +https://elest-guide-wei.web.app)";

// ---------------------------------------------------------------- CLI
function parseArgs(argv) {
  const o = {
    dryRun: false,
    db: path.join(ROOT, "public/assets/db.v9.js"),
    newsOut: path.join(ROOT, "public/assets/official-news.json"),
    delay: 250,
    missLimit: 40,
    gapLookback: 150,
    skipWiki: false,
    skipNews: false,
    summary: process.env.GITHUB_STEP_SUMMARY || "",
    maxForward: 400,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === "--dry-run") o.dryRun = true;
    else if (a === "--db") o.db = path.resolve(next());
    else if (a === "--news-out") o.newsOut = path.resolve(next());
    else if (a === "--delay") o.delay = Math.max(0, Number(next()));
    else if (a === "--miss-limit") o.missLimit = Math.max(1, Number(next()));
    else if (a === "--gap-lookback") o.gapLookback = Math.max(0, Number(next()));
    else if (a === "--x-sweep") o.xOnly=o.sweep=true;
    else if (a === "--x-only") o.xOnly=true;
    else if (a === "--skip-wiki") o.skipWiki = true;
    else if (a === "--skip-news") o.skipNews = true;
    else if (a === "--summary") o.summary = next();
    else if (a === "--help" || a === "-h") {
      console.log("node scripts/sync_official_wiki.mjs [--dry-run] [--db path] [--news-out path] [--delay ms] [--miss-limit n] [--gap-lookback n] [--skip-wiki] [--skip-news] [--summary path]");
      process.exit(0);
    } else {
      console.error("未知參數：" + a);
      process.exit(2);
    }
  }
  return o;
}
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
const OPT = parseArgs(isMain ? process.argv.slice(2) : []);

// ---------------------------------------------------------------- utils
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");

function taipeiNow(d = new Date()) {
  const t = new Date(d.getTime() + 8 * 3600 * 1000);
  return t.toISOString().replace(/\.\d{3}Z$/, "+08:00");
}
function taipeiFromDate(d) {
  if (!(d instanceof Date) || isNaN(d)) return null;
  return taipeiNow(d);
}

const NAMED_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", middot: "・" };
function decodeEntities(s) {
  return String(s ?? "").replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, e) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return NAMED_ENTITIES[e] ?? m;
  });
}
function stripTags(html) {
  return decodeEntities(
    String(html ?? "")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/\s+/g, " ")
    .trim();
}

async function httpGet(url, { timeoutMs = 25000, retries = 2, accept = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        redirect: "manual",
        headers: { "user-agent": UA, accept, "accept-language": "ja,en;q=0.8" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.status === 503 && url.startsWith("https://altema.jp/")) return {status:503,body:await res.text()};
      if (res.status >= 500 || res.status === 429) {
        lastErr = new Error("HTTP " + res.status + " " + url);
        await sleep(1500 * (attempt + 1));
        continue;
      }
      const body = await res.text();
      return { status: res.status, body, location: res.headers.get("location") || "" };
    } catch (e) {
      lastErr = e;
      await sleep(1500 * (attempt + 1));
    }
  }
  throw lastErr || new Error("fetch failed " + url);
}

// ---------------------------------------------------------------- DB I/O
function readDb(file) {
  const src = fs.readFileSync(file, "utf8");
  const m = src.match(/^(\s*(?:const|let|var)\s+DB\s*=\s*)([\s\S]*?)(;?\s*)$/);
  if (!m) throw new Error("無法辨識 db 檔格式（預期開頭為 const DB=）：" + file);
  const body = m[2];
  const db = JSON.parse(body);
  const roundTrip = JSON.stringify(db) === body;
  return { src, prefix: m[1], suffix: m[3], body, db, roundTrip };
}
function writeDbPreserving(file, parsed, db) {
  const out = parsed.prefix + JSON.stringify(db) + (parsed.suffix || ";\n");
  const tmp = file + ".tmp-" + process.pid;
  fs.writeFileSync(tmp, out);
  fs.renameSync(tmp, file);
}

function collectKnown(db) {
  const monsters = new Set();
  const add = (set, v) => {
    const s = String(v);
    if (/^\d+$/.test(s)) set.add(s);
  };
  for (const c of db.CH || []) {
    for (const i of c.i || []) add(monsters, i);
    add(monsters, c.b);
    for (const f of c.f || []) add(monsters, f[0]);
  }
  for (const s of db.SUP || []) add(monsters, s.i);
  for (const k of ["NM", "AU", "AS", "AA"]) for (const key of Object.keys(db[k] || {})) add(monsters, key);
  const weapons = new Set();
  for (const w of db.WE || []) add(weapons, w.i);
  for (const k of ["AW", "wp"]) for (const key of Object.keys(db[k] || {})) add(weapons, key);
  const maxOf = (set) => Math.max(0, ...[...set].map(Number));
  return { monsters, weapons, maxMonster: maxOf(monsters), maxWeapon: maxOf(weapons) };
}

// ---------------------------------------------------------------- Wiki parsing
function sectionBetween(html, startMarker, endMarkers) {
  const i = html.indexOf(startMarker);
  if (i < 0) return "";
  let end = html.length;
  for (const em of endMarkers) {
    const j = html.indexOf(em, i + startMarker.length);
    if (j >= 0 && j < end) end = j;
  }
  return html.slice(i, end);
}

export function parseMonsterPage(id, html) {
  if (!/class="monsterDetail"/.test(html) || !/class="monsterDetail_header"/.test(html)) return null;
  const nameM = html.match(/<span class="name">([\s\S]*?)<\/span>/);
  const name = nameM ? stripTags(nameM[1]) : "";
  if (!name) return null;
  const zukanM = html.match(/<span class="number">\s*(\d+)\s*<\/span>/);
  const attrM = html.match(/_monster_attribute\/MonsterAttribute_(\d+)/);
  const specM = html.match(/_monster_species\/MonsterSpecies_(\d+)/);
  const rareM = html.match(/rarityImage rare(\d+)/);
  const header = sectionBetween(html, 'class="monsterDetail_header"', ["</header>"]);
  const starCount = (header.match(/icon_star\.png/g) || []).length;
  const rarity = rareM ? Number(rareM[1]) : starCount || null;
  const lvM = html.match(/MAX Lv\s*(\d+)/);
  const hpM = html.match(/MAX HP<\/span>\s*<span>([\d,]+)<\/span>/);
  const atkM = html.match(/MAX ATK<\/span>\s*<span>([\d,]+)<\/span>/);
  const sexM = html.match(/iconSexuality0?(\d)/);
  const element = attrM ? Number(attrM[1]) : null;

  const skillSec = sectionBetween(html, '<section class="monsterDetail_skill">', ["<section class=\"monsterDetail_ability\">", "</article>"]);
  const skills = [];
  for (const m of skillSec.matchAll(/<a\s+href="\/actionskill_(\d+)\/"\s+class="skill-detail">([\s\S]*?)<\/a>/g)) {
    const details = m[2].match(/<dl class="m0">\s*<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/);
    if (!details) continue;
    const slot = Number(m[2].match(/\/skill_(\d+)\.png/)?.[1]);
    skills.push({ id: m[1], slot, shape: officialSkillShape(m[2], element), name: stripTags(details[1]), text: stripTags(details[2]) });
  }
  const allDetails = [...skillSec.matchAll(/<dl class="m0">\s*<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)];
  if (skills.length !== allDetails.length) {
    skills.splice(0, skills.length, ...allDetails.map(m => ({ name: stripTags(m[1]), text: stripTags(m[2]) })));
  }
  const abSec = sectionBetween(html, '<section class="monsterDetail_ability">', ["<!-- 進化 -->", "</article>"]);
  const abilities = [];
  for (const m of abSec.matchAll(/<a href="\/ability_[^"]*" class="name">([\s\S]*?)<\/a>\s*<p class="m0">([\s\S]*?)<\/p>/g)) {
    abilities.push({ name: stripTags(m[1]), text: stripTags(m[2]) });
  }
  const soulRows = [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].filter(m => /SOUL99で解放/.test(m[1]));
  const soul99 = soulRows.length === 1 ? soulRows[0][1].match(/<a href="\/ability_[^"]+" class="name">([\s\S]*?)<\/a>/)?.[1] : '';
  const evoSec = sectionBetween(html, '<section class="monsterDetail_evolution">', ["</article>"]);
  const evolutionChain = [];
  for (const m of evoSec.matchAll(/<p class="monster_list_name">\s*<a href="\/monster_(\d+)\/">([\s\S]*?)<\/a>/g)) {
    evolutionChain.push({ id: m[1], name: stripTags(m[2]) });
  }
  const assistOnly = skills.length > 0 && skills.every((s) => /発動スキル効果なし/.test(s.text));
  const assist = abilities.find((a) => /^アシスト[:：]/.test(a.name)) || null;
  return {
    kind: "monster",
    id: String(id),
    name,
    zukanNo: zukanM ? Number(zukanM[1]) : null,
    element,
    species: specM ? String(Number(specM[1])) : null,
    rarity,
    maxLv: lvM ? Number(lvM[1]) : null,
    maxHp: hpM ? Number(hpM[1].replace(/,/g, "")) : null,
    maxAtk: atkM ? Number(atkM[1].replace(/,/g, "")) : null,
    sexuality: sexM ? Number(sexM[1]) : null,
    skills,
    abilities,
    abilityLayoutOk: abilities.length > 0 && abilities.length === (abSec.match(/class="ability-annotation"/g) || []).length,
    soul99: stripTags(soul99),
    assist: assist ? { name: assist.name.replace(/^アシスト[:：]\s*/, ""), text: assist.text } : null,
    assistOnly,
    evolutionChain,
    url: SITE + "/monster_" + id + "/",
    image: SITE + "/resource/wiki_res/images/QuestMonster/monster_" + id + ".png",
  };
}

function parseWeaponRanks(section) {
  const ranks = [];
  const parts = section.split(/<div class="WeaponDetail_base">/).slice(1);
  for (const p of parts) {
    const rM = p.match(/SkillRankIcon_0?(\d+)\.png/);
    const rank = rM ? Number(rM[1]) : ranks.length + 1;
    ranks.push({ rank, html: p });
  }
  return ranks;
}

function parseWeaponPage(id, html) {
  if (!/class="monsterDetail_header2"/.test(html)) return null;
  const nameM = html.match(/<span class="name2">([\s\S]*?)<\/span>/);
  const name = nameM ? stripTags(nameM[1]) : "";
  if (!name) return null;
  const attrM = html.match(/_monster_attribute\/MonsterAttribute_(\d+)/);
  const header = sectionBetween(html, 'class="monsterDetail_header2"', ["</header>"]);
  const rarity = (header.match(/icon_star\d*\.png/g) || []).length || null;

  const skillSec = sectionBetween(html, '<section class="monsterDetail_skill">', ['<section class="monsterDetail_ability">', "</article>"]);
  const skills = parseWeaponRanks(skillSec).map((r) => {
    const tM = r.html.match(/<p class="m0"[^>]*>([\s\S]*?)<\/p>/);
    const counts = [...r.html.matchAll(/<span class="WeaponDetail_count2">([\s\S]*?)<\/span>/g)].map((m) => stripTags(m[1]));
    return { rank: r.rank, text: tM ? stripTags(tM[1]) : "", uses: counts[0] ?? "", charge: counts[1] ?? "" };
  });
  const abSec = sectionBetween(html, '<section class="monsterDetail_ability">', ['<section class="monsterDetail_customAbility">', "</article>"]);
  const abilities = parseWeaponRanks(abSec).map((r) => {
    const nM = r.html.match(/<a href="\/ability_[^"]*" class="name">([\s\S]*?)<\/a>/);
    const tM = r.html.match(/<p class="m0"[^>]*>([\s\S]*?)<\/p>/);
    return { rank: r.rank, name: nM ? stripTags(nM[1]) : "", text: tM ? stripTags(tM[1]) : "" };
  });
  const ptSec = sectionBetween(html, '<section class="monsterDetail_customAbility">', ["</article>"]);
  const pt = [];
  for (const chunk of ptSec.split(/<div class="WeaponDetail_custom">/).slice(1)) {
    const nM = chunk.match(/<a href="\/ability_[^"]*" class="name">([\s\S]*?)<\/a>/);
    const tM = chunk.match(/<p class="m0"[^>]*>([\s\S]*?)<\/p>/);
    const pM = chunk.match(/<div class="open-condition[^"]*">([\s\S]*?)<\/div>/);
    const nm = nM ? stripTags(nM[1]) : "";
    const tx = tM ? stripTags(tM[1]) : "";
    if (!nm && !tx) continue;
    pt.push({ name: nm, text: tx, pt: pM ? stripTags(pM[1]) : "" });
  }
  return {
    kind: "weapon",
    id: String(id),
    name,
    element: attrM ? Number(attrM[1]) : null,
    rarity,
    skills,
    abilities,
    pt,
    url: SITE + "/weapon_" + id + "/",
    image: SITE + "/resource/wiki_res/images/WeaponIcons/WeaponIcon_" + id + ".png",
  };
}

// ---------------------------------------------------------------- Wiki scanning
async function fetchWikiPage(kind, id) {
  const url = SITE + "/" + kind + "_" + id + "/";
  const res = await httpGet(url);
  if (res.status === 200) return { state: "found", html: res.body, url };
  if (res.status === 404) return { state: "missing", url };
  if (res.status >= 300 && res.status < 400) return { state: "missing", url, note: "redirect " + res.status + " -> " + res.location };
  return { state: "error", url, note: "HTTP " + res.status };
}

async function scanForward(kind, startId, known, parser) {
  const found = [];
  const log = [];
  let misses = 0;
  let id = startId;
  let checked = 0;
  while (misses < OPT.missLimit && checked < OPT.maxForward) {
    const page = await fetchWikiPage(kind, id);
    checked++;
    if (page.state === "error") throw new Error("官方 Wiki 回應異常：" + page.url + " " + page.note);
    if (page.state === "found") {
      misses = 0;
      const parsed = parser(id, page.html);
      if (!parsed) throw new Error("官方 Wiki 頁面格式無法解析：" + page.url);
      if (!known.has(String(id))) found.push(parsed);
    } else {
      misses++;
    }
    id++;
    await sleep(OPT.delay);
  }
  log.push({ kind, from: startId, to: id - 1, checked, stoppedBecause: misses >= OPT.missLimit ? OPT.missLimit + " consecutive misses" : "maxForward" });
  return { found, log };
}

async function scanRecentGaps(kind, maxId, known, parser) {
  const found = [];
  if (!OPT.gapLookback) return { found, checked: 0 };
  const from = Math.max(1, maxId - OPT.gapLookback + 1);
  let checked = 0;
  for (let id = from; id <= maxId; id++) {
    if (known.has(String(id))) continue;
    const page = await fetchWikiPage(kind, id);
    checked++;
    if (page.state === "error") throw new Error("官方 Wiki 回應異常：" + page.url + " " + page.note);
    if (page.state === "found") {
      const parsed = parser(id, page.html);
      if (parsed) found.push(parsed);
    }
    await sleep(OPT.delay);
  }
  return { found, checked, from, to: maxId };
}

// ---------------------------------------------------------------- DB entry builders
const ELEMENT_LABEL = { 1: "火", 2: "水", 3: "木", 4: "光", 5: "闇", 9: "無" };

function relatedExisting(parsed, known) {
  return (parsed.evolutionChain || []).filter((e) => e.id !== parsed.id && known.monsters.has(String(e.id)));
}

function buildCharacterEntry(p, known, syncedAt, comparison) {
  const related = relatedExisting(p, known);
  const skills = p.skills.map((s) => [s.name, s.text, s.text]);
  const abilities = p.abilities.map((a) => [a.name, a.text, a.text]);
  const note = related.length
    ? "官方 Wiki 進化路線顯示它與既有角色 " + related.map((r) => r.id + " " + r.name).join("、") + " 同系列，可能是既有角色的新形態；目前先獨立列出，待人工確認是否合併。"
    : "";
  return {
    i: [p.id],
    b: p.id,
    a: p.element ?? 0,
    sp: p.species ?? "0",
    r: p.rarity ?? 0,
    f: [[p.id, p.name, 0, 0, 0]],
    au: 0,
    tg: [],
    q: { k: "unk", t: "官方 Wiki 已公開這一隻。取得方式尚未查證。" + (note ? " " + note : ""), l: [p.url], c: 0 },
    s: ["待評級（官方 Wiki 自動新增，尚未人工評分）", comparison.status === 'matched' ? "技能倍率依相同的已核對技能套用" : "技能倍率或發動條件待查"],
    sk: [[p.id, skills, abilities]],
    x: p.sexuality ?? 0,
    wikiSync: {
      addedAt: syncedAt,
      source: p.url,
      image: p.image,
      zukanNo: p.zukanNo,
      maxLv: p.maxLv,
      maxHp: p.maxHp,
      maxAtk: p.maxAtk,
      rating: "待評級",
      multiplier: comparison.status === 'matched' ? "已比對技能" : "待查",
      combatComparison: { skills: comparison.slots, abilitiesToReview: comparison.issues },
      relatedExisting: related,
      note: comparison.status === 'matched' ? "已接入自動配隊。" : "可在自動配隊中搜尋並固定入隊，核對後才會參與估算。",
    },
  };
}

export function appendWikiCharacter(p, db, known, syncedAt) {
  if (p.assistOnly || known.monsters.has(p.id) || db.CH.some(c => c.i.includes(p.id)) || Object.hasOwn(db.AU, p.id)) return null;
  const comparison = compareOfficialCombat(p, db);
  db.CH.push(buildCharacterEntry(p, known, syncedAt, comparison));
  if (comparison.model) db.AU[p.id] = comparison.model;
  if (db.NM[p.id] === undefined) db.NM[p.id] = p.name;
  if (db.AA[p.id] === undefined && p.element != null) db.AA[p.id] = p.element;
  return { id: p.id, name: p.name, element: ELEMENT_LABEL[p.element] || p.element, rarity: p.rarity, url: p.url, relatedExisting: relatedExisting(p, known), combat: comparison.status, skills: comparison.slots };
}

function buildSupportEntry(p, syncedAt) {
  const assistText = p.assist ? p.assist.text : "";
  return {
    i: p.id,
    n: p.name,
    a: p.element ?? 0,
    r: p.rarity ?? 0,
    t: 0,
    z: assistText,
    j: assistText,
    an: p.assist ? p.assist.name : "",
    e: ["待評級（官方 Wiki 自動新增，尚未人工評分）"],
    q: { k: "unk", t: "官方 Wiki 已公開這一隻（輔助專用）。取得方式尚未查證。", l: [p.url], c: 0 },
    o: 0,
    u: 0,
    k: 0,
    wikiSync: { addedAt: syncedAt, source: p.url, image: p.image, zukanNo: p.zukanNo, rating: "待評級" },
  };
}

function buildWeaponEntry(p, syncedAt) {
  const bySkill = (rank) => p.skills.find((s) => s.rank === rank) || null;
  const first = bySkill(1) || p.skills[0] || { text: "", uses: "", charge: "" };
  const last = bySkill(5) || p.skills[p.skills.length - 1] || first;
  const abFor = (rank) =>
    p.abilities
      .filter((a) => a.rank === rank)
      .map((a) => a.text || a.name)
      .filter(Boolean);
  const maxRank = Math.max(0, ...p.abilities.map((a) => a.rank));
  return {
    i: p.id,
    n: p.name,
    a: p.element ?? 0,
    r: p.rarity ?? 0,
    t1: 0,
    t5: 0,
    v: [0, 0],
    p: 0,
    u: 0,
    q: { k: "unk", t: "官方 Wiki 已公開這把武器。取得方式尚未查證。", l: [p.url], c: 0 },
    s: ["待評級（官方 Wiki 自動新增，尚未人工評分）"],
    sk: [
      [first.text, first.uses, first.charge],
      [last.text, last.uses, last.charge],
    ],
    ab: [abFor(1), abFor(maxRank || 5)],
    pt: p.pt.map((x) => [x.text || x.name, x.pt]),
    wikiSync: {
      addedAt: syncedAt,
      source: p.url,
      image: p.image,
      rating: "待評級",
      multiplier: "公式未標",
      ranks: p.skills,
      note: "自動新增：未建立自動配隊用武器模型（DB.AW），補上前不會被自動配隊選入。",
    },
  };
}

// ---------------------------------------------------------------- 縮圖（只用來源 RSS／HTML 裡實際出現的 https 圖片網址，不自行推測）
const IMG_PLACEHOLDER = /1x1|trans\.gif|blank\.(?:gif|png)|spacer|pixel\.(?:gif|png)|\/emoji\/|wp-smiley|lazy(?:load)?[-_]?(?:placeholder|spinner)|loading\.(?:gif|svg)|noimage|no[-_]image/i;

function unwrapCdata(s) {
  return String(s ?? "").replace(/^\s*<!\[CDATA\[/, "").replace(/\]\]>\s*$/, "");
}

function htmlAttr(tag, name) {
  const m = String(tag).match(new RegExp("\\s" + name.replace(/[-]/g, "\\-") + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i"));
  if (!m) return "";
  return decodeEntities(m[1] ?? m[2] ?? m[3] ?? "").trim();
}

// 轉成絕對 https 網址；不是 http(s) 的（data:、javascript: 等）一律丟棄
function toHttpsImage(raw, base) {
  let u = decodeEntities(unwrapCdata(raw)).trim();
  if (!u || /^(?:data|javascript|blob|about):/i.test(u)) return null;
  try {
    const abs = new URL(u, base || undefined);
    if (abs.protocol === "http:") abs.protocol = "https:";
    if (abs.protocol !== "https:") return null;
    if (IMG_PLACEHOLDER.test(abs.href)) return null;
    return abs.href;
  } catch {
    return null;
  }
}

// 從一段 HTML 找第一張真正的圖片：延遲載入屬性優先（Altema 的 src 常是 1x1 透明佔位圖）
function imageFromHtml(html, base) {
  const h = unwrapCdata(html);
  for (const m of h.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    if (/wp-smiley/i.test(tag)) continue;
    for (const name of ["data-lazy-src", "data-src", "data-original", "data-lazy", "src"]) {
      const u = toHttpsImage(htmlAttr(tag, name), base);
      if (u) return u;
    }
    const srcset = htmlAttr(tag, "data-lazy-srcset") || htmlAttr(tag, "data-srcset") || htmlAttr(tag, "srcset");
    if (srcset) {
      const first = srcset.split(",")[0].trim().split(/\s+/)[0];
      const u = toHttpsImage(first, base);
      if (u) return u;
    }
  }
  return null;
}

// RSS <item> 內的縮圖：media:thumbnail → media:content → enclosure → content:encoded／description 內的 <img>
function imageFromRssItem(it, base) {
  const thumb = it.match(/<media:thumbnail\b([^>]*?)(?:\/>|>([\s\S]*?)<\/media:thumbnail>)/i);
  if (thumb) {
    const u = toHttpsImage(htmlAttr(thumb[1] || "", "url") || unwrapCdata(thumb[2] || "").trim(), base);
    if (u) return u;
  }
  for (const m of it.matchAll(/<media:content\b([^>]*)>/gi)) {
    const type = htmlAttr(m[1], "type");
    const medium = htmlAttr(m[1], "medium");
    if ((type && !/^image\//i.test(type)) || (medium && medium !== "image")) continue;
    const u = toHttpsImage(htmlAttr(m[1], "url"), base);
    if (u) return u;
  }
  for (const m of it.matchAll(/<enclosure\b([^>]*)>/gi)) {
    const type = htmlAttr(m[1], "type");
    const url = htmlAttr(m[1], "url");
    if (type ? !/^image\//i.test(type) : !/\.(?:jpe?g|png|webp|gif)(?:[?#]|$)/i.test(url)) continue;
    const u = toHttpsImage(url, base);
    if (u) return u;
  }
  const content = (it.match(/<content:encoded>([\s\S]*?)<\/content:encoded>/i) || [])[1] || "";
  const desc = (it.match(/<description>([\s\S]*?)<\/description>/i) || [])[1] || "";
  return imageFromHtml(content, base) || imageFromHtml(desc, base);
}

function ogImageFromHtml(html, base) {
  for (const m of String(html).matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    const prop = (htmlAttr(tag, "property") || htmlAttr(tag, "name")).toLowerCase();
    if (prop !== "og:image" && prop !== "og:image:url" && prop !== "og:image:secure_url") continue;
    const u = toHttpsImage(htmlAttr(tag, "content"), base);
    if (u) return u;
  }
  return null;
}

// 官方 NEWS：RSS 內沒有圖片時，才讀文章頁的 og:image（最多 10 篇、同時最多 3 個、每次 8 秒逾時，不重試）
async function fillOfficialNewsImages(items, prevItems) {
  const prevImg = new Map((Array.isArray(prevItems) ? prevItems : []).filter((i) => i && typeof i.image === "string" && /^https:\/\//.test(i.image)).map((i) => [i.url, i.image]));
  const todo = items.filter((i) => !i.image && /^https:\/\//.test(i.url || "")).slice(0, 10);
  let idx = 0;
  async function worker() {
    while (idx < todo.length) {
      const it = todo[idx++];
      try {
        const res = await fetch(it.url, { redirect: "follow", headers: { "user-agent": UA, accept: "text/html,*/*;q=0.8" }, signal: AbortSignal.timeout(8000) });
        if (res.status === 200) it.image = ogImageFromHtml(await res.text(), it.url);
        else it._imgFetchFailed = true;
      } catch {
        it._imgFetchFailed = true;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, todo.length) }, worker));
  for (const it of items) {
    // 文章頁暫時讀不到時，沿用上次保存的縮圖，避免縮圖忽有忽無造成無意義的變更
    if (!it.image && it._imgFetchFailed && prevImg.has(it.url)) it.image = prevImg.get(it.url);
    delete it._imgFetchFailed;
    if (it.image === undefined) it.image = null;
  }
  return items;
}

// ---------------------------------------------------------------- News (official RSS + X)
function parseRss(xml) {
  const items = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const it = m[1];
    const pick = (tag) => {
      const r = it.match(new RegExp("<" + tag + "[^>]*>([\\s\\S]*?)</" + tag + ">"));
      if (!r) return "";
      return r[1].replace(/^\s*<!\[CDATA\[/, "").replace(/\]\]>\s*$/, "");
    };
    const title = stripTags(pick("title"));
    const link = decodeEntities(pick("link")).trim();
    const pub = pick("pubDate").trim();
    const desc = stripTags(pick("description")).replace(/\s*\[…\]\s*$/, "…");
    const cats = [...it.matchAll(/<category>([\s\S]*?)<\/category>/g)].map((c) => stripTags(c[1].replace(/^\s*<!\[CDATA\[/, "").replace(/\]\]>\s*$/, "")));
    const d = pub ? new Date(pub) : null;
    items.push({ source: "official-news", title, text: desc, date: taipeiFromDate(d), url: link, categories: cats, image: imageFromRssItem(it, link || SITE + "/") });
  }
  return items;
}

function parseNewsListHtml(html) {
  const items = [];
  for (const m of html.matchAll(/<dl>\s*<a href="([^"]+)">\s*<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)) {
    const dm = stripTags(m[2]).match(/(\d{4})\.(\d{1,2})\.(\d{1,2})/);
    const date = dm ? dm[1] + "-" + dm[2].padStart(2, "0") + "-" + dm[3].padStart(2, "0") : null;
    items.push({ source: "official-news", title: stripTags(m[3]), text: "", date, url: decodeEntities(m[1]), categories: [], image: imageFromHtml(m[0], SITE + "/") });
  }
  return items;
}

async function fetchOfficialNews() {
  const attempts = [];
  try {
    const r = await httpGet(SITE + "/feed/", { accept: "application/rss+xml,application/xml;q=0.9,*/*;q=0.8", retries: 1 });
    attempts.push({ endpoint: SITE + "/feed/", status: r.status });
    if (r.status === 200) {
      const items = parseRss(r.body);
      if (items.length) return { ok: true, endpoint: SITE + "/feed/", items, attempts };
    }
  } catch (e) {
    attempts.push({ endpoint: SITE + "/feed/", error: String(e && e.message || e) });
  }
  try {
    const r = await httpGet(SITE + "/category/news-all/", { retries: 1 });
    attempts.push({ endpoint: SITE + "/category/news-all/", status: r.status });
    if (r.status === 200) {
      const items = parseNewsListHtml(r.body);
      if (items.length) return { ok: true, endpoint: SITE + "/category/news-all/", items, attempts };
    }
  } catch (e) {
    attempts.push({ endpoint: SITE + "/category/news-all/", error: String(e && e.message || e) });
  }
  return { ok: false, endpoint: null, items: [], attempts };
}

// Search results supply IDs only. Never publish a reply, search snippet or
// guide annotation as an official post. Validate authorship with X oEmbed.
const profile = "https://x.com/elementalstory";
const embedEndpoint = "https://publish.x.com/oembed";
function officialIds(html) {
  const ids = new Set();
  const m=html.match(/<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/);
  if (!m) return [];
  const entries=JSON.parse(m[1])?.props?.pageProps?.pageData?.timeline?.entry;
  if(!Array.isArray(entries))return [];
  for(const row of entries){
    for(const link of [row?.url,row?.quotedTweet?.url,row?.retweetedTweet?.url]){
      const id=link?.match(/^https:\/\/(?:twitter|x)\.com\/elementalstory\/status\/(\d{18,20})(?:[/?#]|$)/i)?.[1];
      if(id)ids.add(id);
    }
    if(row?.replyMentions?.[0]?.toLowerCase()==='elementalstory' && /^\d{18,20}$/.test(row.inReplyTo))ids.add(row.inReplyTo);
  }
  return [...ids];
}
function parseEmbed(id, data) {
  const normalize = u=>String(u).replace(/^https:\/\/twitter\.com\//i,"https://x.com/").replace(/\/$/,"").toLowerCase();
  const url=profile+"/status/"+id;
  if(!/^\d{18,20}$/.test(id)||normalize(data?.author_url)!==profile||normalize(data?.url)!==url)return null;
  const html=String(data.html||"");
  const p=html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i);
  if(!p || ![...html.slice(p.index+p[0].length).matchAll(/href=["']([^"']+)["']/gi)].some(m=>normalize(m[1].split("?")[0])===url))return null;
  const body=stripTags(p[1]).replace(/(?:pic\.twitter\.com|https:\/\/t\.co)\/\w+/gi,"").trim();
  if(!body)return null;
  const ms=Number(BigInt(id)>>22n)+1288834974657;
  if(ms>Date.now()+300000)return null;
  return {source:"official-x",url,title:Array.from(body).slice(0,72).join(""),date:taipeiFromDate(new Date(ms)),verifiedBy:"x-oembed"};
}
// Discover IDs only. Pin both the official user ID and handle. An entry
// remains pending until X itself confirms the author and the exact link.
const accountSearch="https://search.yahoo.co.jp/realtime/search?p=id%3Aelementalstory";
const accountId="2903364398";
const days30=30*86400000;
function readPage(body,first){
  const json=first?JSON.parse(body.match(/<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/)?.[1]||"null")?.props?.pageProps?.pageData:JSON.parse(body);
  const timeline=json?.timeline;
  if(!Array.isArray(timeline?.entry))throw Error("timeline format");
  return timeline;
}
function matchesAccount(row){
  return row?.screenName?.toLowerCase()==="elementalstory"&&String(row.userId)===accountId&&typeof row.id==="string"&&/^\d{18,20}$/.test(row.id)&&String(row.url).split("?")[0].toLowerCase()===profile+"/status/"+row.id;
}
function recent(id){
  if(!/^\d{18,20}$/.test(id))return false;
  const age=Date.now()-(Number(BigInt(id)>>22n)+1288834974657);
  return age>=-300000&&age<=days30;
}
async function collectAccount(previous,deep){
  const attempts=[],refs=new Set(),seen=new Set();
  let cursor="",scanned=0,pages=0,end=false,interrupted=false,overlap=false;
  const known=new Map((previous?.items||[]).filter(i=>i.source==="official-x"&&i.verifiedBy==="x-oembed"&&i.url.startsWith(profile+"/status/")).map(i=>[i.url.split("/").pop(),i]));
  for(const id of previous?.sources?.officialX?.pending||[])if(recent(id))refs.add(id);
  for(let n=0;n<40;n++){
    const endpoint=n?"https://search.yahoo.co.jp/realtime/api/v1/pagination?p=id%3Aelementalstory&rkf=3&b="+scanned+"&oldestTweetId="+cursor:accountSearch;
    try{
      const r=await httpGet(endpoint,{timeoutMs:18000,retries:0});
      if(r.status!==200)throw Error("HTTP "+r.status);
      const timeline=readPage(r.body,n===0),rows=timeline.entry;
      if(!rows.length){end=!!n;interrupted=!n;break}
      const valid=rows.filter(matchesAccount);
      if(!valid.length)throw Error("account not found");
      const ids=valid.map(i=>i.id);
      if(ids.every(id=>seen.has(id)))throw Error("pagination stalled");
      for(const id of ids){
        seen.add(id);
        if(recent(id))refs.add(id);
        if(known.has(id))overlap=true;
      }
      scanned+=rows.length;pages++;
      cursor=rows.at(-1).id;
      if(!/^\d{18,20}$/.test(cursor))throw Error("invalid cursor");
      if(!recent(cursor)||Number(timeline.head?.totalResultsAvailable)===rows.length){end=true;break}
      if(!deep&&overlap&&n>=1)break;
      await sleep(500);
    }catch(e){interrupted=true;attempts.push({endpoint:accountSearch,error:String(e.message).slice(0,60)});break}
  }
  attempts.push({endpoint:accountSearch,pages,scanned,unique:seen.size,deep,end,overlap,interrupted});
  if(deep||!pages){
    for(const q of ["#エレスト","@elementalstory","エレスト"]){
      const endpoint="https://search.yahoo.co.jp/realtime/search?p="+encodeURIComponent(q);
      try{
        const r=await httpGet(endpoint,{timeoutMs:13000,retries:0});
        if(r.status===200)for(const id of officialIds(r.body))if(recent(id))refs.add(id);
      }catch{}
    }
  }
  const ids=[...refs].filter(id=>!known.has(id)).sort().reverse();
  const pending=new Set(ids),items=[],statuses={};
  for(let i=0;i<ids.length;i+=3){
    await Promise.all(ids.slice(i,i+3).map(async id=>{
      try{
        const ep=embedEndpoint+"?url="+encodeURIComponent(profile+"/status/"+id);
        const res=await fetch(ep,{redirect:"error",signal:AbortSignal.timeout(14000),headers:{accept:"application/json"}});
        statuses[res.status]=(statuses[res.status]||0)+1;
        if(res.ok){
          const data=await res.json(),item=parseEmbed(id,data);
          if(item){items.push(item);pending.delete(id)}
          else if(!seen.has(id)&&data.author_url)pending.delete(id);
        }else if(!seen.has(id)&&[403,404,410].includes(res.status)&&!previous?.sources?.officialX?.pending?.includes(id))pending.delete(id);
      }catch{statuses.error=(statuses.error||0)+1}
    }));
    if(statuses[429]||statuses.error>=6)break;
    if(i+3<ids.length)await sleep(650);
  }
  items.sort((a,b)=>b.date.localeCompare(a.date));
  attempts.push({endpoint:embedEndpoint,statuses,items:items.length});
  const verified=refs.size-ids.length+items.length;
  const pinned=new Set([...(previous?.sources?.officialX?.unavailable||[]),...seen]);
  return {ok:verified>0,partial:true,endpoint:accountSearch,items,attempts,verified,pages,pending:[...pending],unavailable:[...pending].filter(id=>pinned.has(id)),interrupted:interrupted||(!end&&(deep||!overlap)),deep,end};
}

// ---------------------------------------------------------------- note.com（elest_altema）＋ Altema（altema.jp/elesto）
const NOTE_RSS = "https://note.com/elest_altema/rss";
const NOTE_API = "https://note.com/api/v2/creators/elest_altema/contents?kind=note&page=";
const ALTEMA_PAGES = [
  { url: "https://altema.jp/elesto/", category: "首頁最新更新" },
  { url: "https://altema.jp/elesto/shinmonster", category: "新モンスター" },
  { url: "https://altema.jp/elesto/saikyou", category: "最強ランキング" },
];
const NOTE_LIMIT = 36;
const ALTEMA_LIMIT = 20;

function cleanSummary(html, max = 140) {
  let t = stripTags(String(html ?? "").replace(/^\s*<!\[CDATA\[/, "").replace(/\]\]>\s*$/, ""));
  t = t.replace(/続きをみる\s*$/, "").trim();
  return t.length > max ? t.slice(0, max) + "…" : t;
}

function parseNoteRss(xml) {
  const items = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const it = m[1];
    const pick = (tag) => {
      const r = it.match(new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag + ">"));
      if (!r) return "";
      return r[1].replace(/^\s*<!\[CDATA\[/, "").replace(/\]\]>\s*$/, "");
    };
    const title = stripTags(pick("title"));
    const url = decodeEntities(pick("link") || pick("guid")).trim();
    const pub = pick("pubDate").trim();
    if (!title || !/^https:\/\/note\.com\//.test(url)) continue;
    items.push({ source: "note-elest-altema", date: pub ? taipeiFromDate(new Date(pub)) : null, title, url, summary: cleanSummary(pick("description")), image: imageFromRssItem(it, url) });
  }
  return items;
}

function parseNoteApi(jsonText) {
  const j = JSON.parse(jsonText);
  const contents = j && j.data && Array.isArray(j.data.contents) ? j.data.contents : [];
  const items = [];
  for (const c of contents) {
    const url = typeof c.noteUrl === "string" ? c.noteUrl : "";
    const title = typeof c.name === "string" ? c.name.trim() : "";
    if (!title || !/^https:\/\/note\.com\//.test(url)) continue;
    const d = c.publishAt ? new Date(c.publishAt) : null;
    items.push({ source: "note-elest-altema", date: taipeiFromDate(d), title, url, summary: cleanSummary(c.description || c.body || ""), image: toHttpsImage(typeof c.eyecatch === "string" ? c.eyecatch : "", url) });
  }
  return { items, isLastPage: !!(j && j.data && j.data.isLastPage) };
}

function dedupeByUrl(items) {
  const seen = new Map();
  const out = [];
  for (const it of items) {
    const prev = seen.get(it.url);
    if (prev) {
      if (!prev.image && it.image) prev.image = it.image;
      continue;
    }
    seen.set(it.url, it);
    out.push(it);
  }
  return out;
}

async function fetchNoteElestAltema() {
  const attempts=[], merged=[];
  async function read(endpoint,rss) {
    try{
      const r=await httpGet(endpoint,{accept:rss?"application/rss+xml,application/xml":"application/json",retries:1});
      const data=r.status!==200 ? {items:[],isLastPage:true} : rss ? {items:parseNoteRss(r.body)} : parseNoteApi(r.body);
      const valid=data.items.filter(i=>/^https:\/\/note\.com\/elest_altema\/n\/n[0-9a-f]+$/.test(i.url)&&i.date);
      attempts.push({endpoint,status:r.status,items:valid.length});
      merged.push(...valid);
      return valid.length && !data.isLastPage;
    }catch{attempts.push({endpoint,error:"攻略文章暫時無法讀取"});return false}
  }
  await Promise.all([read(NOTE_RSS,true),(async()=>{
    for(let n=1;n<=6;n++)if(!await read(NOTE_API+n,false))break;
  })()]);
  const items=dedupeByUrl(merged).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,NOTE_LIMIT);
  return {ok:!!items.length,endpoint:attempts.find(a=>a.items&&a.endpoint===NOTE_RSS)?.endpoint||attempts.find(a=>a.items)?.endpoint||null,items,attempts};
}

function isMaintenancePage(body) {
  return /臨時メンテナンスのお知らせ/.test(body) || /ただいま、システムの安定運用のための臨時メンテナンス/.test(body);
}

function normalizeAltemaUrl(href) {
  let u = decodeEntities(href).trim();
  if (u.startsWith("//")) u = "https:" + u;
  else if (u.startsWith("/")) u = "https://altema.jp" + u;
  u = u.replace(/^http:\/\//, "https://").replace(/^https:\/\/www\.altema\.jp\//, "https://altema.jp/");
  u = u.split("#")[0];
  return /^https:\/\/altema\.jp\/elesto(\/|$)/.test(u) ? u : "";
}

function dateFromText(text, fallbackYear) {
  let m = text.match(/(20\d{2})[\/.\-年](\d{1,2})[\/.\-月](\d{1,2})/);
  if (m) return m[1] + "-" + m[2].padStart(2, "0") + "-" + m[3].padStart(2, "0");
  m = text.match(/(?:^|[^\d\/.])(\d{1,2})\/(\d{1,2})(?:[^\d\/]|$)/);
  if (m && fallbackYear && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31) return fallbackYear + "-" + m[1].padStart(2, "0") + "-" + m[2].padStart(2, "0");
  return null;
}

// 從 Altema 頁面擷取「最新更新」清單：只收錄頁面上實際存在的 altema.jp/elesto 連結與文字，不推測。
function parseAltemaPage(html, pageCategory) {
  const items = [];
  // 優先只看「更新／新着／最新」相關區塊；找不到時退回掃描整頁連結。
  const blocks = [];
  for (const m of html.matchAll(/<(section|div|ul|dl)[^>]*(?:class|id)="[^"]*(?:update|koushin|news|new-?arrival|newarticle|new_article|latest|history)[^"]*"[^>]*>([\s\S]*?)<\/\1>/gi)) blocks.push(m[2]);
  const scopes = blocks.length ? blocks : [html];
  for (const scope of scopes) {
    for (const m of scope.matchAll(/<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
      const url = normalizeAltemaUrl(m[1]);
      const title = stripTags(m[2]);
      if (!url || !title || title.length < 2) continue;
      if (/^(もっと見る|一覧|続きを読む|TOP|トップ|戻る)$/.test(title)) continue;
      // 日期：同一列（li/dd/tr/p）內、連結前後的文字
      const start = Math.max(0, m.index - 220);
      const before = scope.slice(start, m.index);
      const rowStart = Math.max(before.lastIndexOf("<li"), before.lastIndexOf("<dd"), before.lastIndexOf("<tr"), before.lastIndexOf("<p"));
      const after = scope.slice(m.index + m[0].length, m.index + m[0].length + 160);
      const rowEnd = after.search(/<\/li>|<\/dd>|<\/tr>|<\/p>/);
      const ctx = stripTags((rowStart >= 0 ? before.slice(rowStart) : before.slice(-80)) + " " + (rowEnd >= 0 ? after.slice(0, rowEnd) : after.slice(0, 40)));
      const yearM = ctx.match(/20\d{2}/);
      const date = dateFromText(ctx, yearM ? yearM[0] : null);
      // 縮圖：優先用連結內的 <img>（Altema 卡片的真實圖在 data-lazy-src），其次同一列（li/dd/tr）內的 <img>
      const rowHtml = (rowStart >= 0 ? before.slice(rowStart) : "") + m[0] + (rowEnd >= 0 ? after.slice(0, rowEnd) : "");
      const image = imageFromHtml(m[2], "https://altema.jp/") || imageFromHtml(rowHtml, "https://altema.jp/");
      items.push({ source: "altema", date, title, url, category: pageCategory, inUpdates:!!blocks.length, image });
    }
  }
  return dedupeByUrl(items);
}

async function fetchAltemaElest() {
  const attempts = [];
  const collected = [];
  let endpoint = null;
  let maintenance = false;
  for (const pg of ALTEMA_PAGES) {
    try {
      const r = await httpGet(pg.url, { timeoutMs: 20000, retries: 1 });
      const maint = isMaintenancePage(r.body);
      if (maint) maintenance = true;
      const items = r.status === 200 && !maint ? parseAltemaPage(r.body, pg.category).filter(it=>it.date || it.inUpdates) : [];
      const note = r.status !== 200 ? (maint ? "臨時メンテナンス中（HTTP " + r.status + "）" : stripTags(r.body).slice(0, 60)) : maint ? "臨時メンテナンス中" : undefined;
      attempts.push({ endpoint: pg.url, status: r.status, items: items.length, note });
      if (items.length && !endpoint) endpoint = pg.url;
      collected.push(...items);
    } catch (e) {
      attempts.push({ endpoint: pg.url, error: String((e && e.message) || e).slice(0, 160) });
    }
  }
  // 頁面全部失敗時，再看 Altema 的 RSS（/elesto/feed）是否可用；若是維護頁，記錄維護狀態
  if (!collected.length) {
    const ep = "https://altema.jp/elesto/feed";
    try {
      // 直接讀取（503 維護頁也要看內容，不走 httpGet 的 5xx 重試）
      const res = await fetch(ep, { redirect: "manual", headers: { "user-agent": UA, accept: "application/rss+xml,application/xml;q=0.9,*/*;q=0.8" }, signal: AbortSignal.timeout(20000) });
      const r = { status: res.status, body: await res.text() };
      const maint = isMaintenancePage(r.body);
      if (maint) maintenance = true;
      const items = [];
      if (r.status === 200 && !maint && /<item>/.test(r.body)) {
        for (const m of r.body.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
          const it = m[1];
          const pick = (tag) => {
            const q = it.match(new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag + ">"));
            return q ? q[1].replace(/^\s*<!\[CDATA\[/, "").replace(/\]\]>\s*$/, "") : "";
          };
          const url = normalizeAltemaUrl(pick("link") || pick("guid"));
          const title = stripTags(pick("title"));
          const pub = pick("pubDate").trim();
          if (url && title) items.push({ source: "altema", date: pub ? taipeiFromDate(new Date(pub)) : null, title, url, category: "RSS", image: imageFromRssItem(it, url) });
        }
      }
      attempts.push({ endpoint: ep, status: r.status, items: items.length, note: maint ? "臨時メンテナンス中（HTTP " + r.status + "）" : r.status !== 200 ? stripTags(r.body).slice(0, 60) : undefined });
      if (items.length) {
        endpoint = ep;
        collected.push(...items);
      }
    } catch (e) {
      attempts.push({ endpoint: ep, error: String((e && e.message) || e).slice(0, 160) });
    }
  }
  // 合併：同一網址只留一次；有日期者依日期新到舊，沒日期者維持頁面出現順序
  const merged = dedupeByUrl(collected);
  const dated = merged.filter((i) => i.date).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const undated = merged.filter((i) => !i.date);
  const items = [...dated, ...undated].slice(0, ALTEMA_LIMIT);
  if (items.length) return { ok: true, endpoint, items, attempts, maintenance };
  return { ok: false, endpoint: null, items: [], attempts, maintenance };
}

function readJsonIfExists(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function prevSourceItems(prev, key, legacySource) {
  const src = prev && prev.sources && prev.sources[key];
  if (src && Array.isArray(src.items)) return src.items;
  if (legacySource && prev && Array.isArray(prev.items)) return prev.items.filter((i) => i.source === legacySource);
  return [];
}

// 來源失敗時保留上次成功存下的項目，不清空
function resolveSource(prev, key, res, legacySource) {
  const prevItems = prevSourceItems(prev, key, legacySource);
  if (res.ok && res.items.length) return { items: res.items, preserved: false, prevItems };
  return { items: prevItems, preserved: prevItems.length > 0, prevItems };
}

function buildNewsFile(prev, news, x, syncedAt, note = null, altema = null) {
  const prevItems = [...prevSourceItems(prev, "officialX", "official-x"), ...prevSourceItems(prev, "officialNews", "official-news")];
  const fresh = [...x.items, ...news.items];
  const byUrl = new Map();
  for (const it of fresh) byUrl.set(it.url, it);
  // 保留先前抓到、但這次來源沒回傳的舊 X 貼文（X 常常抓不到），按最近 30 天保留
  for (const it of prevItems) if (!byUrl.has(it.url) && it.source === "official-x" && (!x.ok || x.partial) && (!x.ok || Date.parse(it.date)>Date.now()-30*86400000)) byUrl.set(it.url, it);
  // 官方 NEWS 這次失敗時，保留上次存下的官方 NEWS
  for (const it of prevItems) if (!byUrl.has(it.url) && it.source === "official-news" && !news.ok) byUrl.set(it.url, it);
  const ordered=[...byUrl.values()].sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
  const items=ordered;
  const sources = {
    officialNews: { ok: news.ok, endpoint: news.endpoint, count: news.items.length, attempts: news.attempts },
    officialX: {
      ok: x.ok,
      partial: !!x.partial && x.ok,
      verifiedCount: x.verified??x.items.length,
      pending: x.pending??prev?.sources?.officialX?.pending??[],
      unavailable:x.unavailable??prev?.sources?.officialX?.unavailable??[],
      pages:x.pages||0,
      interrupted:!!x.interrupted,
      checkedAt:syncedAt,
      lastSweepAt:x.deep&&x.end&&x.ok?syncedAt:prev?.sources?.officialX?.lastSweepAt||null,
      newestAt: items.find(i=>i.source==="official-x")?.date || null,
      endpoint: x.endpoint,
      count: items.filter(i => i.source === "official-x").length,
      preserved: !x.ok && items.some(i => i.source === "official-x"),
      attempts: x.attempts,
      note: x.ok ? (x.partial ? "逐篇向 X 核實官方貼文，可能未收錄所有新貼文。" : "") : "官方 X 本輪未取得新貼文。官方 NEWS 和站內引用分開顯示。",
    },
  };
  if (note) {
    const r = resolveSource(prev, "noteElestAltema", note);
    sources.noteElestAltema = {
      ok: note.ok,
      endpoint: note.endpoint,
      homepage: "https://note.com/elest_altema",
      count: r.items.length,
      preserved: r.preserved,
      attempts: note.attempts,
      items: r.items,
    };
    if (!note.ok) sources.noteElestAltema.note = r.preserved ? "note.com/elest_altema 這次抓取失敗，保留上次成功同步的文章。" : "note.com/elest_altema 這次抓取失敗，且沒有先前保存的文章。";
  }
  if (altema) {
    const r = resolveSource(prev, "altema", altema);
    sources.altema = {
      ok: altema.ok,
      endpoint: altema.endpoint,
      homepage: "https://altema.jp/elesto/",
      count: r.items.length,
      preserved: r.preserved,
      attempts: altema.attempts,
      items: r.items,
    };
    if (!altema.ok) {
      sources.altema.note = altema.maintenance
        ? "Altema（altema.jp）目前顯示「臨時メンテナンスのお知らせ」（系統臨時維護中），這次無法取得最新更新" + (r.preserved ? "，保留上次成功同步的項目。" : "。")
        : "Altema 這次抓取失敗（可能被限流或封鎖）" + (r.preserved ? "，保留上次成功同步的項目。" : "，且沒有先前保存的項目。");
    }
  }
  // 備援資訊獨立保存，不能將 note 文章或舊的 X 引用當作主站新資料。
  if (sources.altema && !sources.altema.ok && sources.noteElestAltema?.count) {
    sources.altema.fallbackSource = "noteElestAltema";
    sources.altema.fallbackCount = sources.noteElestAltema.count;
    sources.altema.note = sources.noteElestAltema.preserved
      ? "主站與 note 本輪未更新，使用先前保存資料。"
      : "主站本輪未取得文章，可使用 Altema 攻略團隊的 note。";
  }
  for (const [key, src] of Object.entries(sources)) {
    src.lastSuccessAt = src.ok ? syncedAt : prev?.sources?.[key]?.lastSuccessAt ||
      (prev?.sources?.[key]?.ok ? prev.updatedAt : null);
  }
  return { updatedAt: syncedAt, sources, items };
}

function newsContentKey(obj) {
  if (!obj) return "";
  const pick = (arr) => (Array.isArray(arr) ? arr : []).map((i) => [i.source || "", i.url || "", i.title || "", i.date || "", i.summary || "", i.category || "", i.image || ""]);
  const src = obj.sources || {};
  return JSON.stringify({
    items: pick(obj.items),
    health: ["officialX","officialNews","altema","noteElestAltema"].map(k =>
      [src[k]?.ok, src[k]?.preserved, src[k]?.fallbackSource, src[k]?.endpoint, src[k]?.count]),
    noteElestAltema: pick(src.noteElestAltema && src.noteElestAltema.items),
    altema: pick(src.altema && src.altema.items),
  });
}

// ---------------------------------------------------------------- main
async function main() {
  const syncedAt = taipeiNow();
  const prev=readJsonIfExists(OPT.newsOut);
  if(OPT.xOnly){
    if(!prev?.sources||!prev?.items)throw Error("Missing prior feed");
    const x=await collectAccount(prev,!!OPT.sweep);
    const next=buildNewsFile(prev,{ok:false,items:[]},x,syncedAt);
    const old=prev.sources.officialX, state=next.sources.officialX;
    const changed=OPT.sweep||x.items.length||old.ok!==state.ok||old.interrupted!==state.interrupted||JSON.stringify(old.pending)!==JSON.stringify(state.pending)||!old.checkedAt||Date.parse(syncedAt)-Date.parse(old.checkedAt)>6*3600000;
    console.log(JSON.stringify({added:x.items.length,pending:state.pending.length,pages:x.pages,verified:x.verified,interrupted:x.interrupted,latest:state.newestAt}));
    if(changed&&!OPT.dryRun)fs.writeFileSync(OPT.newsOut,JSON.stringify({...prev,items:next.items,sources:{...prev.sources,officialX:state}},null,2)+"\n");
    return;
  }
  const summary = { syncedAt, dryRun: OPT.dryRun, wiki: null, news: null, writes: [] };
  const parsedDb = readDb(OPT.db);
  if (!parsedDb.roundTrip) {
    console.error("警告：db.v9.js 不是可由 JSON.stringify 原樣還原的格式，為避免改動既有資料，停止寫入。");
    if (!OPT.dryRun) process.exitCode = 1;
  }
  const db = parsedDb.db;
  const before = {
    CH: JSON.stringify(db.CH),
    WE: JSON.stringify(db.WE),
    SUP: JSON.stringify(db.SUP),
    NM: JSON.stringify(db.NM),
    AA: JSON.stringify(db.AA),
    AU: JSON.stringify(db.AU),
  };
  const known = collectKnown(db);

  if (!OPT.skipWiki) {
    const mScan = await scanForward("monster", known.maxMonster + 1, known.monsters, parseMonsterPage);
    const wScan = await scanForward("weapon", known.maxWeapon + 1, known.weapons, parseWeaponPage);
    const mGaps = await scanRecentGaps("monster", known.maxMonster, known.monsters, parseMonsterPage);
    const wGaps = await scanRecentGaps("weapon", known.maxWeapon, known.weapons, parseWeaponPage);

    const newMonsters = mScan.found.filter((p) => !p.assistOnly);
    const newSupports = mScan.found.filter((p) => p.assistOnly);
    const newWeapons = wScan.found;

    const added = { characters: [], supports: [], weapons: [] };
    for (const p of newMonsters) {
      const entry = appendWikiCharacter(p, db, known, syncedAt);
      if (entry) added.characters.push(entry);
    }
    for (const p of newSupports) {
      db.SUP.push(buildSupportEntry(p, syncedAt));
      if (db.NM[p.id] === undefined) db.NM[p.id] = p.name;
      if (db.AA[p.id] === undefined && p.element != null) db.AA[p.id] = p.element;
      added.supports.push({ id: p.id, name: p.name, element: ELEMENT_LABEL[p.element] || p.element, rarity: p.rarity, url: p.url });
    }
    for (const p of newWeapons) {
      db.WE.push(buildWeaponEntry(p, syncedAt));
      added.weapons.push({ id: p.id, name: p.name, element: ELEMENT_LABEL[p.element] || p.element, rarity: p.rarity, url: p.url });
    }
    const totalNew = added.characters.length + added.supports.length + added.weapons.length;
    if (totalNew > 0) {
      db.lastWikiSync = {
        at: syncedAt,
        source: SITE,
        addedCharacters: added.characters.map((x) => x.id),
        addedSupports: added.supports.map((x) => x.id),
        addedWeapons: added.weapons.map((x) => x.id),
      };
    }

    // 驗證：既有條目完全不變（只允許在尾端附加）
    const prefixOk =
      JSON.stringify(db.CH.slice(0, JSON.parse(before.CH).length)) === before.CH &&
      JSON.stringify(db.WE.slice(0, JSON.parse(before.WE).length)) === before.WE &&
      JSON.stringify(db.SUP.slice(0, JSON.parse(before.SUP).length)) === before.SUP;
    const nmBefore = JSON.parse(before.NM);
    const aaBefore = JSON.parse(before.AA);
    const auBefore = JSON.parse(before.AU);
    const mapsOk = Object.keys(nmBefore).every((k) => db.NM[k] === nmBefore[k]) && Object.keys(aaBefore).every((k) => db.AA[k] === aaBefore[k]) &&
      Object.entries(auBefore).every(([id, unit]) => JSON.stringify(db.AU[id]) === JSON.stringify(unit));
    if (!prefixOk || !mapsOk) throw new Error("安全檢查失敗：既有條目被改動，已中止且不寫入。");

    summary.wiki = {
      dbSchema: "DB.CH=角色, DB.WE=武器, DB.SUP=輔助（對應需求中的 DB.M / DB.W / DB.S）",
      currentMaxMonsterId: known.maxMonster,
      currentMaxWeaponId: known.maxWeapon,
      scans: [...mScan.log, ...wScan.log],
      newCharacters: added.characters,
      newCombatModels: added.characters.filter(c => c.combat === 'matched').length,
      newSupports: added.supports,
      newWeapons: added.weapons,
      totalNew,
      recentGapsFoundOnWikiButNotInDb: {
        note: "這些是最大 ID 之前、資料庫沒有收錄、但官方 Wiki 有頁面的舊編號（多半是先前刻意未收錄）。只列出供人工判斷，不會自動加入。",
        monsters: mGaps.found.map((p) => ({ id: p.id, name: p.name, rarity: p.rarity, assistOnly: p.assistOnly })),
        weapons: wGaps.found.map((p) => ({ id: p.id, name: p.name, rarity: p.rarity })),
        lookback: OPT.gapLookback,
      },
      existingEntriesUnchanged: true,
    };

    if (!OPT.dryRun && totalNew > 0 && parsedDb.roundTrip) {
      writeDbPreserving(OPT.db, parsedDb, db);
      summary.writes.push(path.relative(ROOT, OPT.db));
    }
  }

  if (!OPT.skipNews) {
    const [news, x, note, altema] = await Promise.all([
      fetchOfficialNews().catch(()=>({ok:false,endpoint:null,items:[],attempts:[{error:"公告暫時無法使用"}]})),
      collectAccount(prev,true).catch((e) => ({ ok: false, endpoint: null, items: [], attempts: [{ error: String(e) }] })),
      fetchNoteElestAltema().catch((e) => ({ ok: false, endpoint: null, items: [], attempts: [{ error: String((e && e.message) || e) }] })),
      fetchAltemaElest().catch((e) => ({ ok: false, endpoint: null, items: [], attempts: [{ error: String((e && e.message) || e) }], maintenance: false })),
    ]);

    if (news.ok && news.items.length) await fillOfficialNewsImages(news.items, prevSourceItems(prev, "officialNews", "official-news"));
    for (const it of news.items) if (it.image === undefined) it.image = null;
    for (const it of note.items || []) if (it.image === undefined) it.image = null;
    for (const it of altema.items || []) if (it.image === undefined) it.image = null;
    if(note.ok) note.items=dedupeByUrl([...note.items,...prevSourceItems(prev,"noteElestAltema").filter(i=>i.url?.startsWith("https://note.com/elest_altema/n/"))]).sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,NOTE_LIMIT);
    const next = buildNewsFile(prev, news, x, syncedAt, note, altema);
    const changed = newsContentKey(prev) !== newsContentKey(next) || prev?.updatedAt !== syncedAt;
    // 所有來源都失敗時，不用空資料覆蓋既有檔案
    const bothFailed = !news.ok && !x.ok && !note.ok && !altema.ok;
    const allowWrite = !bothFailed || !!(prev && next.items.length >= (prev.items || []).length &&
      ["altema","noteElestAltema"].every(k => next.sources[k].items.length >= prevSourceItems(prev,k).length));
    summary.news = {
      officialNews: { ok: news.ok, endpoint: news.endpoint, count: news.items.length, attempts: news.attempts, sample: news.items.slice(0, 5).map((i) => ({ date: i.date, title: i.title, url: i.url })) },
      officialX: { ok: x.ok, endpoint: x.endpoint, count: x.items.length, attempts: x.attempts, sample: x.items.slice(0, 5).map((i) => ({ date: i.date, title: i.title, url: i.url })) },
      noteElestAltema: { ok: note.ok, endpoint: note.endpoint, count: next.sources.noteElestAltema.count, preserved: next.sources.noteElestAltema.preserved, attempts: note.attempts, sample: next.sources.noteElestAltema.items.slice(0, 5).map((i) => ({ date: i.date, title: i.title, url: i.url })) },
      altema: { ok: altema.ok, endpoint: altema.endpoint, count: next.sources.altema.count, preserved: next.sources.altema.preserved, maintenance: !!altema.maintenance, fallbackCount: next.sources.altema.fallbackCount || 0, attempts: altema.attempts, sample: next.sources.altema.items.slice(0, 5).map((i) => ({ date: i.date, title: i.title, url: i.url, category: i.category })) },
      outputFile: path.relative(ROOT, OPT.newsOut),
      wouldChange: changed && allowWrite,
    };
    if (!OPT.dryRun && changed && allowWrite) {
      fs.writeFileSync(OPT.newsOut, JSON.stringify(next, null, 2) + "\n");
      summary.writes.push(path.relative(ROOT, OPT.newsOut));
    }
  }

  // ---- output
  console.log(JSON.stringify(summary, null, 2));
  const md = [];
  md.push("## エレスト官方資料同步" + (OPT.dryRun ? "（dry-run，未寫入）" : ""));
  md.push("");
  md.push("- 執行時間：" + syncedAt + "（台北時間）");
  if (summary.wiki) {
    const w = summary.wiki;
    md.push("- 目前資料庫最大角色 ID：" + w.currentMaxMonsterId + "；最大武器 ID：" + w.currentMaxWeaponId);
    md.push("- 新角色：" + w.newCharacters.length + "；新輔助專用：" + w.newSupports.length + "；新武器：" + w.newWeapons.length);
    md.push("- 可試算的新角色：" + w.newCombatModels + "；技能或能力待查：" + (w.newCharacters.length - w.newCombatModels));
    for (const c of [...w.newCharacters, ...w.newSupports, ...w.newWeapons]) md.push("  - " + c.id + " " + c.name + " （" + c.url + "）");
  }
  if (summary.news) {
    md.push("- 官方 NEWS：" + (summary.news.officialNews.ok ? "成功 " + summary.news.officialNews.count + " 則" : "失敗"));
    md.push("- 官方 X：" + (summary.news.officialX.ok ? "成功 " + summary.news.officialX.count + " 則" : "目前抓不到（已略過，不影響流程）"));
    if (summary.news.noteElestAltema) {
      const n = summary.news.noteElestAltema;
      md.push("- note.com/elest_altema：" + (n.ok ? "成功 " + n.count + " 篇" : n.preserved ? "這次抓不到，保留上次 " + n.count + " 篇" : "這次抓不到（0 篇）"));
    }
    if (summary.news.altema) {
      const a = summary.news.altema;
      if(a.fallbackCount) md.push("- Altema 主站未更新，note 備援 " + a.fallbackCount + " 篇");
      else md.push("- Altema（altema.jp/elesto）：" + (a.ok ? "成功 " + a.count + " 則" : (a.maintenance ? "網站臨時維護中" : "這次抓不到") + (a.preserved ? "，保留上次 " + a.count + " 則" : "（0 則，不影響流程）")));
    }
  }
  md.push("- 寫入檔案：" + (summary.writes.length ? summary.writes.join(", ") : "無"));
  console.log("\n" + md.join("\n"));
  if (OPT.summary) {
    try {
      fs.appendFileSync(OPT.summary, md.join("\n") + "\n");
    } catch {}
  }
  if (process.env.GITHUB_OUTPUT) {
    const lines = [];
    if (summary.wiki) lines.push("new_wiki_entries=" + summary.wiki.totalNew);
    if (summary.news) lines.push("x_ok=" + summary.news.officialX.ok, "news_ok=" + summary.news.officialNews.ok);
    try {
      fs.appendFileSync(process.env.GITHUB_OUTPUT, lines.join("\n") + "\n");
    } catch {}
  }
}

if (isMain) main().catch((e) => {
  console.error("同步失敗：" + ((e && e.stack) || e));
  process.exit(1);
});
