/* news-feed.v1.js — 「資料庫」分頁：最新官方消息與外部攻略情報（每 12 小時自動更新）
 * 讀取 ./assets/official-news.json（由 scripts/sync_official_wiki.mjs 產生），只顯示檔案內實際存在的項目。
 * 每則情報以縮圖卡片呈現（左：封面縮圖，右：日期＋來源＋標題）；縮圖只用 JSON 內實際保存的 https 圖片網址，
 * 沒有縮圖或圖片載入失敗時顯示來源色塊，不會出現破圖圖示。
 * 不修改資料庫分頁原有內容；只在頁面最後附加一個情報面板。零外部依賴。 */
(function () {
  "use strict";
  if (window.__elestNewsFeedLoaded) return;
  window.__elestNewsFeedLoaded = true;

  var PANEL_ID = "news-feed-panel";
  var HEADING = "資料庫（供協作與查核使用）";
  var state = { data: null, error: null, loading: false, loaded: false, tab: "officialNews" };

  var SOURCES = [
    { key: "officialNews", label: "官方 NEWS", sub: "elementalstory.com", home: "https://elementalstory.com/", ph: "NEWS" },
    { key: "noteElestAltema", label: "note.com", sub: "elest_altema 攻略筆記", home: "https://note.com/elest_altema", ph: "note" },
    { key: "altema", label: "Altema", sub: "エレスト最新評價／更新", home: "https://altema.jp/elesto/", ph: "Altema" },
    { key: "officialX", label: "官方 X", sub: "@elementalstory", home: "https://x.com/elementalstory", ph: "X" }
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) {
    u = String(u || "");
    return /^https?:\/\//i.test(u) ? u : "";
  }
  function safeImage(u) {
    u = String(u || "").trim();
    return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : "";
  }
  function fmtDate(d) {
    if (!d) return "";
    var m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
    if (!m) return String(d);
    return m[1] + "/" + m[2] + "/" + m[3] + (m[4] ? " " + m[4] + ":" + m[5] : "");
  }
  function fmtSync(d) {
    if (!d) return "尚無紀錄";
    var t = new Date(d);
    if (isNaN(t)) return fmtDate(d);
    var s = new Date(t.getTime() + 8 * 3600 * 1000).toISOString();
    return s.slice(0, 10).replace(/-/g, "/") + " " + s.slice(11, 16);
  }

  function itemsFor(key) {
    var d = state.data;
    if (!d) return [];
    var src = d.sources && d.sources[key];
    if (key === "officialNews") {
      if (src && Array.isArray(src.items) && src.items.length) return src.items;
      return (Array.isArray(d.items) ? d.items : []).filter(function (i) { return i.source === "official-news"; });
    }
    if (key === "officialX") {
      if (src && Array.isArray(src.items) && src.items.length) return src.items;
      return (Array.isArray(d.items) ? d.items : []).filter(function (i) { return i.source === "official-x"; });
    }
    return src && Array.isArray(src.items) ? src.items : [];
  }

  function injectStyle() {
    if (document.getElementById("news-feed-style")) return;
    var P = "#" + PANEL_ID;
    var st = document.createElement("style");
    st.id = "news-feed-style";
    st.textContent =
      P + " .nf-head{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:space-between}" +
      P + " h3{margin:0}" +
      P + " .nf-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 6px}" +
      P + " .nf-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;margin:8px 0 0}" +
      "@media (min-width:900px){" + P + " .nf-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}" +
      P + " .nf-card{display:flex;align-items:stretch;gap:12px;position:relative;padding:10px;border:1px solid var(--line,#e6dbc7);border-radius:var(--radius);background:var(--card,#fffcf5);color:inherit;text-decoration:none;box-shadow:var(--shadow);transition:box-shadow .15s,transform .15s,border-color .15s;min-width:0}" +
      P + " a.nf-card:hover{box-shadow:var(--shadow);border-color:#d8c6a6;transform:translateY(-1px);text-decoration:none}" +
      P + " a.nf-card:focus-visible{outline:2px solid var(--acc,#8a5a2b);outline-offset:2px}" +
      P + " .nf-thumb{position:relative;flex:0 0 128px;width:128px;height:72px;border-radius:var(--radius);overflow:hidden;background:#efe6d6;align-self:flex-start}" +
      P + " .nf-thumb img{position:absolute;inset:0;width:128px;height:72px;object-fit:cover;display:block;border:0}" +
      P + " .nf-ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:var(--size-14);letter-spacing:.04em;color:#fff}" +
      P + " .nf-src-officialNews .nf-ph{background:linear-gradient(135deg,#c98a3a,#8a5a2b)}" +
      P + " .nf-src-noteElestAltema .nf-ph{background:linear-gradient(135deg,#41c9b4,#1f8f80)}" +
      P + " .nf-src-altema .nf-ph{background:linear-gradient(135deg,#f08a4b,#c9532b)}" +
      P + " .nf-src-officialX .nf-ph{background:linear-gradient(135deg,#3a3a3a,#111)}" +
      P + " .nf-body{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px;padding-right:14px}" +
      P + " .nf-meta{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center}" +
      P + " .nf-pill{display:inline-block;padding:1px 8px;border-radius:var(--radius);background:#f3ead8;color:var(--mut,#726553);font-size:var(--size-12);line-height:1.6;white-space:nowrap;font-variant-numeric:tabular-nums}" +
      P + " .nf-badge{display:inline-block;padding:1px 8px;border-radius:var(--radius);font-size:var(--size-12);line-height:1.6;font-weight:700;color:#fff;white-space:nowrap}" +
      P + " .nf-src-officialNews .nf-badge{background:#8a5a2b}" +
      P + " .nf-src-noteElestAltema .nf-badge{background:#1f8f80}" +
      P + " .nf-src-altema .nf-badge{background:#c9532b}" +
      P + " .nf-src-officialX .nf-badge{background:#222}" +
      P + " .nf-cat{display:inline-block;padding:0 7px;border-radius:var(--radius);border:1px solid var(--line,#e6dbc7);color:var(--mut,#726553);font-size:var(--size-12);line-height:1.6;white-space:nowrap}" +
      P + " .nf-title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:800;font-size:var(--size-14);line-height:1.4;color:#2f261b;word-break:break-word}" +
      P + " a.nf-card:hover .nf-title{color:var(--acc,#8a5a2b)}" +
      P + " .nf-sum{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;color:var(--mut,#726553);font-size:var(--size-12);line-height:1.5}" +
      P + " .nf-ext{position:absolute;right:9px;top:8px;color:var(--mut,#726553);font-size:var(--size-13);line-height:1;opacity:.7}" +
      P + " .nf-empty{color:var(--mut,#726553);margin:8px 0}" +
      "@media (max-width:560px){" +
        P + " .nf-card{gap:10px;padding:8px}" +
        P + " .nf-thumb{flex-basis:96px;width:96px;height:54px}" +
        P + " .nf-thumb img{width:96px;height:54px}" +
        P + " .nf-title{font-size:var(--size-13)}" +
        P + " .nf-ph{font-size:var(--size-13)}" +
      "}";
    document.head.appendChild(st);
  }

  function renderItem(it, src) {
    var url = safeUrl(it.url);
    var img = safeImage(it.image);
    var title = esc(it.title || it.text || url || "（無標題）");
    var thumb = '<span class="nf-thumb"><span class="nf-ph" aria-hidden="true">' + esc(src.ph) + "</span>" +
      (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.onerror=null;this.style.display=&quot;none&quot;">' : "") +
      "</span>";
    var meta = '<span class="nf-meta"><span class="nf-pill">' + esc(fmtDate(it.date) || "日期未提供") + "</span>" +
      '<span class="nf-badge">' + esc(src.label) + "</span>" +
      (it.category ? '<span class="nf-cat">' + esc(it.category) + "</span>" : "") + "</span>";
    var sumText = it.summary || (src.key === "officialX" ? "" : "");
    var body = '<span class="nf-body">' + meta + '<span class="nf-title">' + title + "</span>" +
      (sumText ? '<span class="nf-sum">' + esc(sumText) + "</span>" : "") + "</span>";
    var cls = "nf-card nf-src-" + src.key;
    if (url) {
      return '<a class="' + cls + '" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + thumb + body +
        '<span class="nf-ext" aria-hidden="true" title="在新分頁開啟原文">↗</span></a>';
    }
    return '<div class="' + cls + '">' + thumb + body + "</div>";
  }

  function renderBody(src) {
    var meta = (state.data && state.data.sources && state.data.sources[src.key]) || {};
    var items = itemsFor(src.key);
    var html = "";
    if (items.length) {
      html += '<div class="nf-grid" data-nf-list="' + src.key + '">' + items.map(function (it) { return renderItem(it, src); }).join("") + "</div>";
      if (meta.ok === false && meta.note) html += '<p class="sub">' + esc(meta.note) + "</p>";
    } else if (src.key === "officialX") {
      html += '<p class="nf-empty">目前沒有可自動取得的官方 X 貼文' + (meta.note ? "（" + esc(meta.note) + "）" : "") + "。</p>";
    } else {
      html += '<p class="nf-empty">目前沒有可顯示的項目。' + (meta.note ? esc(meta.note) : "") + "</p>";
    }
    html += '<p class="sub" style="margin-top:8px">來源：<a href="' + esc(src.home) + '" target="_blank" rel="noopener">' +
      esc(src.key === "officialX" ? "前往官方 X（@elementalstory）" : src.home) + "</a>" +
      (items.length ? "　共 " + items.length + " 則" : "") + "</p>";
    if (src.key === "officialX" && !items.length) {
      html = html.replace('<p class="sub" style="margin-top:8px">來源：<a ', '<p style="margin-top:8px"><a class="ch" style="text-decoration:none" ');
    }
    return html;
  }

  function renderPanel(panel) {
    var head = '<div class="nf-head"><h3>最新官方消息與外部攻略情報（每 12 小時自動更新）</h3>' +
      '<span class="g o" data-nf-sync>最後自動同步時間（台北時間）：' + esc(state.data ? fmtSync(state.data.updatedAt) : "—") + "</span></div>";
    if (state.loading && !state.loaded) {
      panel.innerHTML = head + '<p class="sub">正在讀取最新情報…</p>';
      return;
    }
    if (state.error && !state.data) {
      panel.innerHTML = head + '<p class="nf-empty">讀取 official-news.json 失敗：' + esc(state.error) + "</p>";
      return;
    }
    var tabs = '<div class="nf-tabs" role="tablist">' + SOURCES.map(function (s) {
      var n = itemsFor(s.key).length;
      return '<button type="button" class="ch' + (state.tab === s.key ? " on" : "") + '" data-nf-tab="' + s.key + '" role="tab" aria-selected="' + (state.tab === s.key) + '">' +
        esc(s.label) + "（" + esc(s.sub) + "）" + (n ? " " + n : "") + "</button>";
    }).join("") + "</div>";
    var cur = SOURCES.filter(function (s) { return s.key === state.tab; })[0] || SOURCES[0];
    panel.innerHTML = head + '<p class="sub">由 GitHub Actions 每 12 小時自動抓取官方 NEWS、note.com/elest_altema 與 Altema 的最新情報；點卡片會在新分頁開啟原文。</p>' +
      tabs + '<div data-nf-body="' + cur.key + '">' + renderBody(cur) + "</div>";
  }

  function isDbTab(main) {
    var h2 = main.querySelector("h2");
    return !!h2 && h2.textContent.indexOf(HEADING) === 0;
  }

  function ensure() {
    var main = document.getElementById("m");
    if (!main) return;
    var panel = document.getElementById(PANEL_ID);
    if (!isDbTab(main)) {
      if (panel) panel.remove();
      return;
    }
    if (panel && panel.parentNode === main) return;
    if (panel) panel.remove();
    injectStyle();
    panel = document.createElement("div");
    panel.id = PANEL_ID;
    panel.className = "box";
    main.appendChild(panel);
    renderPanel(panel);
    if (!state.loaded && !state.loading) load();
  }

  function refresh() {
    var panel = document.getElementById(PANEL_ID);
    if (panel) renderPanel(panel);
  }

  function load() {
    state.loading = true;
    fetch("./assets/official-news.json", { cache: "no-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (j) { state.data = j; state.error = null; })
      .catch(function (e) { state.error = String((e && e.message) || e); })
      .then(function () { state.loading = false; state.loaded = true; refresh(); });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-nf-tab]");
    if (!b) return;
    state.tab = b.getAttribute("data-nf-tab");
    refresh();
  });

  function start() {
    var main = document.getElementById("m");
    if (!main) return;
    new MutationObserver(function () { ensure(); }).observe(main, { childList: true });
    ensure();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
