#!/usr/bin/env node
/**
 * sync_official_wiki.mjs — エレスト官方 Wiki 每週自動同步（零依賴，Node.js 20+）
 *
 * 做三件事：
 *  1. 官方 Wiki（https://elementalstory.com/monster_<ID>/ 與 /weapon_<ID>/）
 *     從資料庫目前最大 ID + 1 往後逐號檢查，找到新角色／武器／輔助專用角色時，
 *     「只新增、不覆寫」地附加到 public/assets/db.v9.js（DB.CH / DB.WE / DB.SUP / DB.NM / DB.AA）。
 *  2. 官方 X（@elementalstory）盡力抓取（免金鑰公開端點），失敗只記錄、不讓流程失敗。
 *  3. 官方 NEWS（https://elementalstory.com/feed/ RSS，備援 /category/news-all/）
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
 *  - 不產生 DB.AU / DB.AW（自動配隊用的戰鬥模型），新角色在補上模型前不會被自動配隊選入。
 *  - 沒有新資料時不改 db.v9.js，避免產生無意義的 commit。
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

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
const OPT = parseArgs(process.argv.slice(2));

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

function parseMonsterPage(id, html) {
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

  const skillSec = sectionBetween(html, '<section class="monsterDetail_skill">', ["<section class=\"monsterDetail_ability\">", "</article>"]);
  const skills = [];
  for (const m of skillSec.matchAll(/<dl class="m0">\s*<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)) {
    skills.push({ name: stripTags(m[1]), text: stripTags(m[2]) });
  }
  const abSec = sectionBetween(html, '<section class="monsterDetail_ability">', ["<!-- 進化 -->", "</article>"]);
  const abilities = [];
  for (const m of abSec.matchAll(/<a href="\/ability_[^"]*" class="name">([\s\S]*?)<\/a>\s*<p class="m0">([\s\S]*?)<\/p>/g)) {
    abilities.push({ name: stripTags(m[1]), text: stripTags(m[2]) });
  }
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
    element: attrM ? Number(attrM[1]) : null,
    species: specM ? String(Number(specM[1])) : null,
    rarity,
    maxLv: lvM ? Number(lvM[1]) : null,
    maxHp: hpM ? Number(hpM[1].replace(/,/g, "")) : null,
    maxAtk: atkM ? Number(atkM[1].replace(/,/g, "")) : null,
    sexuality: sexM ? Number(sexM[1]) : null,
    skills,
    abilities,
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

function buildCharacterEntry(p, known, syncedAt) {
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
    s: ["待評級（官方 Wiki 自動新增，尚未人工評分）", "技能倍率：公式未標（以下技能為官方日文原文，未換算倍率）"],
    sk: [[p.id, skills, abilities]],
    x: 0,
    wikiSync: {
      addedAt: syncedAt,
      source: p.url,
      image: p.image,
      zukanNo: p.zukanNo,
      maxLv: p.maxLv,
      maxHp: p.maxHp,
      maxAtk: p.maxAtk,
      rating: "待評級",
      multiplier: "公式未標",
      relatedExisting: related,
      note: "自動新增：未建立自動配隊用戰鬥模型（DB.AU），補上前不會被自動配隊選入。",
    },
  };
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
    items.push({ source: "official-news", title, text: desc, date: taipeiFromDate(d), url: link, categories: cats });
  }
  return items;
}

function parseNewsListHtml(html) {
  const items = [];
  for (const m of html.matchAll(/<dl>\s*<a href="([^"]+)">\s*<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)) {
    const dm = stripTags(m[2]).match(/(\d{4})\.(\d{1,2})\.(\d{1,2})/);
    const date = dm ? dm[1] + "-" + dm[2].padStart(2, "0") + "-" + dm[3].padStart(2, "0") : null;
    items.push({ source: "official-news", title: stripTags(m[3]), text: "", date, url: decodeEntities(m[1]), categories: [] });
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

function extractTweetsFromJson(obj, out) {
  if (!obj || typeof obj !== "object") return;
  if (Array.isArray(obj)) {
    for (const x of obj) extractTweetsFromJson(x, out);
    return;
  }
  const id = obj.id_str || (typeof obj.id === "string" && /^\d{8,}$/.test(obj.id) ? obj.id : null);
  const text = obj.full_text || obj.text;
  if (id && typeof text === "string" && (obj.created_at || obj.user)) {
    const screen = obj.user && (obj.user.screen_name || obj.user.username);
    if (!screen || String(screen).toLowerCase() === "elementalstory") {
      const d = obj.created_at ? new Date(obj.created_at) : null;
      out.push({
        source: "official-x",
        title: text.replace(/\s+/g, " ").slice(0, 80),
        text: text,
        date: taipeiFromDate(d),
        url: "https://x.com/elementalstory/status/" + id,
      });
    }
  }
  for (const v of Object.values(obj)) if (v && typeof v === "object") extractTweetsFromJson(v, out);
}

function parseXHtmlTimeline(html) {
  const out = [];
  const next = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (next) {
    try {
      extractTweetsFromJson(JSON.parse(next[1]), out);
    } catch {}
  }
  if (!out.length && /^\s*[\[{]/.test(html)) {
    try {
      extractTweetsFromJson(JSON.parse(html), out);
    } catch {}
  }
  if (!out.length && /<item>/.test(html)) {
    for (const it of parseRss(html)) {
      const m = it.url.match(/status\/(\d+)/);
      out.push({ source: "official-x", title: it.title, text: it.text || it.title, date: it.date, url: m ? "https://x.com/elementalstory/status/" + m[1] : it.url });
    }
  }
  const seen = new Set();
  return out.filter((t) => (seen.has(t.url) ? false : (seen.add(t.url), true)));
}

async function fetchOfficialX() {
  const endpoints = [
    "https://syndication.twitter.com/srv/timeline-profile/screen-name/elementalstory",
    "https://rsshub.app/twitter/user/elementalstory",
    "https://xcancel.com/elementalstory/rss",
    "https://nitter.net/elementalstory/rss",
  ];
  const attempts = [];
  for (const ep of endpoints) {
    try {
      const r = await httpGet(ep, { timeoutMs: 15000, retries: 0 });
      const items = r.status === 200 ? parseXHtmlTimeline(r.body) : [];
      attempts.push({ endpoint: ep, status: r.status, items: items.length, note: r.status !== 200 ? stripTags(r.body).slice(0, 60) : undefined });
      if (items.length) return { ok: true, endpoint: ep, items, attempts };
    } catch (e) {
      attempts.push({ endpoint: ep, error: String((e && e.message) || e).slice(0, 120) });
    }
  }
  return { ok: false, endpoint: null, items: [], attempts };
}

function readJsonIfExists(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function buildNewsFile(prev, news, x, syncedAt) {
  const prevItems = prev && Array.isArray(prev.items) ? prev.items : [];
  const fresh = [...x.items, ...news.items];
  const byUrl = new Map();
  for (const it of fresh) byUrl.set(it.url, it);
  // 保留先前抓到、但這次來源沒回傳的舊 X 貼文（X 常常抓不到），最多保留 60 則
  for (const it of prevItems) if (!byUrl.has(it.url) && it.source === "official-x" && !x.ok) byUrl.set(it.url, it);
  const items = [...byUrl.values()].sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))).slice(0, 60);
  return {
    updatedAt: syncedAt,
    sources: {
      officialNews: { ok: news.ok, endpoint: news.endpoint, count: news.items.length, attempts: news.attempts },
      officialX: {
        ok: x.ok,
        endpoint: x.endpoint,
        count: x.items.length,
        attempts: x.attempts,
        note: x.ok ? "" : "官方 X 目前沒有可用的免登入公開端點（被限流或封鎖），改以官方 NEWS 作為替代來源。",
      },
    },
    items,
  };
}

function newsContentKey(obj) {
  if (!obj) return "";
  return JSON.stringify((obj.items || []).map((i) => [i.source, i.url, i.title, i.date]));
}

// ---------------------------------------------------------------- main
async function main() {
  const syncedAt = taipeiNow();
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
      db.CH.push(buildCharacterEntry(p, known, syncedAt));
      if (db.NM[p.id] === undefined) db.NM[p.id] = p.name;
      if (db.AA[p.id] === undefined && p.element != null) db.AA[p.id] = p.element;
      added.characters.push({ id: p.id, name: p.name, element: ELEMENT_LABEL[p.element] || p.element, rarity: p.rarity, url: p.url, relatedExisting: relatedExisting(p, known) });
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
    const mapsOk = Object.keys(nmBefore).every((k) => db.NM[k] === nmBefore[k]) && Object.keys(aaBefore).every((k) => db.AA[k] === aaBefore[k]);
    if (!prefixOk || !mapsOk) throw new Error("安全檢查失敗：既有條目被改動，已中止且不寫入。");

    summary.wiki = {
      dbSchema: "DB.CH=角色, DB.WE=武器, DB.SUP=輔助（對應需求中的 DB.M / DB.W / DB.S）",
      currentMaxMonsterId: known.maxMonster,
      currentMaxWeaponId: known.maxWeapon,
      scans: [...mScan.log, ...wScan.log],
      newCharacters: added.characters,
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
    const [news, x] = await Promise.all([fetchOfficialNews(), fetchOfficialX().catch((e) => ({ ok: false, endpoint: null, items: [], attempts: [{ error: String(e) }] }))]);
    const prev = readJsonIfExists(OPT.newsOut);
    const next = buildNewsFile(prev, news, x, syncedAt);
    const changed = newsContentKey(prev) !== newsContentKey(next) || !prev;
    // 兩個來源都失敗時，不用空資料覆蓋既有檔案
    const bothFailed = !news.ok && !x.ok;
    summary.news = {
      officialNews: { ok: news.ok, endpoint: news.endpoint, count: news.items.length, attempts: news.attempts, sample: news.items.slice(0, 5).map((i) => ({ date: i.date, title: i.title, url: i.url })) },
      officialX: { ok: x.ok, endpoint: x.endpoint, count: x.items.length, attempts: x.attempts, sample: x.items.slice(0, 5).map((i) => ({ date: i.date, title: i.title, url: i.url })) },
      outputFile: path.relative(ROOT, OPT.newsOut),
      wouldChange: changed && !bothFailed,
    };
    if (!OPT.dryRun && changed && !bothFailed) {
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
    for (const c of [...w.newCharacters, ...w.newSupports, ...w.newWeapons]) md.push("  - " + c.id + " " + c.name + " （" + c.url + "）");
  }
  if (summary.news) {
    md.push("- 官方 NEWS：" + (summary.news.officialNews.ok ? "成功 " + summary.news.officialNews.count + " 則" : "失敗"));
    md.push("- 官方 X：" + (summary.news.officialX.ok ? "成功 " + summary.news.officialX.count + " 則" : "目前抓不到（已略過，不影響流程）"));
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

main().catch((e) => {
  console.error("同步失敗：" + ((e && e.stack) || e));
  process.exit(1);
});
