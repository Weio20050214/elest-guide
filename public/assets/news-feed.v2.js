/* news-feed.v2.js — 「資料庫」分頁：最新官方消息與外部攻略情報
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

  function rawItems(key) {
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

  const keys=SOURCES.map(src=>src.key)
  const requested=new URLSearchParams(location.search).get('source')
  if(keys.includes(requested))state.tab=requested
  const cached={}
  function saveGood(){
    for(const key of keys){
      try{
        const name='elest-news-v2-'+key, src=state.data?.sources?.[key]
        const rows=rawItems(key)
        if(rows.length&&src?.ok!==false&&!src?.preserved){
          const next={at:state.data.updatedAt,rows:rows.slice(0,30)}
          cached[key]=next; localStorage.setItem(name,JSON.stringify(next))
        }else if(!cached[key]){
          const old=JSON.parse(localStorage.getItem(name)||'null')
          if(old&&Array.isArray(old.rows))cached[key]=old
        }
      }catch{}
    }
  }
  function archive(){
    const names={
      '2136477065474097412':'超大感謝くじ每日任務',
      '2135662697534353451':'青春ブタ野郎合作公告',
      '2132491300155138077':'前夜祭活動公告',
      '2133849774654885902':'聖なる夜のチャレンジミッション',
      '2135676570807443775':'プロキオン的等級限制試練',
      '2135665628120006778':'攻擊大獎賽第 36 回後半',
      '2135662445943505134':'合作商品公告',
      '2133851009650770045':'シラノ、月光のジョウギ、エノク登場',
      '2136025588054048769':'聖夜のロリーナ等角色究極融合解禁',
      '2135752288300069063':'12 月 24 日登入獎勵'
    }
    try{for(const [,title,,url] of [...EVX,...EVS]){
      const id=String(url).match(/^https:\/\/x\.com\/elementalstory\/status\/(\d+)$/)?.[1]
      if(id&&!names[id])names[id]=title
    }}catch{}
    return Object.keys(names).sort().reverse().map(id=>({
      title:names[id],date:new Date(Number(BigInt(id)>>22n)+1288834974657+28800000).toISOString().slice(0,16),
      url:'https://x.com/elementalstory/status/'+id
    }))
  }
  let shown=24;
  function viewFor(key){
    const src=state.data?.sources?.[key]||{}, rows=rawItems(key)
    if(key==='officialX'&&rows.length&&src.ok&&src.partial){
      const newest=src.newestAt||rows[0].date
      const stale=Date.now()-Date.parse(newest)>36*3600000
      const pending=src.pending?.length||0
      return {rows,key,partial:true,note:'@elementalstory · 最新收錄（台北） '+fmtSync(newest)+'。'+(stale?'已逾 36 小時，請查看官方帳號。':'')+(src.interrupted?'本輪未完成，會再補查。':'')+(pending?'還有 '+pending+' 則待 X 確認。':'')+'公開搜尋可能延遲或漏收。'}
    }
    if(rows.length&&src.ok!==false&&!src.preserved)return {rows,key}
    if(key==='altema'&&rawItems('noteElestAltema').length&&!state.data.sources.noteElestAltema?.preserved){
      const note=state.data.sources.noteElestAltema
      return {key:'noteElestAltema',rows:rawItems('noteElestAltema'),note:'Altema 主站暫時無法取得更新。以下由 Altema 攻略團隊在 note 發布，最新一篇（台北） '+fmtSync(rawItems('noteElestAltema')[0].date)+'。'+(note.preserved||note.ok===false?'目前使用已保存的文章。':'')}
    }
    if(rows.length||cached[key]?.rows.length)return {key,rows:rows.length?rows:cached[key].rows,note:'本輪讀取失敗，顯示上次成功資料。'+(!rows.length&&cached[key].at?'保存時間（台北） '+fmtSync(cached[key].at):'')}
    if(key==='altema'&&rawItems('noteElestAltema').length)return {key:'noteElestAltema',rows:rawItems('noteElestAltema'),note:'顯示先前保存的 Altema 團隊 note 文章。'}
    if(key==='altema'&&cached.noteElestAltema?.rows.length)return {key:'noteElestAltema',rows:cached.noteElestAltema.rows,note:'主站與 note 本輪均無法讀取。以下為已保存的 note 文章。'}
    if(key==='officialX')return {key,rows:archive(),archive:true,note:'本輪未同步到 X 時間軸。以下是站內攻略已引用的官方貼文，標題由本站整理，日期依貼文編號換算。'}
    return {key,rows:[],note:'尚無可用資料，請稍後重新整理。'}
  }
  function renderBody(src){
    const v=viewFor(src.key), display=src.key==='altema'&&v.key==='noteElestAltema'?{...SOURCES.find(s=>s.key===v.key),label:'Altema 攻略團隊 · note'}:SOURCES.find(s=>s.key===v.key)
    let html=''
    if(src.key==='officialX'){
      html+='<div class="nf-actions"><button class="ch" data-load-x>載入 X 官方時間軸</button><a href="https://x.com/elementalstory" target="_blank" rel="noopener noreferrer">開啟 @elementalstory ↗</a></div><div data-xtarget></div>'
    }
    if(v.note)html+='<p class="nf-status">'+esc(v.note)+'</p>'
    if(src.key==='officialX'){
      const ids=(state.data?.sources?.officialX?.unavailable||[]).filter(id=>/^\d{18,20}$/.test(id))
      if(ids.length)html+='<details class="nf-status"><summary>待核對的官方帳號連結（'+ids.length+'）</summary><p>搜尋有紀錄，X 尚未回傳可驗證的原文。部分連結可能已失效。</p>'+ids.map(id=>'<p><a href="https://x.com/elementalstory/status/'+id+'" target="_blank" rel="noopener noreferrer">'+fmtSync(new Date(Number(BigInt(id)>>22n)+1288834974657))+' · 查看 X ↗</a></p>').join('')+'</details>'
    }
    if(v.rows.length)html+='<div class="nf-grid" data-nf-list="'+src.key+'">'+(src.key==='officialX'?v.rows.slice(0,shown):v.rows).map(it=>renderItem(it,v.archive?{...display,label:'站內引用 · 官方 X'}:display)).join('')+'</div>'
    if(src.key==='officialX'&&v.rows.length>shown)html+='<button class="ch" type="button" data-more-posts>顯示更多貼文（剩 '+(v.rows.length-shown)+' 則）</button>'
    if(src.key==='altema'&&v.key!==src.key)html+='<p><a href="https://altema.jp/elesto/" target="_blank" rel="noopener noreferrer">Altema 主站 ↗</a>　<a href="https://note.com/elest_altema" target="_blank" rel="noopener noreferrer">攻略團隊 note ↗</a></p>'
    else if(src.key!=='officialX')html+='<p><a href="'+esc(src.home)+'" target="_blank" rel="noopener noreferrer">前往來源 ↗</a></p>'
    return html
  }
  document.addEventListener('click',e=>{
    const btn=e.target.closest('#news-feed-panel [data-load-x]')
    if(!btn)return
    const dest=document.querySelector('#news-feed-panel [data-xtarget]')
    if(!dest)return
    if(dest.firstChild){dest.replaceChildren();btn.textContent='載入 X 官方時間軸';return}
    btn.textContent='收起時間軸'
    const frame=document.createElement('iframe')
    frame.title='@elementalstory 官方時間軸'
    frame.sandbox='allow-scripts allow-popups allow-popups-to-escape-sandbox'
    frame.referrerPolicy='no-referrer'
    frame.style='width:100%;height:420px;border:0;border-radius:var(--radius);background:#fff'
    frame.srcdoc='<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><style>body{font:var(--size-14)/1.7 system-ui;color:#514039}a{color:#864219}</style><a class="twitter-timeline" data-dnt="true" data-height="400" href="https://twitter.com/elementalstory" target="_blank" rel="noopener noreferrer">若時間軸沒有顯示，點此到 X 查看原文 ↗</a><script async src="https://platform.twitter.com/widgets.js"><\/script></html>'
    dest.append(frame)
  })
  function renderPanel(panel) {
    var head = '<div class="nf-head"><h3>最新官方消息與外部攻略情報</h3>' +
      '<span class="g o" data-nf-sync>資料檔更新時間（台北）：' + esc(state.data ? fmtSync(state.tab==="officialX"?state.data.sources?.officialX?.checkedAt||state.data.updatedAt:state.data.updatedAt) : "—") + "</span></div>";
    if (state.loading && !state.loaded) {
      panel.innerHTML = head + '<p class="sub">正在讀取最新情報…</p>';
      return;
    }
    if (state.error && !state.data) {
      head += '<p>本次無法讀取資料檔，將顯示可用的保存資料。</p>';
    }
    var tabs = '<div class="nf-tabs" role="tablist">' + SOURCES.map(function (s) {
      var result=viewFor(s.key),n=result.rows.length;
      var kind=result.archive?'站內引用':result.partial?'已核對原文':result.key!==s.key?'攻略團隊 note':result.note?'已保存':s.sub;
      return '<button type="button" class="ch' + (state.tab === s.key ? " on" : "") + '" data-nf-tab="' + s.key + '" role="tab" aria-selected="' + (state.tab === s.key) + '">' +
        esc(s.label) + "（" + esc(kind) + "）" + (n ? " " + n : "") + "</button>";
    }).join("") + "</div>";
    var cur = SOURCES.filter(function (s) { return s.key === state.tab; })[0] || SOURCES[0];
    panel.innerHTML = head + '<p class="sub">官方 X 每小時檢查，每 12 小時回補近 30 天並更新其他來源。</p>' +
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
    if(new URLSearchParams(location.search).get('page')==='news')main.querySelector('h2').after(panel);else main.appendChild(panel);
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
      .then(function () { state.loading = false; state.loaded = true; saveGood(); refresh(); });
  }

  document.addEventListener("click", function (e) {
    const more=e.target.closest?.('[data-more-posts]')
    if(more){
      const grid=more.previousElementSibling, rows=viewFor("officialX").rows
      const src=SOURCES.find(s=>s.key==="officialX")
      grid.insertAdjacentHTML("beforeend",rows.slice(shown,shown+24).map(it=>renderItem(it,src)).join(""))
      shown+=24
      if(rows.length<=shown)more.remove()
      else more.textContent="顯示更多貼文（剩 "+(rows.length-shown)+" 則）"
      return
    }
    var b = e.target.closest && e.target.closest("[data-nf-tab]");
    if (!b) return;
    state.tab = b.getAttribute("data-nf-tab");
    refresh();
  });

  function start() {
    if(new URLSearchParams(location.search).get('page')==='news'){
      const locate=()=>{const p=document.getElementById(PANEL_ID);if(p)p.scrollIntoView({block:'start',behavior:'instant'})}
      window.addEventListener('load',()=>requestAnimationFrame(locate),{once:true})
    }
    var main = document.getElementById("m");
    if (!main) return;
    new MutationObserver(function () { ensure(); }).observe(main, { childList: true });
    ensure();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

