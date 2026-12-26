#!/usr/bin/env node
/* sync_tier_list.mjs — エレスト「評價榜」（クエスト最強榜＋競技場最強榜）自動同步
 *
 * 來源優先順序：
 *  1. Altema 最強キャラランキング https://altema.jp/elesto/saikyou
 *     （同一頁含「クエストランキング」與「アリーナランキング」兩個表格，HTML 內有角色名稱與 /elesto/chara/<id> 連結）
 *  2. Altema 維護期間，Altema 官方導向的 note.com/elest_altema「【エレスト】最強キャラランキング」
 *     https://note.com/elest_altema/n/n4c19a19a39a0
 *     該文章的榜單是「圖片」，沒有文字表格。Node 內建功能無法可靠讀圖，因此本腳本：
 *       - 讀取文章（公開 API）取得標題、發布時間、各圖片網址與所屬段落標題；
 *       - 若圖片組合與下方「已人工逐張核對」的轉錄版本完全相同，就採用該轉錄資料；
 *       - 若圖片有更新（Altema 改榜），不猜測新內容：保留上一份 tier-list.json，並回報 noteChanged=true。
 *  兩個來源都失敗時保留上一份資料，不寫入空榜。
 *
 * 用法：node scripts/sync_tier_list.mjs [--dry-run]
 * 零額外套件：只用 Node.js 內建 fetch / fs / path。
 * 每次保存檢查時間和來源狀態，未取得新榜時保留已核對的內容。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DB_PATH = path.join(ROOT, "public", "assets", "db.v9.js");
const OUT_PATH = path.join(ROOT, "public", "assets", "tier-list.json");
const DRY = process.argv.includes("--dry-run");

const ALTEMA_RANK_URL = "https://altema.jp/elesto/saikyou";
const NOTE_RSS = "https://note.com/elest_altema/rss";
const NOTE_RANK_KEY = "n4c19a19a39a0";
const NOTE_RANK_URL = "https://note.com/elest_altema/n/" + NOTE_RANK_KEY;
const NOTE_API = (key) => "https://note.com/api/v3/notes/" + key;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

/* ------------------------------------------------------------------ */
/* note.com 圖片榜單的人工核對轉錄（2026-12-26 逐張放大核對，並與總覽圖的每階人數比對一致） */
/* 圖片順序＝文章內出現順序。每張圖對應的段落由文章標題決定，這裡記錄核對當時的段落標題以供比對。 */
const NOTE_TRANSCRIPTION = {
  articleKey: NOTE_RANK_KEY,
  verifiedAt: "2026-12-26",
  images: [
    "https://assets.st-note.com/img/1797999506-AOLGB2I17F6Chxbl98KgmEZD.png",
    "https://assets.st-note.com/img/1797999738-GsJEBYfHm4riSgOqjVo2ZM1c.png",
    "https://assets.st-note.com/img/1797999776-UVnKAHxPouXg8WQ9DTlS4O65.png",
    "https://assets.st-note.com/img/1797999874-WELOx5qakzho7Qd6TUDiwnSK.png",
    "https://assets.st-note.com/img/1797999881-WvrkJphqZtVzC01sTMcIdQFa.png",
    "https://assets.st-note.com/img/1797999895-bTOnI8Z9JrBUpRwKPqif6GHo.png",
    "https://assets.st-note.com/img/1797999925-ST2QjCBnFGZ6aLr7503Athxo.png",
    "https://assets.st-note.com/img/1797999935-ecXHirGT8mt2DQ1A9WpwI57O.png",
    "https://assets.st-note.com/img/1797999946-D3NCZVzcit0qWQ9GUSphJjax.png",
    "https://assets.st-note.com/img/1797999963-SOqUNMZGnJIsWAuEchp8f0Rx.png",
    "https://assets.st-note.com/img/1797999984-5xWfscVA1CJ3EIvY6iarblZO.png",
    "https://assets.st-note.com/img/1798000004-N758HVvxzfLjTDtOIGKCJkrh.png",
    "https://assets.st-note.com/img/1798000134-OR8bXunEcVyYAoJTUhZF20Mw.png",
    "https://assets.st-note.com/img/1798000149-yUbMnsrif3wZt9QhWSK15Nex.png",
    "https://assets.st-note.com/img/1798000164-9z23SFwvGjBn1o5PML0cTJVX.png",
    "https://assets.st-note.com/img/1798000178-lzyep7BFYSPr4jJDgdVxwEqZ.png",
    "https://assets.st-note.com/img/1798000191-PDnaSp5qgzMbdTxk3IFuH1i0.png",
    "https://assets.st-note.com/img/1798000209-d81JX6lBYNjvCzSubmOKytUx.png",
  ],
  quest: [
    { rank: "SSS", names: ["ミラクロア・モルス・オリジン", "ジェダル・モルス・オリジン", "ブリテンの王・アーサー", "守護妖精ヴィヴィアン", "アマミキヨ", "ティファレト", "リアーナ", "聖女レアー", "真紅のエリス", "電撃姫 御坂美琴", "原子崩し 麦野沈利", "トナカイメイジー", "星飾りのラプンツェル", "星降る童話のグリム", "星雪のシンデレラ"] },
    { rank: "SS", names: ["姫", "トーチャー・トルチュール", "ウィス", "ハルドラ・モルス・オリジン", "アルタリア・モルス・オリジン", "アンガ・モルス・オリジン", "禁断の恋ギネヴィア", "アクエリアス", "追憶の司書レディア", "時空の裁断者エテルナ", "ギロチン", "司波達也", "司波深雪", "ゲブラー", "ケテル", "ビナー", "コラプサー", "ナーベラル・ガンマ(バニーver.)", "シャルティア(バニーver.)", "リアーナ&キキ(ハロウィンver.)", "魔術師カリバーン", "狂戦士ナラカ", "風紀委員 白井黒子", "天真爛漫 佐天涙子", "心理掌握 食蜂操祈", "金髪碧眼 フレンダ=セイヴェルン", "聖菓のヘンゼル&グレーテル", "聖夜の仲間たち・S・ドロシー"] },
    { rank: "S", names: ["黒魔神王ジェダル・モルス", "救済の女神エスペランサ", "ホーリーペネロペ", "ハッピーニューイヤー・0101-UI", "新春のドリー", "エプロンアイスクリン", "ロイヤルマリー", "キャンデープロキオン", "エカチェリーナ", "神崎・H・アリア", "放課後のオモイカネ", "イレーネ", "ピリリカ", "リベル", "フィンブル", "シェラ・L・グリーンウッド", "ロゼ(異世界魔王)", "運命のフォルトゥナ", "真夏のライブラ", "真夏のルナ", "ティオ・クラルス", "エキュート", "七草真由美", "渡辺摩利", "司波達也&司波深雪", "アンジェリーナ＝クドウ＝シールズ", "魔導王アインズ・ウール・ゴウン", "アルベド(バニーver.)", "イビルアイ(バニーver.)", "アウラ&マーレ", "二百人将アザゼル", "邪眼のサリエル", "凶星のベツレヘム", "ディオネ", "コレット", "コレット&キキ(ハロウィンver.)", "エルファリア", "ウィル&エルファリア(幼少期)", "ゼオ", "御坂美琴&白井黒子", "守護神 初春飾利"] },
  ],
  arena: [
    { rank: "SSS", names: ["カリバーン", "ヨトゥン", "復讐のクリームヒルト", "トウノ", "クロノス・アビス", "シャルルナ", "スミス", "堕ちたセイレーン", "呪剣テイルフィング"] },
    { rank: "SS", names: ["テイルフィング", "プロキオン", "タンザナイト", "スクーグスロー", "王妃ギネヴィア", "パラケル", "ルイ", "魔法少女 美樹さやか", "エノク", "シルバーネメシス", "チョキチョキキャンサー", "ヒエログリフ", "月光のジョウギ", "ブロンズブル", "フェリシア"] },
    { rank: "S", names: ["キャンサー", "エインヘリヤル", "ベテルギウス", "エッケザックス", "タオ", "ムラサメ", "トリスメギストス", "ヘクセンハウス", "ミード", "真究極ゼロ", "円卓の騎士ボールス", "アルビオン"] },
  ],
  arenaNotes: {
    A: "總覽圖另有 A ランク（25 隻），但只畫頭像、沒有印角色名稱，也沒有 A ランク的詳細介紹圖，因此不列入名單。",
  },
};

