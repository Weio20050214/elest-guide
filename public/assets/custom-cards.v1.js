/* Elest Custom Card Creator v1 — 新增／編輯自訂角色・輔助・武器
 * - 手動表單 + Gemini 詳細頁截圖自動建卡（使用使用者自己的免費 Key：localStorage.elest_gemini_key）
 * - 儲存於 localStorage.elest_custom_cards，登入 Google 後同步到 /users/{uid}/private/custom_cards
 * - 合併進 DB.CH / DB.SUP / DB.WE / DB.AU / DB.AW / DB.AS / DB.NM，讓搜尋、清單、持有清單、自動配隊、速刷都能使用
 * 注意：本檔不包含任何 API Key。
 */
(function () {
  "use strict";
  if (window.__elestCustomCardsLoaded) return;
  window.__elestCustomCardsLoaded = true;

  const LS_KEY = "elest_custom_cards";
  const ID_BASE = 90000;
  const ICON_MAX_BYTES = 8 * 1024;
  const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.8-flash"];
  const AT_ = typeof AT !== "undefined" ? AT : { 1: "火", 2: "水", 3: "木", 4: "光", 5: "闇", 9: "無" };
  const SP_ = typeof SP !== "undefined" ? SP : { 1: "ビースト", 2: "スピリット", 3: "ドラゴン", 4: "デビル", 5: "ゴッド", 6: "ヒューマン", 7: "マシン", 9: "巨人" };
  const SX_ = typeof SX !== "undefined" ? SX : { 0: "無性別", 1: "男性", 2: "女性", 3: "不明" };
  const RK_ = typeof RK !== "undefined" ? RK : ["I", "II", "III", "IV", "V"];
  const ELEM_COLOR = { 1: "var(--fire)", 2: "var(--water)", 3: "var(--wood)", 4: "var(--light)", 5: "var(--dark)", 9: "var(--none)" };
  const KIND_LBL = { character: "角色", assist: "輔助", weapon: "武器" };

  const esc_ = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const now = () => Date.now();
  const $id = (id) => document.getElementById(id);

  // ---------------------------------------------------------------- state
  let store = loadLocal();
  let cloud = { ready: false, user: null, db: null, fs: null, unsub: null, applying: false, pushTimer: null, status: "本機" };
  const injected = { chars: new Set(), sups: new Set(), weps: new Set(), ids: new Set(), sf: new Set() };

  function emptyStore() { return { v: 1, cards: {}, deleted: {}, updatedAt: 0 }; }
  function loadLocal() {
    try {
      const j = JSON.parse(localStorage.getItem(LS_KEY) || "null");
      if (j && typeof j === "object") return normalizeStore(j);
    } catch (e) {}
    return emptyStore();
  }
  function normalizeStore(j) {
    const out = emptyStore();
    const cards = j.cards && typeof j.cards === "object" ? j.cards : {};
    if (Array.isArray(cards)) cards.forEach((c) => { if (c && c.id) out.cards[String(c.id)] = c; });
    else Object.entries(cards).forEach(([k, c]) => { if (c && typeof c === "object") out.cards[String(c.id || k)] = c; });
    if (j.deleted && typeof j.deleted === "object") Object.entries(j.deleted).forEach(([k, t]) => { out.deleted[String(k)] = +t || 0; });
    out.updatedAt = +j.updatedAt || 0;
    return out;
  }
  function saveLocal() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(store)); } catch (e) { console.warn("[CustomCards] localStorage 寫入失敗", e); }
  }

  // ---------------------------------------------------------------- DB merge
  const hasLex = () => typeof DB !== "undefined" && typeof CB !== "undefined";

  function unmerge() {
    if (!hasLex()) return;
    for (let i = DB.CH.length - 1; i >= 0; i--) if (DB.CH[i] && DB.CH[i]._cc) DB.CH.splice(i, 1);
    for (let i = DB.SUP.length - 1; i >= 0; i--) if (DB.SUP[i] && DB.SUP[i]._cc) DB.SUP.splice(i, 1);
    for (let i = DB.WE.length - 1; i >= 0; i--) if (DB.WE[i] && DB.WE[i]._cc) DB.WE.splice(i, 1);
    for (let i = ALL_SUP.length - 1; i >= 0; i--) if (ALL_SUP[i] && ALL_SUP[i]._cc) ALL_SUP.splice(i, 1);
    for(let i=inventory.length-1;i>=0;i--)if(inventory[i]._cc)inventory.splice(i,1);
    injected.chars.forEach(id=>{delete rosterById[id];delete SF_OPEN[id];delete SF_OPENK[id]});
    injected.ids.forEach((id) => {
      delete CB[id]; delete CM[id]; delete W[id]; delete ASM[id];
      delete DB.NM[id]; delete DB.AU[id]; delete DB.AW[id]; delete DB.AS[id];
    });
    injected.sf.forEach((id) => { try { delete SF[id]; } catch (e) {} });
    injected.chars.clear(); injected.sups.clear(); injected.weps.clear(); injected.ids.clear(); injected.sf.clear();
  }

  function dispName(c) {
    const zh = String(c.nameZh || "").trim(), jp = String(c.name || "").trim();
    let n = jp || zh || "未命名";
    if (c.kind !== "weapon" && c.form && c.form !== "一般" && !n.startsWith(c.form)) n = c.form + n;
    return n;
  }
  function searchAlias(c) {
    const zh = String(c.nameZh || "").trim();
    return zh && zh !== c.name ? " " + zh : "";
  }

  function skillLines(c) {
    return (c.skills || []).map((s, k) => [s, k]).filter(([s]) => s && (s.name || s.desc || s.pieces)).map(([s, k]) => {
      const tags = [];
      if (s.opening) tags.push("先制／敵出現時");
      if (s.tap) tags.push("操作開始時");
      if (s.piercing) tags.push("貫通");
      return "技" + (k + 1) + (s.name ? "「" + s.name + "」" : "") + (s.pieces ? "（" + s.pieces + " 珠）" : "") + "：" + (s.desc || "") + (tags.length ? "〔" + tags.join("・") + "〕" : "");
    });
  }

  function buildChar(c) {
    const id = String(c.id), nm = dispName(c);
    const s = [];
    if (c.opening) s.push("敵人一出現就自動發動，先手");
    if (c.tap) s.push("ピース操作開始時自動發動");
    if (c.piercing) s.push("攻擊帶貫通");
    skillLines(c).forEach((x) => s.push(x));
    if (c.abilities) s.push("能力：" + c.abilities);
    if (!s.length) s.push("自訂角色（手動新增）");
    const skSkills = (c.skills || []).filter((x) => x && (x.name || x.desc || x.pieces)).map((x) => [x.name || "", x.desc || "", x.jp || x.desc || ""]);
    const abil = [];
    if (c.abilities) abil.push(["アビリティ", c.abilities, c.abilities]);
    if (c.soul) abil.push(["ソウル：" + c.soul, c.soul, c.soul]);
    if (c.ex) abil.push(["EX：" + c.ex, c.ex, c.ex]);
    if (c.dmgCap) abil.push(["傷害上限", String(c.dmgCap), String(c.dmgCap)]);
    if (c.assistText) abil.push(["アシスト", c.assistText, c.assistText]);
    const stats = [];
    if (c.hp) stats.push("HP " + c.hp);
    if (c.atk) stats.push("攻擊 " + c.atk);
    const ch = {
      i: [id], b: id, a: +c.element || 9, sp: String(c.species || "6"), r: +c.rarity || 6,
      f: [[id, nm + searchAlias(c), 0, 1, 0]],
      au: c.opening || c.tap ? 2 : 1, tg: ["自訂"],
      q: { k: "unk", t: "自訂新卡（你自己新增的" + (c.form && c.form !== "一般" ? "・" + c.form : "") + "）" + (stats.length ? "　" + stats.join("・") : "") + (c.note ? "　" + c.note : ""), l: [], c: 1 },
      s, ev: [], x: c.gender === "" || c.gender == null ? 3 : +c.gender,
      _cc: 1,
    };
    if (skSkills.length || abil.length) ch.sk = [[id, skSkills, abil]];
    if (c.nameZh && c.nameZh !== nm) ch.f[0][1] = nm + searchAlias(c);
    return ch;
  }

  function buildAU(c) {
    const shapes = (c.skills || []).slice(0, 3).map((s) => {
      const h = String(s.shape || "").replace(/[^0-9]/g, "");
      return h.length >= 4 && h.length % 2 === 0 ? h : "";
    });
    while (shapes.length < 3) shapes.push("");
    const t = (c.skills || []).slice(0, 3).map((s) => {
      const m = +s.mult || 0;
      if (!m) return 0;
      const hits = Math.max(1, +s.hits || 1);
      return [m, hits, 0, 0, 0, +s.cap || 9.99, 0];
    });
    while (t.length < 3) t.push(0);
    return { a: +c.element || 9, p: +c.species || 6, h: shapes, k: [[], [], []], t, b: [], c: [0, 0, 0, 0], f: 0, w: 1, g: 0, q: +c.atk || 0, _cc: 1 };
  }

  function buildSF(c) {
    const role = [];
    const skills = c.skills || [];
    const anyOpen = !!c.opening || skills.some((s) => s.opening);
    const anyTap = !!c.tap || skills.some((s) => s.tap);
    const anyPen = !!c.piercing || skills.some((s) => s.piercing);
    if (anyOpen) role.push("atk");
    if (anyTap) role.push("tap");
    if (anyOpen && anyPen) role.push("penOpen");
    if (anyPen) role.push("penSkill");
    if (!role.length) return null;
    const tgtSrc = skills.find((s) => (anyOpen ? s.opening : s.tap) && s.target) || skills.find((s) => s.target);
    const tgt = c.target || (tgtSrc && tgtSrc.target) || "all";
    const bits = [];
    if (anyOpen) bits.push("敵出現時自動攻擊");
    if (anyTap) bits.push("ピース操作開始時自動技");
    if (anyPen) bits.push("貫通");
    return { role, tgt: tgt === "one" ? "one" : "all", unlock: 0, desc: "自訂新卡：" + bits.join("・") + (tgt === "one" ? "（單體）" : "（全體）") };
  }

  function buildSup(c) {
    const id = String(c.id);
    return {
      i: id, n: dispName(c) + searchAlias(c), a: +c.element || 0, r: +c.rarity || 6, t: Math.max(1, Math.min(5, +c.assistTier || 1)),
      z: c.assistText || c.abilities || (c.skills || []).map((s) => s.desc).filter(Boolean).join("、") || "（自訂輔助，未填能力）",
      j: c.assistJp || "", an: c.assistName || "自訂輔助", e: ["自訂新卡"],
      q: { k: "unk", t: "自訂新卡（你自己新增的輔助）" + (c.note ? "　" + c.note : ""), l: [], c: 1 },
      o: 0, u: 0, k: 0, _cc: 1,
    };
  }

  function buildWep(c) {
    const id = String(c.id);
    const skTxt = c.weaponSkill || (c.skills || []).map((s) => s.desc).filter(Boolean).join("、") || "（未填武器技能）";
    const ab = c.weaponAbility ? [c.weaponAbility] : [];
    const pt = String(c.weaponPt || "").split(/\n+/).map((x) => x.trim()).filter(Boolean).map((x) => [x, ""]);
    const s = ["自訂武器"];
    if (c.piercing || /貫通/.test(skTxt)) s.push("貫通");
    if (pt.length) s.push("PT");
    return {
      i: id, n: (String(c.name || "").trim() || String(c.nameZh || "").trim() || "未命名") + searchAlias(c), a: +c.element || 9, r: +c.rarity || 5,
      t1: 1, t5: 1, v: [0, 0], p: pt.length ? 1 : 0, u: 0,
      q: { k: "unk", t: "自訂新卡（你自己新增的武器）" + (c.weaponCond ? "　裝備條件：" + c.weaponCond : "") + (c.note ? "　" + c.note : ""), l: [], c: 1 },
      s, sk: [[skTxt, "", ""], [c.weaponSkill5 || skTxt, "", ""]], ab: [ab, c.weaponAbility5 ? [c.weaponAbility5] : ab], pt,
      _cc: 1,
    };
  }
  function buildAW(c) {
    const m = +c.weaponMult || 0;
    const row = [m, m, m, m, m];
    return { a: +c.element || 9, h: "", s: [row, row, row, row, row], b: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], c: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], _cc: 1 };
  }

  function activeCards() {
    return Object.values(store.cards).filter((c) => c && c.id && !(store.deleted[c.id] >= (c.updatedAt || 0)));
  }

  function mergeAll() {
    if (!hasLex()) return;
    unmerge();
    activeCards().forEach((c) => {
      const id = String(c.id);
      if (!/^9\d{4,}$/.test(id)) return;
      if (c.kind === "weapon") {
        if (W[id]) return;
        const w = buildWep(c);
        DB.WE.push(w); W[id] = w; DB.AW[id] = buildAW(c);
        injected.weps.add(id);
      } else if (c.kind === "assist") {
        if (ASM[id] || DB.SUP.some((s) => String(s.i) === id)) return;
        const s = buildSup(c);
        DB.SUP.push(s);
        DB.NM[id]=s.n;
        // Reserve a seat only on request. Free text supplies no numeric effect.
        DB.AS[id]=[["",[],0,0,0]];
        const as = { i: id, n: s.n, a: s.a, r: s.r, t: s.t, z: s.z, j: s.j, o: 0, inSup: 1, _cc: 1 };
        ALL_SUP.push(as); ASM[id] = as;
        injected.sups.add(id);
      } else {
        if (CB[id]) return;
        const ch = buildChar(c);
        DB.CH.push(ch); inventory.push(ch); rosterById[id]=ch; CB[id] = ch; CM[id] = ch;
        DB.NM[id] = dispName(c);
        DB.AU[id] = buildAU(c);
        const unit=DB.AU[id],skills=(c.skills||[]).slice(0,3);
        const chosen=key=>{
          const explicit=skills.findIndex(x=>x[key]);
          const k=explicit>=0?explicit:c[key]?unit.t.findIndex(Boolean):-1;
          return k>=0&&unit.t[k]?k:-1;
        };
        const open=chosen('opening'),tap=chosen('tap');
        if(open>=0){SF_OPENK[id]=[open];SF_OPEN[id]={k:open,h:unit.t[open][1]}}
        if(tap>=0&&tap!==open)unit.o=[tap];
        const sf = buildSF(c);
        if(sf)sf.role=sf.role.filter(role=>!(['atk','penOpen'].includes(role)&&open<0)&&!(role==='tap'&&tap<0));
        if (sf && typeof SF !== "undefined") { SF[id] = sf; injected.sf.add(id); }
        injected.chars.add(id);
      }
      injected.ids.add(id);
    });
    searchMemo.clear();
    if(AQ.run&&AQ.O)AQ.O.stop=1;
    AQ.res=null;AQ.msg='';GN=null;
    AQ.pin=AQ.pin.filter(id=>!!rosterById[id]);
    if(AQ.aid&&!DB.AS[AQ.aid])AQ.aid=null;
    applyOwnership();
  }

  // Custom cards carry their own owned flag (source of truth), so roster sync from other devices never drops them.
  function applyOwnership() {
    if (!hasLex()) return;
    activeCards().forEach((c) => {
      const id = String(c.id);
      if (!injected.ids.has(id)) return;
      const owned = c.owned !== false;
      if (c.kind === "weapon") {
        const st = Math.max(1, Math.min(5, +c.weaponStage || 1));
        if (owned) OD.w[id] = st; else delete OD.w[id];
      } else if (c.kind === "assist") {
        if (owned) OD.s[id] = 1; else delete OD.s[id];
      } else {
        if (owned) OD.c[id] = 1; else delete OD.c[id];
      }
    });
    try { oApply(true); } catch (e) { console.warn("[CustomCards] oApply", e); }
  }

  function refreshUI() {
    TAB_CACHE = {};
    const y = window.scrollY;
    try { if (typeof oRe === "function") oRe(); } catch (e) {}
    try { if (typeof render === "function") render(); } catch (e) { console.warn("[CustomCards] render", e); }
    try { if (typeof stk !== "undefined" && stk.length && typeof draw === "function") draw(); } catch (e) {}
    window.scrollTo(0, y);
  }

  // Detect roster toggles on custom cards and write them back to the card's owned flag.
  function syncOwnedFromOD() {
    if (!hasLex()) return false;
    let changed = false;
    activeCards().forEach((c) => {
      const id = String(c.id);
      if (!injected.ids.has(id)) return;
      let owned, stage;
      if (c.kind === "weapon") { const v = ov("w", id); owned = !!v; stage = +v || c.weaponStage || 1; }
      else if (c.kind === "assist") { owned = !!ASM[id] && !!ASM[id].o; }
      else { owned = !!ov("c", id); }
      if ((c.owned !== false) !== owned || (c.kind === "weapon" && owned && (+c.weaponStage || 1) !== stage)) {
        c.owned = owned;
        if (c.kind === "weapon" && owned) c.weaponStage = stage;
        c.ownAt = now();
        changed = true;
      }
    });
    if (changed) { store.updatedAt = now(); saveLocal(); schedulePush("own"); }
    return changed;
  }

  // ---------------------------------------------------------------- icons
  window.__elestCustomIcon = function (p, k, n) {
    const id = String(k);
    if (!/^9\d{4,}$/.test(id)) return "";
    const c = store.cards[id];
    if (!c || (store.deleted[id] >= (c.updatedAt || 0))) return "";
    const nm = n || dispName(c);
    if (c.icon && /^data:image\/(webp|jpeg|png);base64,/.test(c.icon)) {
      return '<span class="ic cc-ic" style="background-image:url(' + c.icon + ')" title="' + esc_(nm) + '" role="img" aria-label="' + esc_(nm) + '"></span>';
    }
    const col = ELEM_COLOR[+c.element] || ELEM_COLOR[9];
    const mono = String(dispName(c)).replace(/^(真究極|究極)/, "").slice(0, 2) || "自";
    return '<span class="ic cc-mono" style="background:' + col + '" title="' + esc_(nm) + '（自訂）" role="img" aria-label="' + esc_(nm) + '">' + esc_(mono) + "</span>";
  };

  // ---------------------------------------------------------------- cloud sync (private Firestore doc)
  async function initCloud() {
    try {
      const [appMod, authMod, fsMod] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js"),
      ]);
      const apps = appMod.getApps();
      if (!apps.length) { setTimeout(initCloud, 800); return; }
      const app = appMod.getApp();
      cloud.db = fsMod.getFirestore(app);
      cloud.fs = fsMod;
      const auth = authMod.getAuth(app);
      cloud.ready = true;
      authMod.onAuthStateChanged(auth, (user) => {
        if (cloud.unsub) { cloud.unsub(); cloud.unsub = null; }
        cloud.user = user || null;
        if (user) startCloud(user);
        else { cloud.status = "本機"; updateSyncLabel(); }
      });
    } catch (e) {
      console.warn("[CustomCards] 雲端同步初始化略過：", e);
    }
  }

  function cloudRef(uid) { return cloud.fs.doc(cloud.db, "users", uid, "private", "custom_cards"); }

  function mergeStores(a, b) {
    const out = emptyStore();
    const ids = new Set([...Object.keys(a.cards), ...Object.keys(b.cards), ...Object.keys(a.deleted), ...Object.keys(b.deleted)]);
    ids.forEach((id) => {
      const ca = a.cards[id], cb = b.cards[id];
      let card = null;
      if (ca && cb) {
        card = (cb.updatedAt || 0) > (ca.updatedAt || 0) ? cb : ca;
        // owned flag has its own timestamp
        const oa = ca.ownAt || ca.updatedAt || 0, ob = cb.ownAt || cb.updatedAt || 0;
        const src = ob > oa ? cb : ca;
        card = { ...card, owned: src.owned, weaponStage: src.weaponStage != null ? src.weaponStage : card.weaponStage, ownAt: Math.max(oa, ob) };
      } else card = ca || cb || null;
      const del = Math.max(+a.deleted[id] || 0, +b.deleted[id] || 0);
      if (del) out.deleted[id] = del;
      if (card && !(del >= (card.updatedAt || 0))) out.cards[id] = card;
    });
    out.updatedAt = Math.max(a.updatedAt || 0, b.updatedAt || 0);
    return out;
  }

  function startCloud(user) {
    const ref = cloudRef(user.uid);
    cloud.status = "同步中…"; updateSyncLabel();
    cloud.unsub = cloud.fs.onSnapshot(ref, (snap) => {
      if (snap.metadata && snap.metadata.hasPendingWrites) return;
      const remote = snap.exists() ? normalizeStore(snap.data() || {}) : emptyStore();
      const merged = mergeStores(store, remote);
      const before = JSON.stringify(store);
      const after = JSON.stringify(merged);
      if (before !== after) {
        store = merged;
        saveLocal();
        mergeAll();
        refreshUI();
        renderManage();
      }
      const remoteStr = JSON.stringify({ cards: remote.cards, deleted: remote.deleted });
      const localStr = JSON.stringify({ cards: store.cards, deleted: store.deleted });
      if (remoteStr !== localStr) pushCloud("merge");
      else { cloud.status = "已同步至私人雲端"; updateSyncLabel(); }
    }, (err) => {
      console.warn("[CustomCards] 雲端監聽失敗：", err);
      cloud.status = "雲端同步失敗（已存本機）"; updateSyncLabel();
    });
  }

  function schedulePush(reason) {
    if (!cloud.user) return;
    if (cloud.pushTimer) clearTimeout(cloud.pushTimer);
    cloud.status = "同步中…"; updateSyncLabel();
    cloud.pushTimer = setTimeout(() => { cloud.pushTimer = null; pushCloud(reason); }, 350);
  }

  async function pushCloud(reason) {
    if (!cloud.user || !cloud.fs) return;
    try {
      await cloud.fs.setDoc(cloudRef(cloud.user.uid), { v: 1, cards: store.cards, deleted: store.deleted, updatedAt: store.updatedAt || now(), lastReason: reason || "edit" });
      cloud.status = "已同步至私人雲端";
    } catch (e) {
      console.warn("[CustomCards] 雲端寫入失敗：", e);
      cloud.status = "雲端同步失敗（已存本機）";
    }
    updateSyncLabel();
  }
  function updateSyncLabel() {
    document.querySelectorAll(".cc-sync").forEach((el) => { el.textContent = "儲存狀態：" + (cloud.user ? cloud.status : "本機（登入 Google 後會同步到私人雲端）"); });
  }

  function commit(reason) {
    store.updatedAt = now();
    saveLocal();
    mergeAll();
    refreshUI();
    schedulePush(reason);
    renderManage();
  }

  // ---------------------------------------------------------------- IDs
  function nextId() {
    let max = ID_BASE;
    const scan = (id) => { const n = +id; if (/^9\d{4,}$/.test(String(id)) && n > max) max = n; };
    Object.keys(store.cards).forEach(scan);
    Object.keys(store.deleted).forEach(scan);
    try { DB.CH.forEach((c) => (c.i || []).forEach(scan)); DB.WE.forEach((w) => scan(w.i)); DB.SUP.forEach((s) => scan(s.i)); } catch (e) {}
    return String(max + 1);
  }

  // ---------------------------------------------------------------- Gemini
  function getGeminiKey() { try { return (localStorage.getItem("elest_gemini_key") || "").trim(); } catch (e) { return ""; } }

  const AI_PROMPT = [
    "You are an expert on the Japanese mobile game Elemental Story (エレメンタルストーリー / エレスト).",
    "The image is a DETAIL screen of ONE character (モンスター), assist (アシスト), or weapon (武器).",
    "Extract the data and return STRICT JSON only with this schema:",
    "{",
    '  "kind": "character" | "assist" | "weapon",',
    '  "jp_name": "exact Japanese name as shown",',
    '  "zh_name": "Traditional Chinese translation of the name if it is a foreign/collab name, otherwise empty string",',
    '  "form": "一般" | "究極" | "真究極",',
    '  "element": "火" | "水" | "木" | "光" | "闇" | "無",',
    '  "rarity": 6,',
    '  "species": "ビースト" | "スピリット" | "ドラゴン" | "デビル" | "ゴッド" | "ヒューマン" | "マシン" | "巨人" | "",',
    '  "gender": "男性" | "女性" | "無性別" | "不明" | "",',
    '  "hp": number | null, "atk": number | null,',
    '  "skills": [ { "name": "", "pieces": number | null, "desc_zh": "Traditional Chinese translation of the effect", "desc_jp": "original Japanese text", "opening": true/false, "tap_start": true/false, "piercing": true/false, "target": "all" | "one" | "" } ],',
    '  "abilities_zh": "アビリティ / leader skill text in Traditional Chinese",',
    '  "soul_zh": "", "ex_zh": "EX ability text", "damage_cap": "damage cap text if shown, e.g. 7000億",',
    '  "assist_name": "assist ability name", "assist_zh": "assist (アシスト) effect text", "assist_jp": "",',
    '  "weapon_stage": 1-5 | null,',
    '  "weapon_skill_zh": "weapon skill text", "weapon_ability_zh": "weapon custom ability (カスタムアビリティ) text",',
    '  "weapon_pt_zh": ["PT解放 ability texts"], "equip_condition": "weapon equip condition text"',
    "}",
    "Rules:",
    "- opening=true if the skill/ability auto-activates when enemies appear (敵出現時), at battle start before any piece operation, or is described as 先制.",
    "- tap_start=true if it auto-activates at ピース操作開始時 / 操作開始時.",
    "- piercing=true if the attack is 貫通 (ignores damage reduction / shields).",
    "- Skills in order: skill 1, skill 2, skill 3 (スキル1〜3). pieces = number of pieces needed to activate if shown.",
    "- For weapons, kind=weapon; weapon_stage from I/II/III/IV/V if visible.",
    "- If the screen is an assist-only monster, kind=assist.",
    "- Use empty string or null for anything not visible. Do not invent values.",
  ].join("\n");

  function imgToJpegB64(img, maxDim) {
    const nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
    const sc = Math.min(1, maxDim / Math.max(nw, nh));
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(nw * sc)); cv.height = Math.max(1, Math.round(nh * sc));
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL("image/jpeg", 0.88).split(",")[1];
  }

  const elemCode = (v) => { const s = String(v || ""); for (const k of [1, 2, 3, 4, 5, 9]) if (s.includes(AT_[k])) return k; return 0; };
  const speciesCode = (v) => { const s = String(v || ""); for (const k of Object.keys(SP_)) if (s.includes(SP_[k])) return String(k); const m = { "獸": "1", "精靈": "2", "龍": "3", "惡魔": "4", "神": "5", "人": "6", "機械": "7" }; for (const k in m) if (s.includes(k)) return m[k]; return ""; };
  const genderCode = (v) => { const s = String(v || ""); if (/女性|女/.test(s)) return 2; if (/男性|男/.test(s)) return 1; if (/無性別|なし/.test(s)) return 0; return 3; };

  function aiToForm(j) {
    const kind = ["character", "assist", "weapon"].includes(j.kind) ? j.kind : "character";
    const skills = Array.isArray(j.skills) ? j.skills.slice(0, 3).map((s) => ({
      name: String(s.name || ""), pieces: s.pieces != null ? String(s.pieces) : "", desc: String(s.desc_zh || s.desc_jp || ""), jp: String(s.desc_jp || ""),
      opening: !!s.opening, tap: !!s.tap_start, piercing: !!s.piercing, target: s.target === "one" ? "one" : s.target === "all" ? "all" : "",
    })) : [];
    const f = blankCard(kind);
    f.name = String(j.jp_name || "").trim();
    f.nameZh = String(j.zh_name || "").trim();
    f.form = ["一般", "究極", "真究極"].includes(j.form) ? j.form : (/^真究極/.test(f.name) ? "真究極" : /^究極/.test(f.name) ? "究極" : "一般");
    f.name = f.name.replace(/^(真究極|究極)/, "");
    f.element = elemCode(j.element) || 9;
    f.rarity = +j.rarity >= 1 && +j.rarity <= 6 ? +j.rarity : kind === "weapon" ? 5 : 6;
    f.species = speciesCode(j.species) || "6";
    f.gender = genderCode(j.gender);
    f.hp = j.hp != null ? String(j.hp) : "";
    f.atk = j.atk != null ? String(j.atk) : "";
    f.skills = skills;
    f.opening = skills.some((s) => s.opening);
    f.tap = skills.some((s) => s.tap);
    f.piercing = skills.some((s) => s.piercing);
    const tg = skills.find((s) => s.target);
    f.target = tg ? tg.target : "all";
    f.abilities = String(j.abilities_zh || "");
    f.soul = String(j.soul_zh || "");
    f.ex = String(j.ex_zh || "");
    f.dmgCap = String(j.damage_cap || "");
    f.assistName = String(j.assist_name || "");
    f.assistText = String(j.assist_zh || "");
    f.assistJp = String(j.assist_jp || "");
    if (kind === "assist" && !f.assistText) f.assistText = f.abilities;
    f.weaponStage = j.weapon_stage ? Math.max(1, Math.min(5, +j.weapon_stage)) : 1;
    f.weaponSkill = String(j.weapon_skill_zh || (kind === "weapon" && skills[0] ? skills[0].desc : ""));
    f.weaponAbility = String(j.weapon_ability_zh || "");
    f.weaponPt = Array.isArray(j.weapon_pt_zh) ? j.weapon_pt_zh.join("\n") : String(j.weapon_pt_zh || "");
    f.weaponCond = String(j.equip_condition || "");
    if (kind === "weapon" && /貫通/.test(f.weaponSkill)) f.piercing = true;
    return f;
  }

  // ---------------------------------------------------------------- icon crop
  const crop = { img: null, cx: 0.5, cy: 0.3, size: 0.35, scale: 1, icon: "" };

  function cropRect() {
    const iw = crop.img.naturalWidth, ih = crop.img.naturalHeight;
    const side = Math.max(8, Math.min(iw, ih) * crop.size);
    let x = crop.cx * iw - side / 2, y = crop.cy * ih - side / 2;
    x = Math.max(0, Math.min(iw - side, x)); y = Math.max(0, Math.min(ih - side, y));
    return { x, y, side };
  }
  function drawCrop() {
    const cv = $id("cc-crop-cv");
    if (!cv || !crop.img) return;
    const iw = crop.img.naturalWidth, ih = crop.img.naturalHeight;
    const maxW = 320, sc = Math.min(1, maxW / iw);
    cv.width = Math.round(iw * sc); cv.height = Math.round(ih * sc);
    const ctx = cv.getContext("2d");
    ctx.drawImage(crop.img, 0, 0, cv.width, cv.height);
    const r = cropRect();
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg');
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(crop.img, r.x, r.y, r.side, r.side, r.x * sc, r.y * sc, r.side * sc, r.side * sc);
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--text'); ctx.lineWidth = 2;
    ctx.strokeRect(r.x * sc, r.y * sc, r.side * sc, r.side * sc);
  }
  function makeIcon() {
    if (!crop.img) return "";
    const r = cropRect();
    let best = "";
    for (const q of [0.82, 0.7, 0.58, 0.45, 0.32]) {
      const cv = document.createElement("canvas");
      cv.width = 64; cv.height = 64;
      const ctx = cv.getContext("2d");
      ctx.drawImage(crop.img, r.x, r.y, r.side, r.side, 0, 0, 64, 64);
      let d = cv.toDataURL("image/webp", q);
      if (!d.startsWith("data:image/webp")) d = cv.toDataURL("image/jpeg", q);
      best = d;
      if (d.length * 0.75 <= ICON_MAX_BYTES) break;
    }
    if (best.length * 0.75 > ICON_MAX_BYTES) {
      const cv = document.createElement("canvas");
      cv.width = 48; cv.height = 48;
      cv.getContext("2d").drawImage(crop.img, r.x, r.y, r.side, r.side, 0, 0, 48, 48);
      best = cv.toDataURL("image/jpeg", 0.5);
    }
    return best;
  }
  function updateIconPreview() {
    const pv = $id("cc-icon-prev");
    if (!pv) return;
    if (crop.icon) pv.innerHTML = '<img src="' + crop.icon + '" alt="自訂頭像預覽">';
    else {
      const el = +($id("cc-element") && $id("cc-element").value) || 9;
      const nm = (($id("cc-name") && $id("cc-name").value) || "自").replace(/^(真究極|究極)/, "").slice(0, 2);
      pv.style.background = ELEM_COLOR[el] || ELEM_COLOR[9];
      pv.textContent = nm;
    }
    const sz = $id("cc-icon-size");
    if (sz) sz.textContent = crop.icon ? "頭像約 " + (Math.round(crop.icon.length * 0.75 / 102.4) / 10) + " KB" : "未裁切頭像：會用屬性顏色的文字徽章";
  }

  // ---------------------------------------------------------------- form
  function blankCard(kind) {
    return {
      id: "", kind: kind || "character", name: "", nameZh: "", form: "一般", element: 1, rarity: kind === "weapon" ? 5 : 6, species: "6", gender: 3,
      hp: "", atk: "", skills: [blankSkill(), blankSkill(), blankSkill()], opening: false, tap: false, piercing: false, target: "all",
      abilities: "", soul: "", ex: "", dmgCap: "", assistName: "", assistText: "", assistJp: "", assistTier: 1,
      weaponStage: 1, weaponSkill: "", weaponSkill5: "", weaponAbility: "", weaponAbility5: "", weaponPt: "", weaponCond: "", weaponMult: "",
      icon: "", owned: true, note: "",
    };
  }
  function blankSkill() { return { name: "", pieces: "", desc: "", jp: "", shape: "", mult: "", hits: "", opening: false, tap: false, piercing: false, target: "" }; }

  let editing = null; // card being edited (form state)
  let shotImg = null;

  function buildModal() {
    if ($id("cc-ov")) return;
    const ov = document.createElement("div");
    ov.id = "cc-ov";
    ov.className = "cc-ov";
    const elemOpts = [1, 2, 3, 4, 5, 9].map((k) => '<option value="' + k + '">' + AT_[k] + "</option>").join("");
    const spOpts = Object.keys(SP_).map((k) => '<option value="' + k + '">' + esc_(SP_[k]) + "</option>").join("");
    const sxOpts = Object.keys(SX_).map((k) => '<option value="' + k + '">' + esc_(SX_[k]) + "</option>").join("");
    const rkOpts = RK_.map((r, n) => '<option value="' + (n + 1) + '">' + r + "</option>").join("");
    const skillBlock = (k) => [
      '<div class="cc-sk" data-sk="' + k + '"><b class="t">技能 ' + (k + 1) + "</b>",
      '<div class="cc-grid">',
      '<label class="cc-f">技能名稱<input data-skf="name" data-k="' + k + '"></label>',
      '<label class="cc-f">需要珠數<input data-skf="pieces" data-k="' + k + '" inputmode="numeric" placeholder="例如 5"></label>',
      '<label class="cc-f wide">效果說明<textarea data-skf="desc" data-k="' + k + '"></textarea></label>',
      '<label class="cc-f">技能倍率（選填，玩家實測）<input data-skf="mult" data-k="' + k + '" inputmode="decimal" placeholder="不知道可留空"></label>',
      '<label class="cc-f">攻擊次數（選填）<input data-skf="hits" data-k="' + k + '" inputmode="numeric"></label>',
      "</div>",
      '<div class="cc-row">',
      '<label class="cc-chk"><input type="checkbox" data-skf="opening" data-k="' + k + '">先制／敵出現時自動發動</label>',
      '<label class="cc-chk"><input type="checkbox" data-skf="tap" data-k="' + k + '">操作開始時自動發動</label>',
      '<label class="cc-chk"><input type="checkbox" data-skf="piercing" data-k="' + k + '">貫通</label>',
      '<label class="cc-f">對象<select data-skf="target" data-k="' + k + '"><option value="">未指定</option><option value="all">全體</option><option value="one">單體</option></select></label>',
      "</div></div>",
    ].join("");
    ov.innerHTML = [
      '<div class="cc-md" role="dialog" aria-modal="true" aria-label="新增或編輯自訂角色與武器">',
      '<div class="cc-hd"><h2>新增／編輯自訂角色與武器</h2><button type="button" class="cc-x" id="cc-close">關閉</button>',
      '<div class="cc-tabs"><button type="button" class="cc-tab on" data-cctab="ai">上傳詳細頁截圖 AI 自動建卡</button><button type="button" class="cc-tab" data-cctab="form">手動新增／編輯表單</button><button type="button" class="cc-tab" data-cctab="list">已新增的自訂卡片</button></div></div>',
      '<div class="cc-body">',
      // AI pane
      '<div class="cc-pane on" id="cc-pane-ai">',
      '<p class="cc-note">把遊戲裡「單隻角色／輔助／武器的詳細頁」截圖丟進來，Gemini 會自動讀出名稱、屬性、種族、技能、先制、貫通等資料，先填進表單讓你確認修改後再儲存。使用你在「截圖辨識」裡儲存的免費 Gemini Key。</p>',
      '<div class="cc-drop" id="cc-drop" tabindex="0"><b>拖放詳細頁截圖到這裡、點一下選圖，或按 Ctrl+V 貼上</b><div class="cc-note">手機可直接從相簿選取截圖</div><input type="file" id="cc-ai-file" accept="image/*" style="display:none"></div>',
      '<div class="cc-row" style="margin-top:8px"><span id="cc-key-badge" class="cc-badge">檢查 Key…</span><button type="button" class="cc-btn" id="cc-open-key">設定／查看 Gemini Key（截圖辨識設定）</button></div>',
      '<div id="cc-ai-prev" class="cc-row"></div>',
      '<div class="cc-row"><button type="button" class="cc-btn pri" id="cc-ai-run" disabled>用 Gemini 讀取並填入表單</button><button type="button" class="cc-btn" id="cc-ai-manual">不使用 AI，直接手動填寫</button></div>',
      '<div class="cc-msg" id="cc-ai-msg"></div>',
      "</div>",
      // form pane
      '<div class="cc-pane" id="cc-pane-form">',
      '<div class="cc-msg" id="cc-form-msg"></div>',
      '<div class="cc-row"><span class="cc-badge" id="cc-edit-badge">新增</span><span class="cc-sync"></span></div>',
      '<div class="cc-grid">',
      '<label class="cc-f">種類<select id="cc-kind"><option value="character">角色</option><option value="assist">輔助（アシスト）</option><option value="weapon">武器</option></select></label>',
      '<label class="cc-f">日文名稱<input id="cc-name" placeholder="例如 ゼウス・アビス"></label>',
      '<label class="cc-f">中文／顯示名稱（選填）<input id="cc-namezh"></label>',
      '<label class="cc-f cc-char">型態<select id="cc-form"><option>一般</option><option>究極</option><option>真究極</option></select></label>',
      '<label class="cc-f">屬性<select id="cc-element">' + elemOpts + "</select></label>",
      '<label class="cc-f">稀有度<select id="cc-rarity"><option value="6">★6</option><option value="5">★5</option><option value="4">★4</option><option value="3">★3</option></select></label>',
      '<label class="cc-f cc-char">種族<select id="cc-species">' + spOpts + "</select></label>",
      '<label class="cc-f cc-char">性別<select id="cc-gender">' + sxOpts + "</select></label>",
      '<label class="cc-f cc-char">HP（選填）<input id="cc-hp" inputmode="numeric"></label>',
      '<label class="cc-f cc-char">攻擊力 ATK（選填）<input id="cc-atk" inputmode="numeric"></label>',
      '<label class="cc-f cc-assist">輔助等級<select id="cc-atier"><option value="1">T1</option><option value="2">T2</option><option value="3">T3</option><option value="4">T4</option><option value="5">T5</option></select></label>',
      '<label class="cc-f cc-wep">持有突破階段<select id="cc-wstage">' + rkOpts + "</select></label>",
      "</div>",
      '<div class="cc-card cc-char"><h3>速刷／先制設定</h3><div class="cc-row">',
      '<label class="cc-chk"><input type="checkbox" id="cc-opening">先制／0T：敵出現時自動攻擊</label>',
      '<label class="cc-chk"><input type="checkbox" id="cc-tap">ピース操作開始時自動發動</label>',
      '<label class="cc-chk"><input type="checkbox" id="cc-piercing">攻擊帶貫通</label>',
      '<label class="cc-f">攻擊對象<select id="cc-target"><option value="all">全體</option><option value="one">單體</option></select></label>',
      '</div><div class="cc-note">勾選後，這張自訂角色會被「自動配隊 → 速刷／先制周回」當成開場攻擊手／貫通來源。技能倍率沒填時，傷害計算不會把它的技能傷害算進去（不會亂估）。</div></div>',
      '<div class="cc-card cc-char"><h3>技能（S1／S2／S3）</h3>' + skillBlock(0) + skillBlock(1) + skillBlock(2) + "</div>",
      '<div class="cc-card cc-char"><h3>能力</h3><div class="cc-grid">',
      '<label class="cc-f wide">アビリティ<textarea id="cc-abilities"></textarea></label>',
      '<label class="cc-f">ソウル<input id="cc-soul"></label>',
      '<label class="cc-f">傷害上限<input id="cc-cap" placeholder="例如 7000億"></label>',
      '<label class="cc-f wide">EX 能力<textarea id="cc-ex"></textarea></label>',
      '<label class="cc-f wide">アシスト能力（這隻當輔助時）<textarea id="cc-assist-c"></textarea></label>',
      "</div></div>",
      '<div class="cc-card cc-assist"><h3>輔助能力</h3><div class="cc-grid">',
      '<label class="cc-f">輔助能力名稱<input id="cc-assist-name"></label>',
      '<label class="cc-f wide">輔助效果<textarea id="cc-assist-text"></textarea></label>',
      '<label class="cc-f wide">日文原文（選填）<textarea id="cc-assist-jp"></textarea></label>',
      "</div></div>",
      '<div class="cc-card cc-wep"><h3>武器資料</h3><div class="cc-grid">',
      '<label class="cc-f wide">武器技能（未突破 I）<textarea id="cc-wskill"></textarea></label>',
      '<label class="cc-f wide">武器技能（滿突 V，選填）<textarea id="cc-wskill5"></textarea></label>',
      '<label class="cc-f wide">カスタムアビリティ<textarea id="cc-wab"></textarea></label>',
      '<label class="cc-f wide">PT 解放能力（一行一個）<textarea id="cc-wpt"></textarea></label>',
      '<label class="cc-f wide">裝備條件<input id="cc-wcond" placeholder="例如 同屬性、形狀相同"></label>',
      '<label class="cc-chk"><input type="checkbox" id="cc-wpiercing">武器技能帶貫通</label>',
      "</div></div>",
      '<div class="cc-card"><h3>頭像（選填）</h3>',
      '<div class="cc-iconbox"><div><span class="cc-prev" id="cc-icon-prev">自</span><div class="cc-note" id="cc-icon-size"></div></div>',
      '<div style="flex:1;min-width:200px"><div class="cc-row"><button type="button" class="cc-btn" id="cc-icon-pick">選擇截圖裁切頭像</button><button type="button" class="cc-btn" id="cc-icon-useshot" style="display:none">使用剛才的詳細頁截圖</button><button type="button" class="cc-btn" id="cc-icon-clear">清除頭像</button><input type="file" id="cc-icon-file" accept="image/*" style="display:none"></div>',
      '<div id="cc-crop-area" style="display:none"><div class="cc-cropwrap"><canvas id="cc-crop-cv"></canvas></div>',
      '<div class="cc-row"><label class="cc-f" style="flex:1">裁切大小<input type="range" id="cc-crop-size" min="5" max="100" value="35"></label></div>',
      '<div class="cc-note">點一下或拖曳圖片上的位置來移動綠色框，拉桿調整大小。會縮成 64×64 小圖（約 8KB 以下）。</div>',
      '<div class="cc-row"><button type="button" class="cc-btn pri" id="cc-crop-ok">使用這個範圍當頭像</button></div></div>',
      "</div></div></div>",
      '<div class="cc-grid"><label class="cc-f wide">備註（選填）<input id="cc-note"></label></div>',
      '<div class="cc-row"><label class="cc-chk"><input type="checkbox" id="cc-owned" checked>儲存後直接標記為「持有」</label></div>',
      '<div class="cc-row"><button type="button" class="cc-btn ok" id="cc-save">儲存自訂卡片</button><button type="button" class="cc-btn" id="cc-reset">清空表單</button><button type="button" class="cc-btn danger" id="cc-del-edit" style="display:none">刪除這張</button></div>',
      "</div>",
      // list pane
      '<div class="cc-pane" id="cc-pane-list">',
      '<div class="cc-row"><span class="cc-sync"></span></div>',
      '<div class="cc-row"><button type="button" class="cc-btn pri" id="cc-new">＋ 新增一張</button><button type="button" class="cc-btn" id="cc-export">匯出 JSON</button><button type="button" class="cc-btn" id="cc-import">匯入 JSON</button><input type="file" id="cc-import-file" accept="application/json,.json" style="display:none"></div>',
      '<div class="cc-msg" id="cc-list-msg"></div>',
      '<div class="cc-list" id="cc-list"></div>',
      "</div>",
      "</div></div>",
    ].join("\n");
    document.body.appendChild(ov);
    bindModal();
  }

  function msg(id, type, text) {
    const el = $id(id);
    if (!el) return;
    el.className = "cc-msg" + (text ? " on " + type : "");
    el.textContent = text || "";
  }

  function setTab(t) {
    document.querySelectorAll("#cc-ov .cc-tab").forEach((b) => b.classList.toggle("on", b.dataset.cctab === t));
    ["ai", "form", "list"].forEach((k) => { const p = $id("cc-pane-" + k); if (p) p.classList.toggle("on", k === t); });
    if (t === "list") renderManage();
    if (t === "form" && !editing) fillForm(blankCard("character"));
    updateSyncLabel();
    updateKeyBadge();
  }

  function updateKeyBadge() {
    const b = $id("cc-key-badge");
    if (!b) return;
    const k = getGeminiKey();
    b.textContent = k ? "已設定 Gemini Key" : "尚未設定 Gemini Key（仍可手動填寫）";
  }

  function openModal(tab, opts) {
    buildModal();
    $id("cc-ov").classList.add("on");
    document.documentElement.style.overflow = "hidden";
    if (opts && opts.file) { setTab("ai"); handleAiFile(opts.file); }
    else setTab(tab || "ai");
  }
  function closeModal() {
    const ov = $id("cc-ov");
    if (ov) ov.classList.remove("on");
    document.documentElement.style.overflow = "";
  }

  function fillForm(c) {
    editing = JSON.parse(JSON.stringify(c));
    while (editing.skills.length < 3) editing.skills.push(blankSkill());
    const set = (id, v) => { const el = $id(id); if (el) el.value = v == null ? "" : v; };
    const chk = (id, v) => { const el = $id(id); if (el) el.checked = !!v; };
    set("cc-kind", editing.kind); set("cc-name", editing.name); set("cc-namezh", editing.nameZh); set("cc-form", editing.form || "一般");
    set("cc-element", editing.element || 1); set("cc-rarity", editing.rarity || 6); set("cc-species", editing.species || "6"); set("cc-gender", editing.gender == null ? 3 : editing.gender);
    set("cc-hp", editing.hp); set("cc-atk", editing.atk); set("cc-atier", editing.assistTier || 1); set("cc-wstage", editing.weaponStage || 1);
    chk("cc-opening", editing.opening); chk("cc-tap", editing.tap); chk("cc-piercing", editing.piercing); chk("cc-wpiercing", editing.piercing); set("cc-target", editing.target || "all");
    editing.skills.slice(0, 3).forEach((s, k) => {
      document.querySelectorAll('[data-skf][data-k="' + k + '"]').forEach((el) => {
        const f = el.dataset.skf;
        if (el.type === "checkbox") el.checked = !!s[f]; else el.value = s[f] == null ? "" : s[f];
      });
    });
    set("cc-abilities", editing.abilities); set("cc-soul", editing.soul); set("cc-cap", editing.dmgCap); set("cc-ex", editing.ex); set("cc-assist-c", editing.assistText);
    set("cc-assist-name", editing.assistName); set("cc-assist-text", editing.assistText); set("cc-assist-jp", editing.assistJp);
    set("cc-wskill", editing.weaponSkill); set("cc-wskill5", editing.weaponSkill5); set("cc-wab", editing.weaponAbility); set("cc-wpt", editing.weaponPt); set("cc-wcond", editing.weaponCond);
    set("cc-note", editing.note);
    chk("cc-owned", editing.owned !== false);
    crop.icon = editing.icon || "";
    crop.img = null;
    $id("cc-crop-area").style.display = "none";
    $id("cc-icon-useshot").style.display = shotImg ? "" : "none";
    $id("cc-edit-badge").textContent = editing.id ? "編輯 #" + editing.id : "新增";
    $id("cc-del-edit").style.display = editing.id ? "" : "none";
    updateKindVisibility();
    updateIconPreview();
  }

  function readForm() {
    const v = (id) => { const el = $id(id); return el ? el.value : ""; };
    const c = editing ? { ...editing } : blankCard("character");
    c.kind = v("cc-kind");
    c.name = v("cc-name").trim();
    c.nameZh = v("cc-namezh").trim();
    c.form = v("cc-form");
    c.element = +v("cc-element") || 9;
    c.rarity = +v("cc-rarity") || 6;
    c.species = v("cc-species");
    c.gender = +v("cc-gender");
    c.hp = v("cc-hp").trim(); c.atk = v("cc-atk").trim();
    c.assistTier = +v("cc-atier") || 1;
    c.weaponStage = +v("cc-wstage") || 1;
    c.skills = [0, 1, 2].map((k) => {
      const s = { ...(c.skills && c.skills[k] ? c.skills[k] : blankSkill()) };
      document.querySelectorAll('[data-skf][data-k="' + k + '"]').forEach((el) => {
        const f = el.dataset.skf;
        s[f] = el.type === "checkbox" ? el.checked : el.value.trim();
      });
      return s;
    });
    if (c.kind === "weapon") c.piercing = $id("cc-wpiercing").checked;
    else { c.opening = $id("cc-opening").checked; c.tap = $id("cc-tap").checked; c.piercing = $id("cc-piercing").checked; }
    c.target = v("cc-target") || "all";
    c.abilities = v("cc-abilities").trim(); c.soul = v("cc-soul").trim(); c.dmgCap = v("cc-cap").trim(); c.ex = v("cc-ex").trim();
    c.assistName = v("cc-assist-name").trim();
    c.assistText = c.kind === "assist" ? v("cc-assist-text").trim() : v("cc-assist-c").trim();
    c.assistJp = v("cc-assist-jp").trim();
    c.weaponSkill = v("cc-wskill").trim(); c.weaponSkill5 = v("cc-wskill5").trim(); c.weaponAbility = v("cc-wab").trim(); c.weaponPt = v("cc-wpt").trim(); c.weaponCond = v("cc-wcond").trim();
    c.note = v("cc-note").trim();
    c.owned = $id("cc-owned").checked;
    c.icon = crop.icon || "";
    return c;
  }

  function updateKindVisibility() {
    const kind = $id("cc-kind").value;
    document.querySelectorAll("#cc-pane-form .cc-char").forEach((el) => { el.style.display = kind === "character" ? "" : "none"; });
    document.querySelectorAll("#cc-pane-form .cc-assist").forEach((el) => { el.style.display = kind === "assist" ? "" : "none"; });
    document.querySelectorAll("#cc-pane-form .cc-wep").forEach((el) => { el.style.display = kind === "weapon" ? "" : "none"; });
  }

  function saveForm() {
    const c = readForm();
    if (!c.name && !c.nameZh) { msg("cc-form-msg", "err", "請至少填寫名稱。"); $id("cc-name").focus(); return; }
    const isNew = !c.id;
    if (isNew) c.id = nextId();
    c.id = String(c.id);
    c.updatedAt = now();
    c.ownAt = now();
    c.skills = c.skills.filter((s, k) => k < 3);
    if (store.deleted[c.id]) delete store.deleted[c.id];
    store.cards[c.id] = c;
    commit(isNew ? "create" : "edit");
    try { _fbNotifySave("custom_cards"); } catch (e) {}
    editing = JSON.parse(JSON.stringify(c));
    $id("cc-edit-badge").textContent = "編輯 #" + c.id;
    $id("cc-del-edit").style.display = "";
    msg("cc-form-msg", "ok", (isNew ? "已新增" : "已更新") + "自訂" + KIND_LBL[c.kind] + "「" + dispName(c) + "」（#" + c.id + "）" + (c.owned ? "，並標記為持有。" : "。") + "搜尋、清單、持有清單與自動配隊已更新。");
  }

  function deleteCard(id) {
    id = String(id);
    const c = store.cards[id];
    if (!c) return;
    if (!confirm("確定要刪除自訂" + KIND_LBL[c.kind] + "「" + dispName(c) + "」嗎？")) return;
    delete store.cards[id];
    store.deleted[id] = now();
    try { delete OD.c[id]; delete OD.s[id]; delete OD.w[id]; if (OD.forms) delete OD.forms[id]; localStorage.setItem("elest_own", JSON.stringify(OD)); } catch (e) {}
    commit("delete");
    try { _fbNotifySave("custom_cards"); } catch (e) {}
    if (editing && String(editing.id) === id) fillForm(blankCard("character"));
    msg("cc-list-msg", "ok", "已刪除。");
  }

  function renderManage() {
    const box = $id("cc-list");
    if (!box) return;
    const L = activeCards().sort((a, b) => (+b.id) - (+a.id));
    if (!L.length) { box.innerHTML = '<p class="cc-note">還沒有自訂卡片。可以從「上傳詳細頁截圖 AI 自動建卡」或「手動新增／編輯表單」開始。</p>'; updateSyncLabel(); return; }
    box.innerHTML = L.map((c) => {
      const icon = window.__elestCustomIcon("M", c.id, dispName(c)) || "";
      const own = c.owned !== false;
      const extra = c.kind === "weapon" ? "突破 " + (RK_[(+c.weaponStage || 1) - 1] || "I") : c.kind === "character" ? (c.form || "一般") + (c.opening ? "・先制" : "") + (c.piercing ? "・貫通" : "") : "";
      return '<div class="cc-item" data-ccid="' + esc_(c.id) + '">' + icon + '<div class="cc-meta"><b>' + esc_(dispName(c)) + '</b><div class="sub"><span class="cc-badge">' + KIND_LBL[c.kind] + '</span>' + esc_(AT_[c.element] || "") + " ★" + esc_(c.rarity) + (extra ? "・" + esc_(extra) : "") + "・#" + esc_(c.id) + "・" + (own ? "持有" : "未持有") + "</div></div>" +
        '<div class="cc-acts"><button type="button" class="cc-btn" data-ccedit="' + esc_(c.id) + '">編輯</button><button type="button" class="cc-btn danger" data-ccdel="' + esc_(c.id) + '">刪除</button></div></div>';
    }).join("");
    updateSyncLabel();
  }

  function exportJson() {
    const data = { type: "elest_custom_cards", v: 1, exportedAt: new Date().toISOString(), cards: store.cards, deleted: store.deleted };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "elest_custom_cards_" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function importJson(txt) {
    const j = JSON.parse(txt);
    const inc = normalizeStore(j && j.cards ? j : { cards: Array.isArray(j) ? j : {} });
    let n = 0;
    Object.values(inc.cards).forEach((c) => {
      if (!c || typeof c !== "object") return;
      const kind = ["character", "assist", "weapon"].includes(c.kind) ? c.kind : "character";
      let id = String(c.id || "");
      if (!/^9\d{4,}$/.test(id) || (CB[id] && !store.cards[id]) || (W[id] && !store.cards[id]) || (ASM[id] && !store.cards[id])) id = nextId();
      const card = { ...blankCard(kind), ...c, id, kind };
      card.updatedAt = now(); card.ownAt = now();
      if (!Array.isArray(card.skills)) card.skills = [];
      store.cards[id] = card;
      if (store.deleted[id]) delete store.deleted[id];
      n++;
    });
    commit("import");
    return n;
  }

  // ---------------------------------------------------------------- image helpers
  function loadImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type || "image/")) { reject(new Error("請選擇圖片檔")); return; }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("圖片讀取失敗")); };
      img.src = url;
    });
  }

  async function handleAiFile(file) {
    try {
      shotImg = await loadImageFile(file);
      const prev = $id("cc-ai-prev");
      prev.innerHTML = "";
      const im = document.createElement("img");
      im.src = shotImg.src;
      im.alt = "詳細頁截圖預覽";
      im.style.cssText = "max-width:220px;max-height:300px;border-radius:var(--radius);border:1px solid var(--line)";
      // shotImg.src may be revoked; draw to canvas instead
      const cv = document.createElement("canvas");
      const sc = Math.min(1, 300 / Math.max(shotImg.naturalWidth, shotImg.naturalHeight));
      cv.width = Math.round(shotImg.naturalWidth * sc); cv.height = Math.round(shotImg.naturalHeight * sc);
      cv.getContext("2d").drawImage(shotImg, 0, 0, cv.width, cv.height);
      cv.style.cssText = im.style.cssText;
      prev.appendChild(cv);
      $id("cc-ai-run").disabled = false;
      msg("cc-ai-msg", "info", "已載入截圖，按「用 Gemini 讀取並填入表單」。");
    } catch (e) { msg("cc-ai-msg", "err", e.message); }
  }

  async function runAi() {
    if (!shotImg) { msg("cc-ai-msg", "err", "請先上傳詳細頁截圖。"); return; }
    const key = getGeminiKey();
    if (!key) { msg("cc-ai-msg", "err", "尚未設定 Gemini Key。請按「設定／查看 Gemini Key」，或改用手動填寫。"); return; }
    const btn = $id("cc-ai-run");
    btn.disabled = true;
    msg("cc-ai-msg", "info", "Gemini 讀取中…");
    try {
      const b64 = imgToJpegB64(shotImg, 2048);
      const { model, json } = await window.__elestGemini.request(key, "auto", {
        contents: [{ parts: [{ text: AI_PROMPT }, { inline_data: { mime_type: "image/jpeg", data: b64 } }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
      });
      const item = window.__elestGemini.readItems(json)[0];
      if (!item?.jp_name) throw new Error("未讀到名稱，請使用日文名稱清楚的單張詳細頁");
      const f = aiToForm(item);
      f.id = "";
      fillForm(f);
      // default crop from screenshot
      setCropImage(shotImg);
      setTab("form");
      msg("cc-form-msg", "info", "Gemini（" + model + "）已讀取截圖並填入表單。AI 可能有誤，請逐欄確認、修正後再按「儲存自訂卡片」。");
    } catch (e) {
      msg("cc-ai-msg", "err", "AI 讀取失敗：" + (e && e.message ? e.message : e) + "。可以改用手動填寫。");
    } finally { btn.disabled = !shotImg; }
  }

  function setCropImage(img) {
    crop.img = img;
    crop.cx = 0.5; crop.cy = 0.28; crop.size = 0.35;
    $id("cc-crop-size").value = 35;
    $id("cc-crop-area").style.display = "";
    drawCrop();
  }

  // ---------------------------------------------------------------- events
  function bindModal() {
    const ov = $id("cc-ov");
    ov.addEventListener("click", (e) => {
      if (e.target === ov) closeModal();
      const tab = e.target.closest("[data-cctab]");
      if (tab) setTab(tab.dataset.cctab);
      const ed = e.target.closest("[data-ccedit]");
      if (ed) { const c = store.cards[ed.dataset.ccedit]; if (c) { shotImg = null; fillForm(c); setTab("form"); msg("cc-form-msg", "", ""); } }
      const dl = e.target.closest("[data-ccdel]");
      if (dl) deleteCard(dl.dataset.ccdel);
    });
    $id("cc-close").addEventListener("click", closeModal);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && ov.classList.contains("on")) closeModal(); });

    const drop = $id("cc-drop");
    drop.addEventListener("click", () => $id("cc-ai-file").click());
    drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $id("cc-ai-file").click(); } });
    ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
    ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
    drop.addEventListener("drop", (e) => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) handleAiFile(f); });
    $id("cc-ai-file").addEventListener("change", (e) => { const f = e.target.files && e.target.files[0]; if (f) handleAiFile(f); e.target.value = ""; });
    document.addEventListener("paste", (e) => {
      if (!ov.classList.contains("on")) return;
      const items = (e.clipboardData && e.clipboardData.items) || [];
      for (const it of items) if (it.type && it.type.startsWith("image/")) {
        const f = it.getAsFile();
        if (!f) continue;
        if ($id("cc-pane-form").classList.contains("on")) loadImageFile(f).then(setCropImage).catch(() => {});
        else { setTab("ai"); handleAiFile(f); }
        e.preventDefault();
        break;
      }
    });
    $id("cc-ai-run").addEventListener("click", runAi);
    $id("cc-ai-manual").addEventListener("click", () => { fillForm(blankCard("character")); if (shotImg) setCropImage(shotImg); setTab("form"); msg("cc-form-msg", "", ""); });
    $id("cc-open-key").addEventListener("click", () => {
      closeModal();
      if (typeof window.openElestScanner === "function") window.openElestScanner("scan");
      setTimeout(() => { const d = document.getElementById("sc-gem-box"); if (d) { d.open = true; d.scrollIntoView({ block: "center" }); } }, 150);
    });
    window.addEventListener("elest-gemini-key-updated", updateKeyBadge);

    $id("cc-kind").addEventListener("change", () => {
      updateKindVisibility();
      if (editing && !editing.id) {
        const r = $id("cc-rarity");
        if ($id("cc-kind").value === "weapon" && r.value === "6") r.value = "5";
        if ($id("cc-kind").value !== "weapon" && r.value === "5" && editing.kind === "weapon") r.value = "6";
        editing.kind = $id("cc-kind").value;
      }
    });
    $id("cc-element").addEventListener("change", updateIconPreview);
    $id("cc-name").addEventListener("input", updateIconPreview);
    $id("cc-save").addEventListener("click", saveForm);
    $id("cc-reset").addEventListener("click", () => { shotImg = null; fillForm(blankCard("character")); msg("cc-form-msg", "", ""); });
    $id("cc-del-edit").addEventListener("click", () => { if (editing && editing.id) { deleteCard(editing.id); setTab("list"); } });

    $id("cc-icon-pick").addEventListener("click", () => $id("cc-icon-file").click());
    $id("cc-icon-file").addEventListener("change", (e) => { const f = e.target.files && e.target.files[0]; if (f) loadImageFile(f).then(setCropImage).catch((err) => msg("cc-form-msg", "err", err.message)); e.target.value = ""; });
    $id("cc-icon-useshot").addEventListener("click", () => { if (shotImg) setCropImage(shotImg); });
    $id("cc-icon-clear").addEventListener("click", () => { crop.icon = ""; crop.img = null; $id("cc-crop-area").style.display = "none"; updateIconPreview(); });
    $id("cc-crop-size").addEventListener("input", (e) => { crop.size = Math.max(0.05, Math.min(1, +e.target.value / 100)); drawCrop(); });
    $id("cc-crop-ok").addEventListener("click", () => { crop.icon = makeIcon(); updateIconPreview(); });
    const cv = $id("cc-crop-cv");
    const moveCrop = (e) => {
      if (!crop.img) return;
      const r = cv.getBoundingClientRect();
      crop.cx = (e.clientX - r.left) / r.width; crop.cy = (e.clientY - r.top) / r.height;
      drawCrop();
    };
    let dragging = false;
    cv.addEventListener("pointerdown", (e) => { dragging = true; try { cv.setPointerCapture(e.pointerId); } catch (x) {} moveCrop(e); });
    cv.addEventListener("pointermove", (e) => { if (dragging) moveCrop(e); });
    cv.addEventListener("pointerup", () => { dragging = false; });
    cv.addEventListener("pointercancel", () => { dragging = false; });

    $id("cc-new").addEventListener("click", () => { shotImg = null; fillForm(blankCard("character")); setTab("form"); msg("cc-form-msg", "", ""); });
    $id("cc-export").addEventListener("click", exportJson);
    $id("cc-import").addEventListener("click", () => $id("cc-import-file").click());
    $id("cc-import-file").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f) return;
      try { const n = importJson(await f.text()); msg("cc-list-msg", "ok", "已匯入 " + n + " 張自訂卡片。"); }
      catch (err) { msg("cc-list-msg", "err", "匯入失敗：" + err.message); }
    });
  }

  // header + scanner entry points
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-open-custom]");
    if (!b) return;
    e.preventDefault();
    const scOv = document.getElementById("sc-ov");
    if (scOv && scOv.classList.contains("on")) { const x = document.getElementById("sc-close"); if (x) x.click(); }
    openModal(b.dataset.openCustom === "list" ? "list" : b.dataset.openCustom === "form" ? "form" : "ai");
  });

  function injectScannerLink() {
    const pane = document.getElementById("sc-pane-scan");
    if (!pane || pane.querySelector(".sc-cc-link")) return;
    const div = document.createElement("div");
    div.className = "sc-cc-link";
    div.innerHTML = '<span>找不到新角色？</span><button type="button" class="sc-btn pri" data-open-custom="ai">點此直接截圖建新卡</button><button type="button" class="sc-btn" data-open-custom="list">管理自訂卡片</button>';
    const drop = document.getElementById("sc-drop");
    if (drop && drop.parentElement === pane) drop.insertAdjacentElement("afterend", div);
    else pane.insertBefore(div, pane.firstChild);
  }
  const mo = new MutationObserver(() => injectScannerLink());
  mo.observe(document.body, { childList: true, subtree: true });

  // roster toggles -> persist owned flag on custom cards
  document.addEventListener("click", () => { setTimeout(syncOwnedFromOD, 0); }, true);
  document.addEventListener("change", () => { setTimeout(syncOwnedFromOD, 0); }, true);

  // ---------------------------------------------------------------- init
  function wrapRemote() {
    const br = window.__elestStateBridge;
    if (!br || br.__ccWrapped || typeof br.applyRemoteState !== "function") return;
    const orig = br.applyRemoteState;
    br.applyRemoteState = function (data) {
      const r = orig.apply(this, arguments);
      try { mergeAll(); refreshUI(); } catch (e) { console.warn("[CustomCards] re-merge after remote", e); }
      return r;
    };
    br.__ccWrapped = true;
  }

  function init() {
    if (!hasLex()) { console.warn("[CustomCards] DB 尚未載入"); return; }
    mergeAll();
    wrapRemote();
    refreshUI();
    injectScannerLink();
    initCloud();
    window.addEventListener("storage", (e) => {
      if (e.key === LS_KEY) { store = loadLocal(); mergeAll(); refreshUI(); renderManage(); }
    });
  }

  window.__elestCustomCards = {
    open: openModal,
    close: closeModal,
    list: () => activeCards(),
    store: () => JSON.parse(JSON.stringify(store)),
    remerge: () => { mergeAll(); refreshUI(); },
    models: GEMINI_MODELS,
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
