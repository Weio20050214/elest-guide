/* pro-theme.v1.js — 漸進增強：分頁圖示、攻略總覽快覽條、回到頂部、屬性標記。
   純原生 JS、零相依。只新增元素與屬性，不改 data-tab、不移除既有節點、不覆寫事件處理。 */
(function () {
  "use strict";
  if (window.__elestProThemeLoaded) return;
  window.__elestProThemeLoaded = true;

  var S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  function svg(inner) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" ' + S + '>' + inner + '</svg>'; }
  var ICONS = {
    "角色": svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>'),
    "輔助": svg('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'),
    "武器": svg('<path d="M14.5 3H21v6.5L9.5 21 3 14.5z"/><path d="M6 15l3 3"/>'),
    "我的配裝": svg('<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="13" width="7" height="7" rx="1.5"/><rect x="14" y="13" width="7" height="7" rx="1.5"/>'),
    "持有清單": svg('<path d="M9 6h12M9 12h12M9 18h12"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17"/>'),
    "素材": svg('<path d="M12 2l9 5-9 5-9-5z"/><path d="M3 12l9 5 9-5M3 17l9 5 9-5"/>'),
    "自動配隊": svg('<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20c0-3.3 2.5-6 5.5-6s5.5 2.7 5.5 6"/><path d="M15 14.5c3 .2 6 2.4 6.5 5.5"/>'),
    "特殊隊伍": svg('<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/>'),
    "關卡攻略": svg('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>'),
    "抽卡推薦": svg('<rect x="4" y="3" width="12" height="17" rx="2"/><path d="M9 7h12v14H9"/>'),
    "能力卡": svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h6M7 14h10"/>'),
    "配隊教學": svg('<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h14"/>'),
    "評分邏輯與傷害公式": svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2"/>'),
    "資料庫": svg('<ellipse cx="12" cy="5.5" rx="8" ry="2.8"/><path d="M4 5.5v13c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8v-13"/><path d="M4 12c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8"/>'),
    "評價榜": svg('<path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>')
  };
  var DEFAULT_ICON = svg('<circle cx="12" cy="12" r="8"/>');

  function iconFor(label) {
    label = (label || "").trim();
    if (ICONS[label]) return ICONS[label];
    for (var k in ICONS) { if (label.indexOf(k) === 0) return ICONS[k]; }
    if (/評價|ランキング|榜/.test(label)) return ICONS["評價榜"];
    return DEFAULT_ICON;
  }

  function decorateTabs() {
    var nav = document.getElementById("nav");
    if (!nav) return;
    var btns = nav.querySelectorAll("button[data-tab]");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.querySelector(":scope > .pt-ico")) continue;
      var span = document.createElement("span");
      span.className = "pt-ico";
      span.setAttribute("aria-hidden", "true");
      span.innerHTML = iconFor(b.textContent);
      b.insertBefore(span, b.firstChild);
    }
  }

  var EL = { "火": "1", "水": "2", "木": "3", "光": "4", "闇": "5", "無": "9" };
  function decorateElements(root) {
    root = root || document;
    var chips = root.querySelectorAll("button.ch:not([data-pt-el])");
    for (var i = 0; i < chips.length; i++) {
      var t = (chips[i].textContent || "").trim();
      if (EL[t]) chips[i].setAttribute("data-pt-el", EL[t]);
    }
    var dcs = root.querySelectorAll(".sf-dmg .dc:not([data-pt-el])");
    for (var j = 0; j < dcs.length; j++) {
      var el = dcs[j].querySelector(".el");
      var tx = el ? (el.textContent || "").trim().charAt(0) : "";
      if (EL[tx]) dcs[j].setAttribute("data-pt-el", EL[tx]);
    }
  }

  /* ---------- 總覽快覽條 ---------- */
  var dash = null;
  function tabButton(names) {
    var nav = document.getElementById("nav");
    if (!nav) return null;
    var btns = nav.querySelectorAll("button[data-tab]");
    for (var n = 0; n < names.length; n++) {
      for (var i = 0; i < btns.length; i++) {
        var label = "";
        for (var c = 0; c < btns[i].childNodes.length; c++) {
          var nd = btns[i].childNodes[c];
          if (nd.nodeType === 3) label += nd.nodeValue;
        }
        label = label.trim();
        if (label === names[n] || label.indexOf(names[n]) === 0) return btns[i];
      }
    }
    return null;
  }

  function buildDash() {
    if (document.getElementById("pt-dash")) { dash = document.getElementById("pt-dash"); return; }
    var header = document.querySelector("header");
    if (!header || !header.parentNode) return;
    dash = document.createElement("section");
    dash.id = "pt-dash";
    dash.className = "pt-dash";
    dash.setAttribute("aria-label", "攻略總覽快覽");
    dash.innerHTML =
      '<div class="pt-dash-in">' +
        '<span class="pt-dash-title">📊 攻略總覽</span>' +
        '<div class="pt-stats">' +
          '<span class="pt-stat" data-pt-stat="c">角色 <b>—</b></span>' +
          '<span class="pt-stat" data-pt-stat="s">輔助 <b>—</b></span>' +
          '<span class="pt-stat" data-pt-stat="w">武器 <b>—</b></span>' +
          '<span class="pt-stat pt-sync" data-pt-sync><i class="pt-dot" aria-hidden="true"></i><span data-pt-sync-tx>同步狀態讀取中</span></span>' +
        '</div>' +
        '<div class="pt-jumps">' +
          '<button type="button" class="pt-jump" data-pt-jump="tier" hidden>🏆 評價榜</button>' +
          '<button type="button" class="pt-jump pt-primary" data-pt-jump="auto">⚡ 速刷配隊</button>' +
          '<button type="button" class="pt-jump" data-pt-jump="scan">📷 截圖辨識</button>' +
          '<button type="button" class="pt-jump" data-pt-jump="db">🗄️ 資料庫</button>' +
        '</div>' +
        '<button type="button" class="pt-toggle" data-pt-toggle aria-expanded="true" title="收合／展開總覽">收合 ▴</button>' +
      '</div>';
    header.parentNode.insertBefore(dash, header.nextSibling);

    var collapsed = false;
    try { collapsed = localStorage.getItem("elest_pro_dash") === "1"; } catch (e) {}
    setCollapsed(collapsed);

    dash.addEventListener("click", function (e) {
      var t = e.target.closest("button");
      if (!t || !dash.contains(t)) return;
      if (t.hasAttribute("data-pt-toggle")) {
        setCollapsed(!dash.classList.contains("pt-collapsed"));
        return;
      }
      var j = t.getAttribute("data-pt-jump");
      if (!j) return;
      if (j === "scan") {
        var sb = document.querySelector('[data-open-scanner]');
        if (sb) sb.click();
        return;
      }
      var names = j === "tier" ? ["評價榜", "クエスト評價", "評價"] : j === "auto" ? ["自動配隊", "速刷"] : ["資料庫"];
      var tb = tabButton(names);
      if (tb) { tb.click(); window.scrollTo({ top: 0, behavior: "smooth" }); }
    });
  }

  function setCollapsed(v) {
    if (!dash) return;
    dash.classList.toggle("pt-collapsed", !!v);
    var tg = dash.querySelector("[data-pt-toggle]");
    if (tg) { tg.setAttribute("aria-expanded", v ? "false" : "true"); tg.textContent = v ? "展開 ▾" : "收合 ▴"; }
    try { localStorage.setItem("elest_pro_dash", v ? "1" : "0"); } catch (e) {}
  }

  function refreshDash() {
    if (!dash) return;
    var hc = document.getElementById("hcnt");
    var txt = hc ? hc.textContent || "" : "";
    var m = txt.match(/(\d+)\s*角[\s\S]*?(\d+)\s*輔[\s\S]*?(\d+)\s*武/);
    if (m) {
      var map = { c: m[1], s: m[2], w: m[3] };
      for (var k in map) {
        var b = dash.querySelector('[data-pt-stat="' + k + '"] b');
        if (b && b.textContent !== map[k]) b.textContent = map[k];
      }
    }
    var st = document.getElementById("fb-st");
    var sync = dash.querySelector("[data-pt-sync]");
    if (sync) {
      var label = st ? (st.textContent || "").trim() : "";
      var tx = sync.querySelector("[data-pt-sync-tx]");
      if (tx && label && tx.textContent !== label) tx.textContent = label;
      var cls = "pt-stat pt-sync";
      if (st) ["ok", "sync", "warn", "err"].forEach(function (c) { if (st.classList.contains(c)) cls += " " + c; });
      if (sync.className !== cls) sync.className = cls;
    }
    var tier = dash.querySelector('[data-pt-jump="tier"]');
    if (tier) {
      var has = !!tabButton(["評價榜", "クエスト評價", "評價"]);
      if (has && tier.hidden) tier.hidden = false;
      else if (!has && !tier.hidden) tier.hidden = true;
    }
  }

  /* ---------- 回到頂部 ---------- */
  var topBtn = null;
  function buildTop() {
    if (document.querySelector(".pt-top")) return;
    topBtn = document.createElement("button");
    topBtn.type = "button";
    topBtn.className = "pt-top";
    topBtn.setAttribute("aria-label", "回到頂部");
    topBtn.title = "回到頂部";
    topBtn.innerHTML = svg('<path d="M12 19V5"/><path d="M5 12l7-7 7 7"/>') + '<span class="pt-top-tx">回到頂部</span>';
    topBtn.addEventListener("click", function () {
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
    document.body.appendChild(topBtn);
    onScroll();
  }
  function onScroll() {
    if (!topBtn) return;
    topBtn.classList.toggle("pt-show", window.scrollY > 600);
  }

  /* ---------- 分頁列捲動位置 → 兩端漸層提示 ---------- */
  function navFade() {
    var n = document.getElementById("nav");
    if (!n) return;
    var max = n.scrollWidth - n.clientWidth;
    n.classList.toggle("pt-start", n.scrollLeft <= 2);
    n.classList.toggle("pt-end", max <= 2 || n.scrollLeft >= max - 2);
  }

  /* ---------- 頁首高度（供桌機黏性篩選列定位） ---------- */
  function syncHeadH() {
    var h = document.querySelector("header");
    if (h) document.documentElement.style.setProperty("--pt-head-h", Math.round(h.getBoundingClientRect().height) + "px");
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      try { decorateTabs(); decorateElements(document); refreshDash(); syncHeadH(); navFade(); } catch (e) { /* 不影響主程式 */ }
    });
  }

  function init() {
    buildDash();
    buildTop();
    schedule();
    var nav = document.getElementById("nav");
    if (nav) new MutationObserver(schedule).observe(nav, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    var main = document.getElementById("m");
    if (main) new MutationObserver(schedule).observe(main, { childList: true, subtree: true });
    var hc = document.getElementById("hcnt");
    if (hc) new MutationObserver(schedule).observe(hc, { childList: true, subtree: true, characterData: true });
    var st = document.getElementById("fb-st");
    if (st) new MutationObserver(schedule).observe(st, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
    var hd = document.querySelector("header");
    if (hd && window.ResizeObserver) new ResizeObserver(syncHeadH).observe(hd);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", syncHeadH);
    if (nav) nav.addEventListener("scroll", navFade, { passive: true });
    window.addEventListener("resize", navFade);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
