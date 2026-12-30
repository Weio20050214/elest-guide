/* tier-list.v1.js — 「評價榜」分頁：クエスト最強榜＋競技場最強榜（每 12 小時自動同步）
 * 讀取 ./assets/tier-list.json（由 scripts/sync_tier_list.mjs 產生），只顯示檔案內實際存在的資料。
 * 由站內分頁和返回機制掛載，榜內篩選只更新結果區。 */
(function () {
  "use strict";

  var DATA_URL = "/assets/tier-list.json";
  var EL = { 1: "火", 2: "水", 3: "木", 4: "光", 5: "闇", 9: "無" };
  var EL_ORDER = [1, 2, 3, 4, 5, 9];
  var TOP_RANKS = ["SSS", "SS", "S"];

  var state = {
    data: null, error: null, loading: false,
    board: "quest", el: 0, own: "all", q: ""
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) { u = String(u || ""); return /^https?:\/\//i.test(u) ? u : ""; }
  function nz(s) { return String(s || "").normalize("NFKC").replace(/[\s\u3000]/g, "").toLowerCase(); }
  function groupOf(e) {
    return CB[e.baseId] || CM[e.dbId];
  }
  function isOwned(e) {
    var c = groupOf(e);
    return !!(c && c.o);
  }
  function iconHtml(e, id) {
    var icon = id ? mi(id, false) : '<span class="tl-noicon">' + esc(String(e.name).slice(0, 3)) + "</span>";
    return '<span class="tl-portrait" aria-hidden="true">' + icon + '</span>';
  }
  function fmtTaipei(d) {
    if (!d) return "尚無紀錄";
    var t = new Date(d);
    if (isNaN(t)) return String(d);
    var s = new Date(t.getTime() + 8 * 3600 * 1000).toISOString();
    return s.slice(0, 10).replace(/-/g, "/") + " " + s.slice(11, 16);
  }

  /* ---------------- 資料 ---------------- */
  function load() {
    if (state.loading || state.data) return;
    state.loading = true;
    state.error = null;
    fetch(DATA_URL, { cache: "no-cache", signal: AbortSignal.timeout(15000) })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) {
        if (!j || !["quest", "arena"].some(function (name) { return Array.isArray(j[name]?.tiers); })) {
          throw new Error("資料格式無法辨識");
        }
        state.data = j;
      })
      .catch(function (e) { state.error = String((e && e.message) || e); })
      .finally(function () {
        state.loading = false;
        var root = document.getElementById("tl-root");
        if (root) renderContent(root);
      });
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
    var group = groupOf(e);
    var owned = !!group?.o;
    var id = String(e.dbId || group?.b || "");
    var detailId = group && (group.i.map(String).includes(id) ? id : group.b);
    var baseId = group?.b || "";
    var elc = e.el ? " e" + Number(e.el) : "";
    // Match the ranked form only. A missing external score is not a zero.
    var form = group?.f?.find(function (f) { return String(f[0]) === id; });
    var external = e.score !== null && e.score !== undefined && e.score !== "";
    var score = external ? "日 " + e.score : form && (form[2] || form[4]) ?
      (form[4] ? "站 " : "估 ") + form[2] : "未評分";
    var element = e.el && EL[e.el] ? '<b class="a' + Number(e.el) + '">' + esc(EL[e.el]) + '</b>' : "";
    var ext = safeUrl(e.altemaUrl) || safeUrl(e.sourceUrl);
    var extTitle = safeUrl(e.altemaUrl) ? "在 Altema 查看角色評價" : "查看榜單原文";
    var info = iconHtml(e, id) + '<span class="tl-name" title="' + esc(e.name) + '">' + esc(e.name) + "</span>" +
      '<span class="tl-meta">' + element + '<span>' + esc(score) + '</span></span>' +
      (e.rarity ? '<span class="tl-stars">' + esc(e.rarity) + '星</span>' : '') +
      (e.role ? '<span class="tl-role">' + esc(e.role) + "</span>" : "");
    var primary = detailId ? '<button type="button" class="tl-open" data-tl-open="' + esc(detailId) + '" aria-label="查看 ' + esc(e.name) + ' 的詳細資料">' + info + '</button>' :
      ext ? '<a class="tl-open" href="' + esc(ext) + '" target="_blank" rel="noopener">' + info + '</a>' :
      '<div class="tl-open">' + info + '</div>';
    return '<div class="tl-card' + elc + (owned ? " owned" : "") + '" data-tl-id="' + esc(baseId) + '">' +
      primary +
      '<div class="tl-actions">' +
      (group ? '<button type="button" class="tl-own' + (owned ? " on" : "") + '" data-tl-toggle="' + esc(baseId) + '" aria-pressed="' + owned + '" aria-label="' + esc(e.name) + ' 持有狀態">' + ownLabel(owned) + "</button>" : "") +
      (ext ? '<a class="tl-ext" href="' + esc(ext) + '" target="_blank" rel="noopener" title="' + extTitle + '" aria-label="' + extTitle + '：' + esc(e.name) + '">來源</a>' : "") +
      "</div></div>";
  }
  function ownLabel(owned) { return owned ? "已持有" : "未持有"; }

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
    h += '<div class="tl-stat"><span class="k">持有（' + esc(tops.map(function (t) { return t.rank; }).join("／")) + '）</span><span class="v">' + owned + " <small>/ " + total + "　" + esc(per.join("・")) + "</small></span></div>";
    h += '<div class="tl-stat"><span class="k">站內更新（台北）</span><span class="v" style="font-size:var(--size-14)">' + esc(fmtTaipei(d.updatedAt)) + "</span></div>";
    h += '<div class="tl-stat"><span class="k">原始更新（台北）</span><span class="v" style="font-size:var(--size-14)">' + esc(used && used.lastUpdated ? fmtTaipei(used.lastUpdated) : "來源未標示") + "</span></div>";
    h += '<div class="tl-stat"><span class="k">原始來源</span><span class="v" style="font-size:var(--size-14)">' + (srcLink ? '<a href="' + esc(srcLink) + '" target="_blank" rel="noopener">' + esc(srcName) + " ↗</a>" : esc(srcName)) + "</span></div>";
    h += "</div>";
    if (altema && !altema.ok && used && used.key !== "altema") {
      h += '<details class="tl-note"><summary>Altema 主站未取得，採用官方 note 榜單</summary>Altema 原站目前無法讀取' + (altema.note ? "（" + esc(altema.note) + "）" : "") + "，本榜改用 Altema 官方在 note.com 發布的同一份「最強キャラランキング」。Altema 恢復後，自動同步會改回直接讀取 Altema 榜單。" +
        (altema.url ? ' <a href="' + esc(safeUrl(altema.url)) + '" target="_blank" rel="noopener">Altema 榜單頁 ↗</a>' : "") + "</details>";
    }
    if(d.preservedFromPrevious&&!d.noteChanged)h+='<div class="tl-note">目前無法核對新榜單，保留上次成功讀取的名單。</div>';
    if (d.noteChanged) h += '<div class="tl-note">來源榜單圖片已更新，新內容尚待核對，目前顯示的是上一次核對完成的榜單。</div>';
    return h;
  }

  function filtersHtml(rows) {
    var h = '<div class="tl-filters">';
    h += '<div class="tl-fgroup" role="group" aria-label="屬性篩選"><span>屬性篩選</span><button type="button" class="tl-chip" data-tl-el="0" aria-pressed="' + (state.el === 0) + '">全部</button>';
    EL_ORDER.forEach(function (a) { h += '<button type="button" class="tl-chip e' + a + '" data-tl-el="' + a + '" aria-pressed="' + (state.el === a) + '">' + EL[a] + "</button>"; });
    h += "</div>";
    h += '<div class="tl-fgroup"><span>持有篩選</span>' + [["all", "全部"], ["owned", "只看已持有"], ["unowned", "只看未持有"]].map(function (x) {
      return '<button type="button" class="tl-chip" data-tl-own="' + x[0] + '" aria-pressed="' + (state.own === x[0]) + '">' + x[1] + "</button>";
    }).join("") + "</div>";
    h += '<input type="search" class="tl-search" data-tl-q placeholder="搜尋角色名稱" aria-label="搜尋評價榜角色" value="' + esc(state.q) + '">';
    h += '<span class="tl-count" data-tl-count role="status">' + countLabel(rows) + '</span></div>';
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
      h += '<div class="tl-row"><div class="tl-rank r-' + esc(t.rank) + '"><b>' + esc(t.rank) + '</b><small data-tl-rank="' + esc(t.rank) + '">' + ownedN + "/" + t.entries.length + " 持有</small></div>" +
        '<div class="tl-cells">' + L.map(cardHtml).join("") + "</div></div>";
    });
    if (!shown) h += '<div class="tl-empty">沒有符合條件的角色。</div>';
    h += "</div>";
    var om = bd.omittedTiers || [];
    om.forEach(function (o) { h += '<p class="tl-omitted">※ ' + esc(o.rank) + "ランク：" + esc(o.note) + "</p>"; });
    return { html: h, shown: shown, all: all };
  }

  function contentHtml() {
    if (state.error) {
      return '<div class="tl-note" role="status">評價榜資料讀取失敗（' + esc(state.error) +
        '）。 <button type="button" class="tl-chip" data-tl-retry>重新載入</button></div>';
    }
    if (!state.data) {
      load();
      return '<p class="tl-empty" role="status">評價榜載入中…</p>';
    }
    var bd = boardData();
    if (!bd) return '<div class="tl-note" role="status">這個榜單目前沒有資料。</div>';
    var rows = rowsHtml(bd);
    return '<div data-tl-summary>' + summaryHtml(bd) + '</div>' + filtersHtml(rows) +
      '<div data-tl-results>' + rows.html + '</div>' +
      '<p class="tl-foot">點頭像或角色名稱查看詳情。「已持有／未持有」會同步更新持有清單。「來源」開啟原始攻略。</p>';
  }

  function page() {
    return '<section id="tl-root"><div class="tl-hero"><div><h2>評價榜</h2><p>日＝日榜分數　站＝站內評分　估＝站內推估</p></div>' +
      '<div class="tl-seg" role="group" aria-label="選擇榜單">' +
      '<button type="button" data-tl-board="quest" aria-pressed="' + (state.board === "quest") + '">關卡／高難</button>' +
      '<button type="button" data-tl-board="arena" aria-pressed="' + (state.board === "arena") + '">競技場</button>' +
      '</div></div><div data-tl-content>' + contentHtml() + "</div></section>";
  }

  function countLabel(rows) {
    return "顯示 " + rows.shown + " / " + rows.all + " 隻";
  }

  function renderContent(root) {
    root.querySelector("[data-tl-content]").innerHTML = contentHtml();
  }

  function renderRows(root) {
    var rows = rowsHtml(boardData());
    root.querySelector("[data-tl-results]").innerHTML = rows.html;
    root.querySelector("[data-tl-count]").textContent = countLabel(rows);
  }

  function selectButton(root, selector, selected) {
    root.querySelectorAll(selector + '[aria-pressed="true"]').forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    selected.setAttribute("aria-pressed", "true");
  }

  function refreshOwnership() {
    var root = document.getElementById("tl-root");
    var bd = boardData();
    var summary = root?.querySelector("[data-tl-summary]");
    if (!bd || !summary) return;
    var html = summaryHtml(bd);
    if (summary.innerHTML !== html) summary.innerHTML = html;
    if (state.own !== "all") {
      var visible = bd.tiers.flatMap(filteredEntries).map(groupOf).map(function (group) { return String(group?.b || ""); });
      var cards = [...root.querySelectorAll("[data-tl-id]")];
      if (visible.length !== cards.length || visible.some(function (id, index) { return id !== cards[index].dataset.tlId; })) {
        renderRows(root);
        return;
      }
    }
    bd.tiers.forEach(function (tier) {
      var rank = root.querySelector('[data-tl-rank="' + CSS.escape(tier.rank) + '"]');
      if (rank) rank.textContent = tier.entries.filter(isOwned).length + "/" + tier.entries.length + " 持有";
    });
    root.querySelectorAll("[data-tl-toggle]").forEach(function (b) {
      var owned = !!CB[b.dataset.tlToggle]?.o;
      if (b.getAttribute("aria-pressed") === String(owned)) return;
      b.setAttribute("aria-pressed", owned);
      b.classList.toggle("on", owned);
      b.closest(".tl-card").classList.toggle("owned", owned);
      b.textContent = ownLabel(owned);
    });
  }

  /* ---------------- 互動 ---------------- */
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest?.("#tl-root button");
    if (!b) return;
    var root = b.closest("#tl-root"), data = b.dataset;
    if ("tlRetry" in data) {
      load();
      renderContent(root);
    } else if (data.tlBoard && state.board !== data.tlBoard) {
      state.board = data.tlBoard;
      selectButton(root, "[data-tl-board]", b);
      renderContent(root);
    } else if (data.tlEl !== undefined && state.el !== Number(data.tlEl)) {
      state.el = Number(data.tlEl);
      selectButton(root, "[data-tl-el]", b);
      renderRows(root);
    } else if (data.tlOwn && state.own !== data.tlOwn) {
      state.own = data.tlOwn;
      selectButton(root, "[data-tl-own]", b);
      renderRows(root);
    } else if (data.tlOpen) {
      show(0, "#" + data.tlOpen);
    } else if (data.tlToggle && CB[data.tlToggle]) {
      oSet("c", data.tlToggle, CB[data.tlToggle].o ? 0 : 1);
      refreshOwnership();
      if (!b.isConnected) root.querySelector('[data-tl-own="' + state.own + '"]').focus({ preventScroll: true });
    }
  });

  function search(ev) {
    if (ev.isComposing || !ev.target.matches?.("[data-tl-q]") || state.q === ev.target.value) return;
    state.q = ev.target.value;
    renderRows(ev.target.closest("#tl-root"));
  }
  document.addEventListener("input", search);
  document.addEventListener("compositionend", search);
  window.elestTierList = { page: page, refreshOwnership: refreshOwnership };
})();
