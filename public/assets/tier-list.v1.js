/* tier-list.v1.js — 「🏆 評價榜」分頁：クエスト最強榜＋競技場最強榜（每 12 小時自動同步）
 * 讀取 ./assets/tier-list.json（由 scripts/sync_tier_list.mjs 產生），只顯示檔案內實際存在的資料。
 * 以獨立分頁按鈕注入 #nav；不修改其他分頁內容。零外部依賴。
 * 依賴頁面既有全域：DB（db.v9.js）、window.__elestScannerBridge（頭像、持有切換）。 */
(function () {
  "use strict";
  if (window.__elestTierListLoaded) return;
  window.__elestTierListLoaded = true;

  var TAB_LABEL = "🏆 評價榜";
  var DATA_URL = "./assets/tier-list.json";
  var EL = { 1: "火", 2: "水", 3: "木", 4: "光", 5: "闇", 9: "無" };
  var EL_ORDER = [1, 2, 3, 4, 5, 9];
  var TOP_RANKS = ["SSS", "SS", "S"];

  var state = {
    data: null, error: null, loading: false,
    active: false, board: "quest", el: 0, own: "all", q: ""
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) { u = String(u || ""); return /^https?:\/\//i.test(u) ? u : ""; }
  function nz(s) { return String(s || "").normalize("NFKC").replace(/[\s\u3000]/g, "").toLowerCase(); }
  function bridge() { return window.__elestScannerBridge || null; }
  function db() { try { return typeof DB !== "undefined" ? DB : null; } catch (e) { return null; } }

  var groupById = null;
  function groupOf(e) {
    var D = db();
    if (!D || !Array.isArray(D.CH)) return null;
    if (!groupById) {
      groupById = new Map();
      D.CH.forEach(function (c) { (c.i || []).forEach(function (i) { groupById.set(String(i), c); }); groupById.set(String(c.b), c); });
    }
    return groupById.get(String(e.baseId || e.dbId || "")) || null;
  }
  function isOwned(e) {
    var c = groupOf(e);
    return !!(c && c.o);
  }
  function iconHtml(e) {
    var b = bridge(), D = db();
    var id = e.dbId || e.baseId;
    if (b && typeof b.mi === "function" && id) return b.mi(String(id));
    var v = e.sprite;
    if ((v === null || v === undefined) && D && D.mp && id) v = D.mp[String(id)];
    if (v === undefined || v === null) return '<span class="tl-noicon">' + esc(String(e.name).slice(0, 3)) + "</span>";
    var q = v % 784;
    return '<span class="ic M' + (Math.floor(v / 784)) + '" style="--x:' + (q % 28) + ";--y:" + Math.floor(q / 28) + '" role="img" aria-label="' + esc(e.name) + '"></span>';
  }
  function fmtTaipei(d) {
    if (!d) return "尚無紀錄";
    var t = new Date(d);
    if (isNaN(t)) return String(d);
    var s = new Date(t.getTime() + 8 * 3600 * 1000).toISOString();
    return s.slice(0, 10).replace(/-/g, "/") + " " + s.slice(11, 16);
  }

  /* ---------------- 導覽列注入 ---------------- */
  function nav() { return document.getElementById("nav"); }
  function main() { return document.getElementById("m"); }

  function ensureTab() {
    var n = nav();
    if (!n) return;
    var btn = n.querySelector("[data-tl-tab]");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("data-tl-tab", "1");
      btn.textContent = TAB_LABEL;
      n.appendChild(btn);
    } else if (btn !== n.lastElementChild) {
      n.appendChild(btn);
    }
    btn.classList.toggle("on", state.active);
    if (state.active) {
      Array.prototype.forEach.call(n.querySelectorAll("button.on"), function (b) { if (b !== btn) b.classList.remove("on"); });
    }
  }

  function ensurePanel() {
    if (!state.active) return;
    var m = main();
    if (!m) return;
    if (!m.querySelector("#tl-root")) renderPanel();
  }

  function activate() {
    state.active = true;
    // 清掉全域搜尋字，避免主程式以搜尋結果覆蓋
    var q = document.getElementById("q");
    if (q && q.value) { q.value = ""; q.dispatchEvent(new Event("input", { bubbles: true })); }
    renderPanel();
    ensureTab();
    window.scrollTo(0, 0);
  }
  function deactivate() {
    if (!state.active) return;
    state.active = false;
    ensureTab();
  }

  /* ---------------- 資料 ---------------- */
  function load() {
    if (state.loading || state.data) return;
    state.loading = true;
    fetch(DATA_URL, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { state.data = j; state.error = null; })
      .catch(function (e) { state.error = String((e && e.message) || e); })
      .then(function () { state.loading = false; if (state.active) renderPanel(); });
  }

  function boardData() {
    var d = state.data;
    return d && d[state.board] && Array.isArray(d[state.board].tiers) ? d[state.board] : null;
  }

  function filteredEntries(t) {
    var q = nz(state.q);
    return t.entries.filter(function (e) {
      if (state.el && Number(e.el) !== state.el) return false;
      if (state.own !== "all") {
        var o = isOwned(e);
        if (state.own === "owned" && !o) return false;
        if (state.own === "unowned" && o) return false;
      }
      if (q && !(nz(e.name).indexOf(q) >= 0 || nz(e.dbName).indexOf(q) >= 0 || String(e.dbId || "") === q.replace(/^#/, ""))) return false;
      return true;
    });
  }

  /* ---------------- 畫面 ---------------- */
  function cardHtml(e) {
    var owned = isOwned(e);
    var matched = !!(e.dbId || e.baseId);
    var elc = e.el ? " e" + Number(e.el) : "";
    var meta = [];
    if (e.el && EL[e.el]) meta.push(EL[e.el]);
    if (e.rarity) meta.push("★" + e.rarity);
    if (e.score !== null && e.score !== undefined && e.score !== "") meta.push(String(e.score));
    var ext = safeUrl(e.altemaUrl) || safeUrl(e.sourceUrl);
    var extTitle = safeUrl(e.altemaUrl) ? "在 Altema 查看角色評價" : "查看榜單原文";
    return '<div class="tl-card' + elc + (owned ? " owned" : "") + '" data-tl-id="' + esc(e.baseId || "") + '">' +
      '<button type="button" class="tl-icon" data-tl-open="' + esc(e.dbId || e.baseId || "") + '"' + (matched ? ' title="查看角色詳細資料"' : " disabled") + ">" + iconHtml(e) + "</button>" +
      '<div class="tl-name" title="' + esc(e.name) + '">' + esc(e.name) + "</div>" +
      (meta.length ? '<div class="tl-meta">' + esc(meta.join("・")) + "</div>" : "") +
      (e.role ? '<div class="tl-role">' + esc(e.role) + "</div>" : "") +
      '<div class="tl-actions">' +
      '<button type="button" class="tl-own' + (owned ? " on" : "") + '" data-tl-toggle="' + esc(e.baseId || "") + '" aria-pressed="' + owned + '"' + (matched ? "" : " disabled") + ' title="切換持有狀態">' + (owned ? "✓ 已持有" : "未持有") + "</button>" +
      (ext ? '<a class="tl-ext" href="' + esc(ext) + '" target="_blank" rel="noopener" title="' + extTitle + '" aria-label="' + extTitle + '：' + esc(e.name) + '">↗</a>' : "") +
      "</div></div>";
  }

  function summaryHtml(bd) {
    var d = state.data;
    var tops = bd.tiers.filter(function (t) { return TOP_RANKS.indexOf(t.rank) >= 0; });
    var total = 0, owned = 0;
    var per = tops.map(function (t) {
      var o = t.entries.filter(isOwned).length;
      total += t.entries.length; owned += o;
      return t.rank + " " + o + "/" + t.entries.length;
    });
    var used = (d.sources || []).filter(function (s) { return s.used; })[0] || null;
    var altema = (d.sources || []).filter(function (s) { return s.key === "altema"; })[0] || null;
    var srcLink = safeUrl(bd.sourceUrl) || (used && safeUrl(used.url)) || "";
    var srcName = d.preservedFromPrevious ? (d.activeSource==="altema"?"Altema 已保存榜單":"Altema 官方 note 已保存榜單") : used ? (used.key === "altema" ? "Altema 最強キャラランキング" : "Altema 官方 note：最強キャラランキング") : "—";
    var h = '<div class="tl-summary">';
    h += '<div class="tl-stat"><span class="k">已持有頂級角色（' + esc(tops.map(function (t) { return t.rank; }).join("／")) + '）</span><span class="v">' + owned + " <small>/ " + total + "　" + esc(per.join("・")) + "</small></span></div>";
    h += '<div class="tl-stat"><span class="k">榜單資料更新時間（台北時間）</span><span class="v" style="font-size:15px">' + esc(fmtTaipei(d.updatedAt)) + "</span></div>";
    h += '<div class="tl-stat"><span class="k">原始來源最後更新（台北時間）</span><span class="v" style="font-size:15px">' + esc(used && used.lastUpdated ? fmtTaipei(used.lastUpdated) : "來源未標示") + "</span></div>";
    h += '<div class="tl-stat"><span class="k">原始來源</span><span class="v" style="font-size:14px">' + (srcLink ? '<a href="' + esc(srcLink) + '" target="_blank" rel="noopener">' + esc(srcName) + " ↗</a>" : esc(srcName)) + "</span></div>";
    h += "</div>";
    if (altema && !altema.ok && used && used.key !== "altema") {
      h += '<div class="tl-note">Altema 原站目前無法讀取' + (altema.note ? "（" + esc(altema.note) + "）" : "") + "，本榜改用 Altema 官方在 note.com 發布的同一份「最強キャラランキング」。Altema 恢復後，自動同步會改回直接讀取 Altema 榜單。" +
        (altema.url ? ' <a href="' + esc(safeUrl(altema.url)) + '" target="_blank" rel="noopener">Altema 榜單頁 ↗</a>' : "") + "</div>";
    }
    if(d.preservedFromPrevious&&!d.noteChanged)h+='<div class="tl-note">目前無法核對新榜單，保留上次成功讀取的名單。</div>';
    if (d.noteChanged) h += '<div class="tl-note">來源榜單圖片已更新，新內容尚待核對，目前顯示的是上一次核對完成的榜單。</div>';
    return h;
  }

  function filtersHtml() {
    var h = '<div class="tl-filters">';
    h += '<div class="tl-fgroup"><span>屬性篩選</span><button type="button" class="tl-chip" data-tl-el="0" aria-pressed="' + (state.el === 0) + '">全屬性</button>';
    EL_ORDER.forEach(function (a) { h += '<button type="button" class="tl-chip e' + a + '" data-tl-el="' + a + '" aria-pressed="' + (state.el === a) + '">' + EL[a] + "</button>"; });
    h += "</div>";
    h += '<div class="tl-fgroup"><span>持有篩選</span>' + [["all", "全部"], ["owned", "只看已持有"], ["unowned", "只看未持有"]].map(function (x) {
      return '<button type="button" class="tl-chip" data-tl-own="' + x[0] + '" aria-pressed="' + (state.own === x[0]) + '">' + x[1] + "</button>";
    }).join("") + "</div>";
    h += '<input type="search" class="tl-search" data-tl-q placeholder="搜尋角色名稱" aria-label="搜尋評價榜角色" value="' + esc(state.q) + '">';
    h += '<span class="tl-count" data-tl-count></span></div>';
    return h;
  }

  function rowsHtml(bd) {
    var shown = 0, all = 0;
    var h = '<div class="tl-board">';
    bd.tiers.forEach(function (t) {
      all += t.entries.length;
      var L = filteredEntries(t);
      shown += L.length;
      if (!L.length) return;
      var ownedN = t.entries.filter(isOwned).length;
      h += '<div class="tl-row"><div class="tl-rank r-' + esc(t.rank) + '"><b>' + esc(t.rank) + "</b><small>" + ownedN + "/" + t.entries.length + " 持有</small></div>" +
        '<div class="tl-cells">' + L.map(cardHtml).join("") + "</div></div>";
    });
    if (!shown) h += '<div class="tl-empty">沒有符合條件的角色。</div>';
    h += "</div>";
    var om = bd.omittedTiers || [];
    om.forEach(function (o) { h += '<p class="tl-omitted">※ ' + esc(o.rank) + "ランク：" + esc(o.note) + "</p>"; });
    return { html: h, shown: shown, all: all };
  }

  function renderPanel() {
    var m = main();
    if (!m) return;
    var prevSearch = m.querySelector("[data-tl-q]");
    var hadFocus = prevSearch && document.activeElement === prevSearch;
    var caret = hadFocus ? prevSearch.selectionStart : null;
    var h = '<div id="tl-root">';
    h += '<div class="tl-hero"><div><h2>🏆 評價榜</h2><p>クエスト（關卡／高難）與競技場（アリーナ）最強角色榜，隨自動同步更新。</p></div>' +
      '<div class="tl-seg" role="group" aria-label="選擇榜單">' +
      '<button type="button" data-tl-board="quest" aria-pressed="' + (state.board === "quest") + '">⚔️ クエスト最強榜（關卡／高難）</button>' +
      '<button type="button" data-tl-board="arena" aria-pressed="' + (state.board === "arena") + '">🏟️ 競技場最強榜（アリーナ）</button>' +
      "</div></div>";
    if (state.error) {
      h += '<div class="tl-note">評價榜資料讀取失敗（' + esc(state.error) + "）。</div>";
    } else if (!state.data) {
      h += '<p class="tl-empty">評價榜載入中…</p>';
      load();
    } else {
      var bd = boardData();
      if (!bd) h += '<div class="tl-note">這個榜單目前沒有資料。</div>';
      else {
        h += summaryHtml(bd);
        h += filtersHtml();
        var rows = rowsHtml(bd);
        h += rows.html;
        h += '<p class="tl-foot">點角色頭像可開啟站內詳細資料；點「已持有／未持有」可切換持有狀態，與其他分頁同步。↗ 會開啟原始榜單或 Altema 角色評價頁。角色名稱保留遊戲內日文原名。</p>';
        h += "</div>";
        m.innerHTML = h;
        var c = m.querySelector("[data-tl-count]");
        if (c) c.textContent = "顯示 " + rows.shown + " / " + rows.all + " 隻";
        restoreFocus(m, hadFocus, caret);
        return;
      }
    }
    h += "</div>";
    m.innerHTML = h;
    restoreFocus(m, hadFocus, caret);
  }
  function restoreFocus(m, hadFocus, caret) {
    if (!hadFocus) return;
    var s = m.querySelector("[data-tl-q]");
    if (s) { s.focus(); try { s.setSelectionRange(caret, caret); } catch (e) {} }
  }

  /* ---------------- 互動 ---------------- */
  function openDetail(id) {
    if (!id) return;
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("data-go", "0");
    b.setAttribute("data-q", "#" + id);
    b.hidden = true;
    document.body.appendChild(b);
    b.click();
    b.remove();
  }
  function toggleOwn(baseId) {
    if (!baseId) return;
    var c = groupOf({ baseId: baseId });
    var now = !!(c && c.o);
    var b = bridge();
    if (b && typeof b.toggleOwn === "function") {
      b.toggleOwn("c", String(baseId), !now);
    } else {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("data-tog", "c," + baseId);
      btn.hidden = true;
      document.body.appendChild(btn);
      btn.click();
      btn.remove();
    }
    if (state.active) renderPanel();
  }

  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var tab = t.closest("[data-tl-tab]");
    if (tab) { ev.preventDefault(); activate(); return; }
    var navBtn = t.closest("#nav button");
    if (navBtn) { deactivate(); return; }
    if (!state.active) return;
    var root = t.closest("#tl-root");
    if (!root) {
      // 站內連結跳到其他分頁時離開評價榜
      if (t.closest("[data-go],[data-tab]")) deactivate();
      return;
    }
    var b = t.closest("button");
    if (!b) return;
    if (b.dataset.tlBoard) { state.board = b.dataset.tlBoard; renderPanel(); }
    else if (b.dataset.tlEl !== undefined) { state.el = Number(b.dataset.tlEl) || 0; renderPanel(); }
    else if (b.dataset.tlOwn) { state.own = b.dataset.tlOwn; renderPanel(); }
    else if (b.dataset.tlOpen !== undefined) { openDetail(b.dataset.tlOpen); }
    else if (b.dataset.tlToggle !== undefined) { toggleOwn(b.dataset.tlToggle); }
  }, true);

  document.addEventListener("input", function (ev) {
    if (ev.target && ev.target.matches && ev.target.matches("[data-tl-q]")) { state.q = ev.target.value; renderPanel(); }
    if (ev.target && ev.target.id === "q" && state.active && ev.target.value) { deactivate(); }
  }, true);

  // 持有狀態在別處變動（持有切換、批量標記、雲端同步重繪）時同步更新
  var pending = false;
  function scheduleRefresh() {
    if (!state.active || pending) return;
    pending = true;
    setTimeout(function () { pending = false; if (state.active && main() && main().querySelector("#tl-root")) renderPanel(); }, 60);
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (t && t.closest && t.closest("[data-tog],[data-own],[data-open-scanner],[data-sc]")) scheduleRefresh();
  });
  window.addEventListener("storage", function (e) { if (!e.key || e.key === "elest_own") scheduleRefresh(); });
  window.addEventListener("focus", scheduleRefresh);

  function boot() {
    var n = nav(), m = main();
    if (!n || !m) return;
    ensureTab();
    new MutationObserver(function () { ensureTab(); ensurePanel(); }).observe(n, { childList: true });
    new MutationObserver(function () {
      ensurePanel();
      if (state.active) {
        var hc = document.getElementById("hcnt");
        if (hc && hc.__tlLast !== hc.textContent) { hc.__tlLast = hc.textContent; scheduleRefresh(); }
      }
    }).observe(m, { childList: true });
    var hc = document.getElementById("hcnt");
    if (hc) new MutationObserver(scheduleRefresh).observe(hc, { childList: true, characterData: true, subtree: true });
    load();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