/* 來源名稱附註（括號）用來區分同名角色時的人工確認對應。只收錄已查證的案例。 */
const DISAMBIGUATION = {
  // 圖上標 ★6，且括號註明「異世界魔王」；DB 內 5804 ロゼ 為 ★6、取得說明為「異世界魔王 聯動限定」，4440 ロゼ 為 ★5。
  "ロゼ(異世界魔王)": "5804",
};

/* ------------------------------------------------------------------ */
function taipeiNow() {
  const s = new Date(Date.now() + 8 * 3600 * 1000).toISOString();
  return s.slice(0, 19) + "+08:00";
}
function taipeiFrom(d) {
  const t = new Date(d);
  if (isNaN(t)) return null;
  const s = new Date(t.getTime() + 8 * 3600 * 1000).toISOString();
  return s.slice(0, 19) + "+08:00";
}
function decodeEntities(s) {
  return String(s ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
}
function stripTags(s) {
  return decodeEntities(String(s ?? "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
}
function isMaintenance(body) {
  return /臨時メンテナンスのお知らせ/.test(body) || /臨時メンテナンスを実施/.test(body);
}
async function get(url, headers = {}) {
  try {
    const res = await fetch(url, { redirect: "follow", headers: { "user-agent": UA, "accept-language": "ja,en;q=0.8", ...headers }, signal: AbortSignal.timeout(25000) });
    const body = await res.text();
    return { status: res.status, body, url: res.url };
  } catch (e) {
    return { status: 0, body: "", error: String((e && e.message) || e).slice(0, 160) };
  }
}

/* ------------------------------------------------------------------ */
/* DB.CH 名稱索引 */
function loadDb() {
  const src = fs.readFileSync(DB_PATH, "utf8");
  return new Function(src + "\n;return DB;")();
}
function normName(s) {
  return String(s ?? "")
    .normalize("NFKC")
    .replace(/[\s\u3000]/g, "")
    .replace(/[・･]/g, "")
    .replace(/[=＝]/g, "=")
    .toLowerCase();
}
function buildIndex(DB) {
  const exact = new Map(), norm = new Map();
  const push = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
  for (const c of DB.CH) {
    for (const f of c.f || []) {
      const rec = { c, formId: String(f[0]), formName: String(f[1]) };
      push(exact, rec.formName.trim(), rec);
      push(norm, normName(rec.formName), rec);
    }
  }
  const byForm = new Map();
  for (const c of DB.CH) for (const id of c.i || []) byForm.set(String(id), c);
  return { exact, norm, byForm };
}
function spriteIndex(DB, id) {
  const v = DB.mp ? DB.mp[id] : undefined;
  return v === undefined ? null : v;
}
function resolveName(name, index) {
  const clean = String(name).trim();
  let hits = index.exact.get(clean), how = "exact";
  if (!hits) { hits = index.norm.get(normName(clean)); how = "normalized"; }
  if (!hits && DISAMBIGUATION[clean.normalize("NFKC")] !== undefined) {
    const c = index.byForm.get(DISAMBIGUATION[clean.normalize("NFKC")]);
    if (c) { hits = [{ c, formId: DISAMBIGUATION[clean.normalize("NFKC")], formName: String((c.f.find((f) => String(f[0]) === DISAMBIGUATION[clean.normalize("NFKC")]) || [0, clean])[1]) }]; how = "disambiguated"; }
  }
  if (!hits && DISAMBIGUATION[clean] !== undefined) {
    const c = index.byForm.get(DISAMBIGUATION[clean]);
    if (c) { hits = [{ c, formId: DISAMBIGUATION[clean], formName: String((c.f.find((f) => String(f[0]) === DISAMBIGUATION[clean]) || [0, clean])[1]) }]; how = "disambiguated"; }
  }
  if (!hits || !hits.length) return { match: null, how: "none" };
  // 同名多筆時，優先取形態名稱完全相同且為該群組代表的第一筆；記錄候選數供查核
  const h = hits[0];
  return { match: h, how, candidates: hits.length };
}

/* ------------------------------------------------------------------ */
/* Altema HTML 解析 */
function parseAltemaRanking(html) {
  const title = stripTags((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || "");
  const dm = html.match(/dateModified"\s*:\s*"([^"]+)"/) || html.match(/itemprop="dateModified"\s+datetime="([^"]+)"/);
  const lastUpdated = dm ? taipeiFrom(dm[1]) : null;
  const heads = [];
  for (const m of html.matchAll(/<h([23])[^>]*>([\s\S]*?)<\/h\1>/gi)) heads.push({ pos: m.index, text: stripTags(m[2]) });
  const section = (label) => {
    const i = heads.findIndex((h) => h.text === label);
    if (i < 0) return null;
    const start = heads[i].pos;
    const end = i + 1 < heads.length ? heads[i + 1].pos : html.length;
    return html.slice(start, end);
  };
  const parseTable = (seg) => {
    if (!seg) return null;
    const tiers = [];
    for (const tr of seg.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const row = tr[1];
      const th = (row.match(/<th[^>]*>([\s\S]*?)<\/th>/i) || [])[1];
      if (th === undefined) continue;
      let rank = ((th.match(/alt="([^"]+)"/) || [])[1] || stripTags(th)).trim();
      rank = rank.replace(/ランク$/, "").trim();
      if (!/^(SSS|SS|S|A|B|C|D)$/.test(rank)) continue;
      const td = (row.match(/<td[^>]*>([\s\S]*?)<\/td>/i) || [])[1] || "";
      const entries = [];
      for (const a of td.matchAll(/<a\s[^>]*href="([^"]*\/elesto\/chara\/(\d+)[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)) {
        const inner = a[3];
        const alt = (inner.match(/alt="([^"]*)"/) || [])[1];
        const text = stripTags(inner.replace(/<noscript>[\s\S]*?<\/noscript>/gi, ""));
        const name = decodeEntities(alt || text).trim();
        if (!name) continue;
        entries.push({ name, altemaUrl: "https://altema.jp/elesto/chara/" + a[2] });
      }
      if (entries.length) tiers.push({ rank, entries });
    }
    return tiers.length ? tiers : null;
  };
  // 詳細介紹表：抓每個角色的「■角色定位」標題作為 role
  const roles = { quest: new Map(), arena: new Map() };
  for (const h of heads) {
    const m = h.text.match(/^(SSS|SS|S|A|B|C)ランク：最強(クエスト|アリーナ)キャラおすすめ理由$/);
    if (!m) continue;
    const i = heads.indexOf(h);
    const seg = html.slice(h.pos, i + 1 < heads.length ? heads[i + 1].pos : html.length);
    const board = m[2] === "クエスト" ? "quest" : "arena";
    for (const tr of seg.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const tds = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => x[1]);
      if (tds.length < 2) continue;
      const nm = stripTags(tds[0].replace(/<noscript>[\s\S]*?<\/noscript>/gi, ""));
      const role = (stripTags(tds[1]).match(/■\s*([^■・]+?)(?=\s*・|$)/) || [])[1];
      if (nm && role) roles[board].set(normName(nm), role.trim());
    }
  }
  return { title, lastUpdated, quest: parseTable(section("クエストランキング")), arena: parseTable(section("アリーナランキング")), roles };
}

async function fetchAltema() {
  const r = await get(ALTEMA_RANK_URL, { accept: "text/html,application/xhtml+xml" });
  const maint = isMaintenance(r.body);
  const info = { key: "altema", url: ALTEMA_RANK_URL, status: r.status, ok: false, title: null, lastUpdated: null };
  if (r.error) info.error = r.error;
  if (maint) info.note = "Altema 顯示「臨時メンテナンスのお知らせ」（臨時維護中）";
  else if (r.status === 403) info.note = "HTTP 403 Access Denied";
  else if (r.status !== 200) info.note = "HTTP " + r.status;
  if (r.status === 200 && !maint) {
    const p = parseAltemaRanking(r.body);
    info.title = p.title || null;
    info.lastUpdated = p.lastUpdated;
    const complete=rows=>rows && ["SSS","SS","S"].every(rank=>rows.some(t=>t.rank===rank&&t.entries.length));
    if (complete(p.quest) && complete(p.arena)) { info.ok = true; return { info, parsed: p }; }
    info.note = "頁面可讀取，但找不到クエスト／アリーナランキング表格";
  }
  return { info, parsed: null };
}

/* ------------------------------------------------------------------ */
/* note.com */
async function discoverNoteKey() {
  const r = await get(NOTE_RSS, { accept: "application/rss+xml,application/xml;q=0.9,*/*;q=0.8" });
  if (r.status === 200) for (const it of r.body.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const t = stripTags((it[1].match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "");
    const l = stripTags((it[1].match(/<link>([\s\S]*?)<\/link>/) || [])[1] || "");
    if (/最強キャラランキング/.test(t) && !/アリーナ最強パーティ/.test(t)) {
      const k = (l.match(/^https:\/\/note\.com\/elest_altema\/n\/(n[0-9a-f]+)$/) || [])[1];
      if (k) return { key: k, rssStatus: r.status, title: t };
    }
  }
  // The article can leave the RSS window. Look up the same editor's
  // recent publications before falling back to the last verified link.
  try {
    const feed=JSON.parse(fs.readFileSync(path.join(ROOT,'public/assets/official-news.json'),'utf8'));
    const rank=feed.sources.noteElestAltema.items.find(i=>/最強キャラランキング/.test(i.title)&&/^https:\/\/note\.com\/elest_altema\/n\/n[0-9a-f]+$/.test(i.url));
    if(rank)return {key:rank.url.split('/').pop(),rssStatus:r.status};
  } catch {}
  return { key: NOTE_RANK_KEY, rssStatus: r.status };
}
function noteSections(body) {
  // 依文章順序取出 h2/h3 標題與圖片，記錄每張圖片所屬的最近標題
  const out = [];
  let cur = "";
  for (const m of body.matchAll(/<(h[23])[^>]*>([\s\S]*?)<\/\1>|<img\s[^>]*src="([^"]+)"/gi)) {
    if (m[1]) cur = stripTags(m[2]);
    else out.push({ heading: cur, src: decodeEntities(m[3]).split("?")[0] });
  }
  return out;
}
async function fetchNote() {
  const d = await discoverNoteKey();
  const url = "https://note.com/elest_altema/n/" + d.key;
  const r = await get(NOTE_API(d.key), { accept: "application/json" });
  const info = { key: "note-elest-altema", url, api: NOTE_API(d.key), status: r.status, rssStatus: d.rssStatus, ok: false, title: null, lastUpdated: null };
  if (r.error) info.error = r.error;
  if (r.status !== 200) { info.note = "HTTP " + r.status; return { info, note: null }; }
  let data;
  try { data = JSON.parse(r.body).data; } catch { info.note = "JSON 解析失敗"; return { info, note: null }; }
  if(data?.user?.urlname!=="elest_altema"||data.key!==d.key||!data.name?.includes("最強キャラランキング")){
    info.note="無法核對攻略團隊或榜單文章";return {info,note:null};
  }
  const body = String(data.body || "");
  info.title = data.name || null;
  info.lastUpdated = data.publish_at ? taipeiFrom(data.publish_at) : null;
  const sections = noteSections(body);
  info.images = sections.map((s) => s.src);
  info.imageSections = sections.map((s) => s.heading);
  // 文章內若有文字表格（未來 Altema 改成文字版），直接解析
  const textTables = parseNoteTextTables(body);
  info.ok = true;
  return { info, note: { key: d.key, body, sections, textTables } };
}
function parseNoteTextTables(body) {
  // 僅處理文字表格；目前文章的榜單為圖片，此函式會回傳 null
  const res = { quest: [], arena: [] };
  for (const h of body.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>([\s\S]*?)(?=<h[23]|$)/gi)) {
    const head = stripTags(h[1]);
    const m = head.match(/(クエスト|アリーナ)ランキング\s*(SSS|SS|S|A|B)?/);
    if (!m || !/<table/i.test(h[2])) continue;
    const board = m[1] === "クエスト" ? "quest" : "arena";
    for (const tr of h[2].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => stripTags(x[1]));
      if (cells.length < 2) continue;
      const rank = (cells[0].match(/SSS|SS|S|A|B/) || [])[0];
      if (!rank) continue;
      const names = cells[1].split(/[、,\/／]/).map((s) => s.trim()).filter(Boolean);
      if (names.length) res[board].push({ rank, entries: names.map((name) => ({ name })) });
    }
  }
  return res.quest.length && res.arena.length ? res : null;
}

/* ------------------------------------------------------------------ */
function readPrev() {
  try { return JSON.parse(fs.readFileSync(OUT_PATH, "utf8")); } catch { return null; }
}
function contentKey(j) {
  if (!j) return "";
  const board = (b) => (b && Array.isArray(b.tiers) ? b.tiers.map((t) => [t.rank, t.label, t.note || null, t.entries.map((e) => [e.name, e.dbId, e.baseId ?? null, e.el ?? null, e.rarity ?? null, e.altemaUrl ?? null, e.score ?? null, e.role ?? null])]) : null);
  const src = (j.sources || []).map((s) => [s.key, s.url, s.ok, s.title, s.lastUpdated, s.used]);
  return JSON.stringify({ activeSource: j.activeSource, src, quest: board(j.quest), arena: board(j.arena) });
}
function buildBoard(tiers, index, roles, unmatched, boardName) {
  return {
    tiers: tiers.map((t) => ({
      rank: t.rank,
      label: t.rank + "ランク",
      note: t.note || null,
      entries: t.entries.map((e) => {
        const { match, how, candidates } = resolveName(e.name, index);
        if (!match) unmatched.push({ board: boardName, rank: t.rank, name: e.name });
        const c = match ? match.c : null;
        return {
          name: e.name,
          dbId: match ? match.formId : null,
          baseId: c ? String(c.b) : null,
          dbName: match ? match.formName : null,
          matchType: how,
          ...(candidates > 1 ? { matchCandidates: candidates } : {}),
          el: c ? c.a : null,
          rarity: c ? c.r : null,
          sprite: match ? spriteIndex(index.DB, match.formId) : null,
          altemaUrl: e.altemaUrl || null,
          score: e.score ?? null,
          role: e.role ?? (roles ? roles.get(normName(e.name)) || null : null),
        };
      }),
    })),
  };
}

async function main() {
  const DB = loadDb();
  const index = buildIndex(DB);
  index.DB = DB;
  const prev = readPrev();
  const checkedAt = taipeiNow();

  const [altema, note] = await Promise.all([fetchAltema(), fetchNote()]);
  const sources = [];
  let questTiers = null, arenaTiers = null, roles = null, activeSource = null, noteChanged = false;
  const warnings = [];

  if (altema.parsed) {
    activeSource = "altema";
    questTiers = altema.parsed.quest;
    arenaTiers = altema.parsed.arena;
    roles = altema.parsed.roles;
  } else if (note.note) {
    if (note.note.textTables) {
      activeSource = "note-elest-altema";
      questTiers = note.note.textTables.quest;
      arenaTiers = note.note.textTables.arena;
    } else {
      const imgs = note.info.images || [];
      const same = note.note.key === NOTE_TRANSCRIPTION.articleKey && imgs.length === NOTE_TRANSCRIPTION.images.length && imgs.every((u, i) => u === NOTE_TRANSCRIPTION.images[i]);
      note.info.transcriptionMatch = same;
      if (same) {
        activeSource = "note-elest-altema";
        questTiers = NOTE_TRANSCRIPTION.quest.map((t) => ({ rank: t.rank, entries: t.names.map((name) => ({ name, altemaUrl: null })) }));
        arenaTiers = NOTE_TRANSCRIPTION.arena.map((t) => ({ rank: t.rank, entries: t.names.map((name) => ({ name, altemaUrl: null })) }));
        note.info.note = "Altema 主站未提供可核對的完整榜單，改用 Altema 官方 note 的「最強キャラランキング」。榜單為圖片，內容取自已逐張人工核對的轉錄；圖片組合與核對時完全相同。";
      } else {
        noteChanged = true;
        warnings.push("note.com 的最強キャラランキング圖片已更新或文章已更換，圖片內容需要重新人工核對；本次不猜測新榜單。");
      }
    }
  }

  sources.push({
    key: "altema",
    name: "Altema 最強キャラランキング",
    url: ALTEMA_RANK_URL,
    title: altema.info.title,
    lastUpdated: altema.info.lastUpdated,
    ok: altema.info.ok,
    status: altema.info.status,
    used: activeSource === "altema",
    ...(altema.info.note ? { note: altema.info.note } : {}),
  });
  sources.push({
    key: "note-elest-altema",
    name: "エレスト攻略＠アルテマ（note）最強キャラランキング",
    url: note.info.url,
    title: note.info.title,
    lastUpdated: note.info.lastUpdated,
    ok: note.info.ok,
    status: note.info.status,
    used: activeSource === "note-elest-altema",
    imageCount: (note.info.images || []).length,
    ...(note.info.transcriptionMatch !== undefined ? { transcriptionMatch: note.info.transcriptionMatch } : {}),
    ...(note.info.note ? { note: note.info.note } : {}),
  });

  let next;
  let preserved = false;
  if (questTiers && arenaTiers) {
    const unmatched = [];
    const quest = buildBoard(questTiers, index, roles && roles.quest, unmatched, "quest");
    const arena = buildBoard(arenaTiers, index, roles && roles.arena, unmatched, "arena");
    if (activeSource === "note-elest-altema" && NOTE_TRANSCRIPTION.arenaNotes.A && !arena.tiers.some((t) => t.rank === "A")) {
      arena.omittedTiers = [{ rank: "A", note: NOTE_TRANSCRIPTION.arenaNotes.A }];
    }
    // 來源沒有提供個別角色頁連結時，外部連結指向榜單原文
    const srcUrl = activeSource === "altema" ? ALTEMA_RANK_URL : note.info.url;
    for (const b of [quest, arena]) for (const t of b.tiers) for (const e of t.entries) { e.sourceUrl = e.altemaUrl || srcUrl; }
    quest.sourceUrl = srcUrl;
    arena.sourceUrl = srcUrl;
    next = { updatedAt: checkedAt, checkedAt, activeSource, sources, quest, arena, unmatched };
  } else if (prev && prev.quest && prev.arena) {
    preserved = true;
    next = { ...prev, checkedAt, sources, preservedFromPrevious: true, noteChanged };
  } else {
    next = null;
  }

  const changed = !!next && !preserved && contentKey(next) !== contentKey(prev);
  let wrote = false;
  if (next) {
    if (!changed && prev) next.updatedAt = prev.updatedAt || next.updatedAt;
    if (!DRY) {
      fs.writeFileSync(OUT_PATH, JSON.stringify(next, null, 2) + "\n");
      wrote = true;
    }
  }
  const stat = (b) => b ? { tiers: b.tiers.length, perTier: Object.fromEntries(b.tiers.map((t) => [t.rank, t.entries.length])), total: b.tiers.reduce((n, t) => n + t.entries.length, 0), matched: b.tiers.reduce((n, t) => n + t.entries.filter((e) => e.dbId).length, 0) } : null;
  const summary = {
    checkedAt, dryRun: DRY, activeSource, changed, wrote, preserved, noteChanged, warnings,
    sources: sources.map((s) => ({ key: s.key, url: s.url, status: s.status, ok: s.ok, used: s.used, title: s.title, lastUpdated: s.lastUpdated, note: s.note })),
    quest: stat(next && next.quest),
    arena: stat(next && next.arena),
    unmatched: next ? next.unmatched || [] : [],
  };
  if (summary.quest) summary.quest.matchRate = summary.quest.total ? +(summary.quest.matched / summary.quest.total * 100).toFixed(1) : 0;
  if (summary.arena) summary.arena.matchRate = summary.arena.total ? +(summary.arena.matched / summary.arena.total * 100).toFixed(1) : 0;
  console.log(JSON.stringify(summary, null, 2));
  if (!next) process.exitCode = 2;
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
