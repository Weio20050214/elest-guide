/* grade-guide.v1.js — 「資料庫」分頁：モンスターグレード與階級被動（解放の刻印）參考表
 * 自帶樣式、零外部依賴。只在「資料庫」分頁（#m 內第一個 h2 以「資料庫（供協作與查核使用）」開頭）附加一個區塊，
 * 以固定 id 保持唯一（切換分頁不會重複）；若最新情報面板已存在，會插在它前面。
 * 資料來源：wei Lu 實機截圖（2026-12-26）、官方 ver.10.8.0 公告、Altema（Wayback 存檔）、Gamerch、Ameblo。
 * 每一項都附來源；查不到的內容會明確標示「未公開／未找到」。 */
(function () {
  "use strict";
  if (window.__elestGradeGuideLoaded) return;
  window.__elestGradeGuideLoaded = true;

  var PANEL_ID = "grade-guide-panel";
  var NEWS_ID = "news-feed-panel";
  var HEADING = "資料庫（供協作與查核使用）";
  var TIER_URL = "./assets/tier-list.json";

  var SRC = {
    shot: { label: "實機截圖（wei Lu，2026-12-26）", url: "" },
    official: { label: "官方 ver.10.8.0 アップデート情報", url: "https://elementalstory.com/updver1008" },
    mg: { label: "Altema モンスターグレードとは", url: "https://altema.jp/elesto/monstergrade" },
    mgArchive: { label: "Altema 存檔 2026-06-16", url: "https://web.archive.org/web/20260616210923/https://altema.jp/elesto/monstergrade" },
    gradeoup: { label: "Altema グレードアップ素材の効率的な集め方", url: "https://altema.jp/elesto/gradeoup" },
    ikusei: { label: "Altema キャラの育成要素と優先度まとめ", url: "https://altema.jp/elesto/ikuseimatome" },
    shinki: { label: "Altema 蜃気楼の塔攻略一覧", url: "https://altema.jp/elesto/shinkirouitiran" },
    noteShinki: { label: "note エレスト攻略＠アルテマ 蜃気楼の塔攻略一覧", url: "https://note.com/elest_altema/n/n1043f8356150" },
    tower: { label: "Altema 試練の塔交換所おすすめ", url: "https://altema.jp/elesto/koukanaitemusirennotou" },
    mana: { label: "Altema マナの効率的な集め方", url: "https://altema.jp/elesto/mananyuushu" },
    manaTrial: { label: "Altema おすすめ星4試練（マナ稼ぎ）", url: "https://altema.jp/elesto/4shirenichiran" },
    tenrare: { label: "Altema 天上界レア素材の効率的な集め方", url: "https://altema.jp/elesto/tenjoureasozai" },
    tenkai: { label: "Altema 天上界の効率的な周回方法", url: "https://altema.jp/elesto/tenjoukaisyuukai" },
    gamerchSphere: { label: "Gamerch 未来と崩壊した世界武器の素材", url: "https://gamerch.com/elemental-infolog/982901" },
    gamerchKnights: { label: "Gamerch Knights of elements 交換所", url: "https://gamerch.com/elemental-infolog/990494" },
    gamerchUma: { label: "Gamerch 新春UMA探査録 交換所", url: "https://gamerch.com/elemental-infolog/956613" },
    webstore: { label: "官方 WEBストア 2025-12-31", url: "https://elementalstory.com/webstore20251231" },
    xLegend: { label: "官方 X レジェンドエレメンタルキューブ交換券", url: "https://x.com/elementalstory/status/2125156807731761523" },
    xCube: { label: "官方 X エレメンタルキューブ交換券", url: "https://x.com/elementalstory/status/2110664267871744227" },
    xSeal: { label: "官方 X 解放の刻印 交換", url: "https://x.com/elementalstory/status/2130226879462527124" },
    ameblo: { label: "Ameblo ネジムの主 ★7グランバトル天誅の厄災編", url: "https://ameblo.jp/12alex345/entry-12985311185.html" },
    tier: { label: "站內評價榜 tier-list.json", url: "" }
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function srcLinks(keys) {
    return '<span class="gg-src">' + keys.map(function (k) {
      var s = SRC[k];
      if (!s) return "";
      return s.url
        ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + "</a>"
        : "<span>" + esc(s.label) + "</span>";
    }).join("・") + "</span>";
  }

  /* ---------- 資料 ---------- */
  // 15 階成長：數值來自實機「モンスターグレード成長一覧」截圖；最低三階的官方名稱依 Altema 為「ノーマル」。
  var GROWTH = [
    ["ノーマル I", 25, 10, ""], ["ノーマル II", 50, 20, ""], ["ノーマル III", 75, 30, ""],
    ["ブロンズ I", 110, 50, ""], ["ブロンズ II", 145, 70, ""], ["ブロンズ III", 180, 90, ""],
    ["シルバー I", 220, 115, ""], ["シルバー II", 260, 140, ""], ["シルバー III", 300, 165, "m4"],
    ["ゴールド I", 350, 195, ""], ["ゴールド II", 400, 225, ""], ["ゴールド III", 450, 255, "cap"],
    ["プラチナ I", 450, 255, "p1"], ["プラチナ II", 450, 255, "p2"], ["プラチナ III", 450, 255, "p3"]
  ];
  var BADGE = {
    m4: '<span class="gg-badge gg-b-silver">蜃気楼の塔4層以降 推奨ライン</span>',
    cap: '<span class="gg-badge gg-b-gold">基礎素質加成封頂</span>',
    p1: '<span class="gg-badge gg-b-plat">解放の刻印解鎖・可再設定ノーマル</span>',
    p2: '<span class="gg-badge gg-b-plat">可再設定エピック</span>',
    p3: '<span class="gg-badge gg-b-legend">可再設定レジェンダリー</span>'
  };

  // ★6 角色 0 → プラチナ III 合計：實機截圖消費數，並與 Altema ★6 各階素材加總逐項吻合。
  var COST = [
    ["左 1", 330, "スフィア（小）", "木屬性名稱：木のスフィア", "屬性スフィア（小）"],
    ["右 1", 160, "結晶", "種族結晶（最低階）", "種族結晶"],
    ["左 3", 79, "輝晶", "種族結晶（第二階）", "種族結晶"],
    ["右 2", 98, "スフィア（中）", "木屬性名稱：森林のスフィア", "屬性スフィア（中）"],
    ["右 3", 108, "スフィア（大）", "木屬性名稱：新緑のスフィア", "屬性スフィア（大）"],
    ["左 4", 8, "幻晶", "種族結晶（第三階）", "種族結晶"],
    ["左 5", 21, "輝幻晶", "種族結晶（最高階）", "種族結晶"],
    ["右 4", 21, "スフィア（特大）", "木屬性名稱：絶翠のスフィア", "屬性スフィア（特大）"]
  ];

  var ABILITIES = {
    normal: [
      ["HP増加", "+100／+150／+200／+250／+300"],
      ["攻撃力増加", "+25／+50／+75／+100／+125／+150"],
      ["HP&攻撃力増加", "+10／+20／+30／+40／+50"],
      ["コール", "コール（属性ピース出現率少しアップ）／真・コール（属性ピース出現率アップ）"],
      ["リジェネ", "リジェネ（属性ピースが多いほど回復）"],
      ["トランス", "トランス（1つを自属性ピースに変える）"],
      ["属性攻撃力", "+50"],
      ["属性HP", "+50"],
      ["ダメージアップ", "5%アップ／10%アップ"],
      ["武器チャージターン", "-1"]
    ],
    epic: [
      ["HP増加", "+200／+250／+300／+350／+400"],
      ["攻撃力増加", "+50／+75／+100／+125／+150／+200"],
      ["HP&攻撃力増加", "+30／+40／+50／+60／+100"],
      ["コール", "コール（属性ピース出現率少しアップ）／真・コール（属性ピース出現率アップ）"],
      ["リジェネ", "リジェネ（属性ピースが多いほど回復）"],
      ["トランス", "トランス（1つを自属性ピースに変える）"],
      ["属性攻撃力", "+100"],
      ["属性HP", "+100"],
      ["武器チャージターン", "-1"],
      ["ダメージアップ", "10%アップ／15%アップ"],
      ["シフト", "シフト（操作前に自属性ピースに変える）"],
      ["キラー", "属性キラー30%／種族キラー30%／性別キラー30%"]
    ],
    legendary: [
      ["HP増加", "+250／+300／+350／+400／+500"],
      ["攻撃力増加", "+100／+125／+150／+175／+200／+300"],
      ["HP&攻撃力増加", "+50／+60／+70／+80／+90／+150／+5%／+10%／+15%（Altema 原表同一欄同時列出固定值與百分比，未說明百分比套用在哪一項）"],
      ["コール", "コール（属性ピース出現率少しアップ）／真・コール（属性ピース出現率アップ）／極・コール（属性ピース出現率大アップ）"],
      ["リジェネ", "リジェネ（属性ピースが多いほど回復）"],
      ["トランス", "トランス（1つを自属性ピースに変える）／真・トランス（2つを自属性ピースに変える）"],
      ["属性攻撃力", "+150"],
      ["属性HP", "+200"],
      ["武器チャージターン", "-1"],
      ["ダメージアップ", "30%アップ／35%アップ／40%アップ／50%アップ"],
      ["シフト", "シフト（操作前に1個変化）／真・シフト（操作前に2個変化）"],
      ["マルチピース", "初期上限数+5／上限数+3／上限突破+5"],
      ["キラー", "属性キラー50%／種族キラー50%／性別キラー50%"]
    ]
  };

  var state = { tab: "growth", abil: "legendary", tier: null, tierErr: null, tierLoading: false, ownedSig: "" };

  /* ---------- 樣式 ---------- */
  function injectStyle() {
    if (document.getElementById("grade-guide-style")) return;
    var P = "#" + PANEL_ID;
    var st = document.createElement("style");
    st.id = "grade-guide-style";
    st.textContent =
      P + "{scroll-margin-top:70px}" +
      P + " > summary{display:block!important;grid-template-columns:none!important;padding:14px 16px;cursor:pointer;list-style:none}" +
      P + " > summary::-webkit-details-marker{display:none}" +
      P + " > summary .gg-title{font-size:var(--size-16);font-weight:800;color:var(--acc)}" +
      P + " > summary .gg-caret{float:right;color:var(--mut);transition:var(--motion)}" +
      P + "[open] > summary .gg-caret{transform:rotate(90deg)}" +
      P + " .gg-bd{padding:0 16px 16px}" +
      P + " .gg-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 12px}" +
      P + " .gg-tabs .ch.on{background:var(--acc);color:var(--text);border-color:var(--acc)}" +
      P + " h3{margin:16px 0 6px}" +
      P + " h4{margin:12px 0 4px;font-size:var(--size-14)}" +
      P + " table{font-size:var(--size-13)}" +
      P + " td.gg-num," + P + " th.gg-num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}" +
      P + " tr.gg-cap td{background:var(--surface)}" +
      P + " tr.gg-plat td{background:var(--surface)}" +
      P + " .gg-badge{display:inline-block;padding:1px 8px;border-radius:var(--radius);font-size:var(--size-12);font-weight:700;line-height:1.6;white-space:nowrap;margin:1px 2px}" +
      P + " .gg-b-gold{background:var(--surface);color:var(--text)}" +
      P + " .gg-b-plat{background:var(--surface);color:var(--text)}" +
      P + " .gg-b-legend{background:var(--surface);color:var(--text)}" +
      P + " .gg-b-silver{background:var(--surface);color:var(--text)}" +
      P + " .gg-b-sss{background:var(--surface);color:var(--text)}" +
      P + " .gg-b-ss{background:var(--surface);color:var(--text)}" +
      P + " .gg-b-s{background:var(--surface);color:var(--text)}" +
      P + " .gg-b-no{background:var(--surface);color:var(--text)}" +
      P + " .gg-src{display:inline;font-size:var(--size-12);color:var(--mut)}" +
      P + " .gg-src a{color:var(--acc)}" +
      P + " .gg-note{border-left:3px solid var(--border);padding:4px 10px;margin:8px 0;background:var(--surface);font-size:var(--size-13)}" +
      P + " .gg-warn{border-left-color:var(--border);background:var(--surface)}" +
      P + " .gg-cards{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}" +
      "@media (min-width:820px){" + P + " .gg-cards{grid-template-columns:repeat(3,minmax(0,1fr))}}" +
      P + " .gg-card{border:1px solid var(--line);border-radius:var(--radius);padding:10px 12px;background:var(--card)}" +
      P + " .gg-card b.gg-step{display:inline-block;width:22px;height:22px;border-radius:var(--radius);background:var(--acc);color:var(--text);text-align:center;line-height:22px;font-size:var(--size-12);margin-right:6px}" +
      P + " .gg-pills{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}" +
      P + " .gg-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);color:inherit;text-decoration:none;font-size:var(--size-13)}" +
      P + " a.gg-pill:hover{border-color:var(--border);text-decoration:none;box-shadow:var(--shadow)}" +
      P + " .gg-abil td:first-child{white-space:nowrap;font-weight:700}" +
      "@media (max-width:560px){" + P + " .gg-bd{padding:0 10px 12px}" + P + " table{font-size:var(--size-12)}}";
    document.head.appendChild(st);
  }

  /* ---------- 各分頁內容 ---------- */
  function growthHtml() {
    var rows = GROWTH.map(function (g) {
      var cls = g[3] === "cap" ? ' class="gg-cap"' : /^p/.test(g[3]) ? ' class="gg-plat"' : "";
      return "<tr" + cls + "><td>" + esc(g[0]) + '</td><td class="gg-num">+' + g[1] + '</td><td class="gg-num">+' + g[2] + "</td><td>" + (BADGE[g[3]] || "") + "</td></tr>";
    }).join("");
    return "<h3>モンスターグレード成長一覧（15 階）</h3>" +
      '<p class="sub">Lv.MAX 的角色可以再強化グレード。數值為累計加成。' + srcLinks(["shot", "mg"]) + "</p>" +
      '<div class="tw"><table><thead><tr><th>グレード</th><th class="gg-num">HP</th><th class="gg-num">ATK</th><th>重點</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
      '<div class="gg-note">最低三階在實機畫面上是鐵灰色徽章；Altema 的名稱是「ノーマル1～3」，本表採用 Altema 名稱。' + srcLinks(["mg"]) + "</div>" +
      "<ul>" +
      "<li><b>ゴールド III 起基礎素質封頂</b>：HP +450／ATK +255，プラチナ I～III 不再增加 HP／ATK。" + srcLinks(["shot", "mg"]) + "</li>" +
      "<li><b>プラチナ I 以上</b>：可使用「解放の刻印」解鎖グレードアビリティ。" + srcLinks(["shot", "official"]) + "</li>" +
      "<li>角色要升到プラチナ，プレイヤーグレード（ユーザーグレード）需先達到プラチナ I。" + srcLinks(["official"]) + "實機畫面的「プレイヤーグレード ミッション」按鈕也指向這項條件。" + srcLinks(["shot"]) + "</li>" +
      "<li>グレードアップ條件：角色為最終進化且等級最大；ランク50以上解放，且最多只能升到自身プレイヤーグレード。" + srcLinks(["mg"]) + "</li>" +
      "<li>蜃気楼の塔4層以降為超高難度，官方表示建議角色グレード シルバー3 以上。" + srcLinks(["shinki", "noteShinki"]) + "目前沒有查到 7 層另外要求ゴールド的公開說法。</li>" +
      "</ul>";
  }

  function costHtml() {
    var rows = COST.map(function (c) {
      return "<tr><td>" + esc(c[0]) + "</td><td>" + esc(c[4]) + "<div class=\"sub\">" + esc(c[2]) + "｜" + esc(c[3]) + '</div></td><td class="gg-num">' + c[1].toLocaleString("en-US") + "</td></tr>";
    }).join("");
    return "<h3>★6 角色 0 → プラチナ III 素材合計（實機畫面）</h3>" +
      '<p class="sub">來源為木屬性角色的「必要素材」畫面，分兩張截圖捲動拍攝。8 種素材的消費數與 Altema「星6の素材」表從ノーマル1 到プラチナ3 的逐階加總完全一致，因此判定為從 0 升到プラチナ III 的合計。畫面本身沒有印出素材名稱，名稱是依 Altema 的分類與數量對照推定；木屬性スフィア名稱取自 Gamerch。' + srcLinks(["shot", "mg", "gamerchSphere"]) + "</p>" +
      '<div class="tw"><table><thead><tr><th>畫面位置</th><th>素材</th><th class="gg-num">消費數</th></tr></thead><tbody>' +
      '<tr><td>左 2</td><td>マナ</td><td class="gg-num">15,020,000</td></tr>' + rows + "</tbody></table></div>" +
      '<div class="gg-note gg-warn">注意：不同星數的角色所需素材不同（Altema 另列星7、星5、星4以下的素材表）。升到プラチナ III 前，需先完成プレイヤーグレード ミッション，讓プレイヤーグレード達到プラチナ I 以上。' + srcLinks(["mg", "official"]) + "</div>" +
      "<p>完成後的基礎素質：HP +450／ATK +255（ゴールド III 封頂）；プラチナ I～III 則透過解放の刻印與エレメンタルキューブ取得ノーマル／エピック／レジェンダリー グレードアビリティ。" + srcLinks(["shot", "official"]) + "</p>" +
      farmHtml();
  }

  function farmHtml() {
    var G = "gradeoup";
    var rows = [
      ["屬性スフィア（小／中）<div class=\"sub\">木：木のスフィア、森林のスフィア</div>", "可刷", "スフィア系素材可在大陸、ソウルゲート、深層、時空の狭間、イベントステージ取得。時空の狭間・未来の世界ステージ 03・08 會掉 木のスフィア、森林のスフィア（其他屬性：01・06 火、02・07 水、04・09 光、05・10 闇），且可自動挑戰。", [G, "gamerchSphere"]],
      ["屬性スフィア（大／特大）<div class=\"sub\">木：新緑のスフィア、絶翠のスフィア</div>", "交換所為主", "可在スフィア・幻晶交換所，用低階スフィア或結晶換高階スフィア。Gamerch 記載：絶翠のスフィア等特大スフィア每月只能換 1 次；另可利用グレード素材交換券。", [G, "gamerchSphere"]],
      ["種族結晶：結晶・輝晶・輝幻晶", "可刷", "結晶系可在ソウルゲート、天上界、イベントステージ、グランバトル取得。", [G]],
      ["幻晶", "不可直接刷", "幻晶無法直接從クエスト掉落，取得管道有限，例如スフィア・幻晶交換所。", [G]],
      ["ゴッド天上界周回（スフィア＋結晶系）", "推薦周回", "把會以アビリティ效果掉落スフィア或結晶系的角色，和天上界特効角色一起編成，通關會觸發報酬増加的天上界時，掉落數 +2。Altema 特別推薦用チーム機能的倍速自動周回神天上界。注意：會掉光のスフィア或霊結晶等的對象角色尚未實裝，取得的スフィア會偏向部分屬性。", [G]],
      ["其他交換所", "交換所", "イベント交換所可大量換到グレード素材；星6グランバトル的「属性のかけら」「種族のかけら」可在グランバトル交換所換グレード強化素材（每週取得上限）；貢献の証交換所可換少量；試練の塔交換所可用較多試練の塔コイン換最上位グレード強化素材；天上界アイテム交換所可用「飛翔の空飾街」取得的「永劫のギア」換グレード強化素材。", [G, "tower"]],
      ["天上界レア素材<div class=\"sub\">虹色花、世界改変のインクボトル、碧翠の秘宝、破れた博士のメモ、竜脈結晶、星渡りの心臓、神の供物、滅亡の涙、幻想の調弦器、煌きの金色葉、雪空の燈火、煌きの茶さじ、真実のコイン、煌きの杯</div>", "レアボス掉落", "這些是天上界レアボス掉落的素材，用於天上界武器與精霊神武器的作成・強化，不是グレード升級素材。レアボス要先通關該天上界最終ステージ才會出現，越後面的ステージ出現率越高；建議全部ステージ通關後挑戰ステージ29（或30）。", ["tenrare"]],
      ["マナ", "可刷", "Altema：天上界クエスト周回是最有效率的マナ來源（屬上級者內容）。其次是把試練角色練到ソウル99 後繼續刷該試練，之後掉落的同名角色每隻轉成 1,000 マナ；バトル數少的試練效率最好，推薦バトル數 1 的ペラム、アラハバキ試練，以客人身分參加マルチプレイ可不消耗スタミナ。其他來源：マナの泉、生放送交換券（1 枚換 30 萬マナ）、不定期 Twitter 連動キャンペーン。Gamerch：天上界可用チームサポート倍速オート，並搭配報酬枠増加。", ["mana", "manaTrial", "gamerchSphere"]],
      ["解放の刻印", "交換所／活動", "不是天上界刷得到的素材。★7グランバトル交換所每月可換 5 次；偶爾會有含解放の刻印的商店禮包；部分イベント交換所也有（例：15,000 交換、限 1 次）。", ["mg", "gamerchKnights", "gamerchUma", "xSeal"]],
      ["エレメンタルキューブ（各屬性）", "交換所／活動", "不是天上界刷得到的素材。試練の塔交換所列有「各属性エレメンタルキューブ」；イベント交換所列有エレメンタルキューブ【火】【水】【木】【光】【闇】【無】；官方也發過「エレメンタルキューブ交換券」。", ["tower", "gamerchKnights", "xCube"]],
      ["レジェンドエレメンタルキューブ", "交換所", "★7グランバトル掉落的虹色オーブ，5 個可在交換所→グランバトル→★7 換 1 個レジェンドエレメンタルキューブ；角色要到 PLATINUM 3 才會在グレードアビリティ抽選時消耗它。官方也發過「レジェンドエレメンタルキューブ交換券」。", ["ameblo", "xLegend"]]
    ];
    return "<h3>天上界＆難取得素材・推薦周回關卡指南</h3>" +
      '<p class="sub">只列出來源有寫明的地點與條件；來源沒有給掉落率或具體層數的，就不補數字。</p>' +
      '<div class="tw"><table><thead><tr><th>素材</th><th>類型</th><th>可刷區域／推薦周回／入手管道</th><th>來源</th></tr></thead><tbody>' +
      rows.map(function (r) {
        var tag = r[1] === "不可直接刷" || /交換所/.test(r[1]) ? "gg-b-no" : "gg-b-silver";
        return "<tr><td>" + r[0] + '</td><td><span class="gg-badge ' + tag + '">' + esc(r[1]) + "</span></td><td>" + esc(r[2]) + "</td><td>" + srcLinks(r[3]) + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<div class="gg-note">沒有查到「天空の結晶」「聖水」「魂片」屬於モンスターグレード素材的來源，因此不列入。</div>';
  }

  function itemsHtml() {
    var rows = [
      ["解放の刻印", "對プラチナ I 以上的角色使用，解鎖グレードアビリティ；從多種能力中隨機抽選。", "プラチナ I 以上", "★7グランバトル交換所每月 5 次；商店禮包；イベント交換所", ["shot", "official", "mg", "gamerchKnights"]],
      ["エレメンタルキューブ<br><span class=\"sub\">各屬性：【火】【水】【木】【光】【闇】【無】</span>", "重新隨機設定已解放的グレードアビリティ。官方說明：各屬性都有エレメンタルキューブ。", "官方：プラチナ I 起可使用會再設定出ノーマルクラス的道具", "試練の塔交換所；イベント交換所；エレメンタルキューブ交換券", ["official", "gamerchKnights", "tower"]],
      ["エピックエレメンタルキューブ<br><span class=\"sub\">名稱見官方「エピックエレメンタルキューブ交換券」</span>", "再抽選用方塊。", "官方：プラチナ II 起可使用會再設定出エピッククラス的道具", "官方 WEBストア 禮包內有エピックエレメンタルキューブ交換券×5", ["official", "webstore"]],
      ["レジェンドエレメンタルキューブ<br><span class=\"sub\">名稱見官方「レジェンドエレメンタルキューブ交換券」</span>", "再抽選用方塊。★7グランバトル虹色オーブ 5 個換 1 個。", "プラチナ III（PLATINUM 3）", "★7グランバトル交換所（虹色オーブ 5 個換 1 個）；レジェンドエレメンタルキューブ交換券", ["official", "ameblo", "xLegend"]]
    ];
    return "<h3>解放の刻印與再抽選方塊對照</h3>" +
      '<p class="sub">官方原文：グレードアビリティ有 3 個ランク，プラチナ I 可使用再設定出ノーマル、プラチナ II 可使用再設定出エピック、プラチナ III 可使用再設定出レジェンダリークラス的道具。實機說明：グレード越高，可使用能抽到越強能力的再抽選道具。' + srcLinks(["official", "shot"]) + "</p>" +
      '<div class="tw"><table><thead><tr><th>道具</th><th>用途</th><th>階級條件</th><th>入手管道</th><th>來源</th></tr></thead><tbody>' +
      rows.map(function (r) { return "<tr><td><b>" + r[0] + "</b></td><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td><td>" + esc(r[3] || "—") + "</td><td>" + srcLinks(r[4]) + "</td></tr>"; }).join("") +
      "</tbody></table></div>" +
      '<div class="gg-note">尚未找到公開資料逐字寫明「エレメンタルキューブ＝ノーマル用」「エピックエレメンタルキューブ只能在プラチナ II 以上使用」這類對應；上表的階級條件是依官方對三個ランク的說明整理。也沒有找到名為「ノーマルエレメンタルキューブ」的道具。各道具每次消耗數量、交換所需數量，除了上述已列出來源外，沒有完整公開表。</div>' +
      '<p class="sub">截圖範例：解放後抽到「ノーマル HP増加+300」。' + srcLinks(["shot"]) + "</p>";
  }

  function abilTable(key) {
    return '<div class="tw"><table class="gg-abil"><thead><tr><th>種類</th><th>效果</th></tr></thead><tbody>' +
      ABILITIES[key].map(function (r) { return "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td></tr>"; }).join("") +
      "</tbody></table></div>";
  }
  function abilityHtml() {
    var tabs = [["normal", "ノーマル"], ["epic", "エピック"], ["legendary", "レジェンダリー"]];
    return "<h3>グレードアビリティ 抽選一覧</h3>" +
      '<p class="sub">內容照錄 Altema「モンスターグレードとは」的三張抽選一覧（頁面最終更新 2025-11-20，存檔 2026-06-16）。' + srcLinks(["mg", "mgArchive"]) + "</p>" +
      '<div class="gg-tabs" role="tablist">' + tabs.map(function (t) {
        return '<button type="button" class="ch' + (state.abil === t[0] ? " on" : "") + '" data-gg-abil="' + t[0] + '" role="tab" aria-selected="' + (state.abil === t[0]) + '">' + t[1] + "</button>";
      }).join("") + "</div>" +
      '<div data-gg-abilbody>' + abilTable(state.abil) + "</div>" +
      '<div class="gg-note">官方沒有公開各詞條的抽選機率，Altema 也沒有列出機率，因此本表不含機率。之後若遊戲新增詞條，需以遊戲內或新的來源再確認。</div>' +
      "<h4>推薦詞條（クエスト vs 競技場）</h4>" +
      '<div class="gg-note gg-warn">目前沒有找到 Altema、GameWith、Gamerch、note、Ameblo 或 X 上，針對グレードアビリティ「クエスト推薦」或「競技場推薦」的具體詞條排名。因此這裡不列出推薦優先度，避免放入推測。可以確定的只有官方規則：越高的プラチナ階級，能使用可抽到越高等級能力的再抽選道具。' + srcLinks(["official", "shot"]) + "</div>";
  }

  /* ---------- 養成建議 ---------- */
  function getDB() {
    try { if (typeof DB !== "undefined" && DB && DB.CH) return DB; } catch (e) {}
    return window.DB && window.DB.CH ? window.DB : null;
  }
  function ownedIndex() {
    var db = getDB();
    var idx = {};
    if (!db) return null;
    db.CH.forEach(function (c) {
      (c.i || []).forEach(function (i) { idx[String(i)] = c; });
      if (c.b != null) idx[String(c.b)] = c;
    });
    return { db: db, idx: idx };
  }
  function nameOf(db, e) {
    var id = String(e.dbId || e.baseId || "");
    return (db && db.NM && db.NM[id]) || e.dbName || e.name || id;
  }
  function ownedListHtml(mode) {
    var oi = ownedIndex();
    if (!state.tier) return '<p class="sub">' + (state.tierErr ? "讀取 tier-list.json 失敗：" + esc(state.tierErr) : "正在讀取評價榜…") + "</p>";
    if (!oi) return '<p class="sub">目前讀不到站內角色資料（DB.CH），無法判斷持有狀態。</p>';
    var data = state.tier[mode];
    if (!data || !Array.isArray(data.tiers)) return '<p class="sub">評價榜沒有這一份資料。</p>';
    var seen = {};
    return data.tiers.filter(function (t) { return ["SSS", "SS", "S"].indexOf(t.rank) >= 0; }).map(function (t) {
      var owned = t.entries.filter(function (e) {
        var c = oi.idx[String(e.dbId)] || oi.idx[String(e.baseId)];
        var key = String((c && c.b) || e.baseId || e.dbId);
        if (!c || !c.o || seen[key]) return false;
        seen[key] = true;
        return true;
      });
      var pills = owned.length ? owned.map(function (e) {
        var id = String(e.dbId || e.baseId);
        return '<a class="gg-pill" href="https://elementalstory.com/monster_' + esc(id) + '/" target="_blank" rel="noopener noreferrer"><span class="gg-badge gg-b-' + t.rank.toLowerCase() + '">' + esc(t.rank) + "</span>" + esc(nameOf(oi.db, e)) + "</a>";
      }).join("") : '<span class="sub">目前沒有持有的角色</span>';
      return '<div><b>' + esc(t.rank) + '</b> <span class="sub">持有 ' + owned.length + "／榜上 " + t.entries.length + '</span><div class="gg-pills">' + pills + "</div></div>";
    }).join("");
  }
  function ownedSig() {
    var oi = ownedIndex();
    if (!oi) return "nodb";
    return oi.db.CH.filter(function (c) { return c.o; }).map(function (c) { return c.b; }).sort().join(",");
  }
  function trainingHtml() {
    return "<h3>養成建議專區</h3>" +
      '<div class="gg-cards">' +
      '<div class="gg-card"><b>第一階段：先升到ゴールド III</b><p>ゴールド III 就達到 HP +450／ATK +255 的上限，之後升プラチナ不會再增加基礎素質。蜃気楼の塔4層以降官方建議シルバー3 以上，所以先把常用角色升到シルバー III～ゴールド III，就能拿到全部素質加成。' + srcLinks(["shot", "mg", "noteShinki"]) + "</p></div>" +
      '<div class="gg-card"><b>第二階段：プラチナ留給長期主力</b><p>プラチナ I～III 的價值在グレードアビリティ。★6 角色升到プラチナ III 合計要 15,020,000 マナ，素材消耗也大，建議只投資長期使用的核心角色。' + srcLinks(["shot", "official"]) + "</p></div>" +
      '<div class="gg-card"><b>優先培養的類型</b><ol style="padding-left:18px;margin:6px 0">' +
      "<li><b>強力先制／速刷主攻</b>：Altema 指出周回內容多，先制攻擊能通關的關卡越多越省時，而且先制角色不常推出，不容易很快出現上位替代。" + srcLinks(["ikusei"]) + "</li>" +
      "<li><b>獨特技能／アビリティ角色</b>：Altema 指出這類角色比一般 boost 或攻擊角色更難被取代。" + srcLinks(["ikusei"]) + "</li>" +
      "<li><b>競技場上位角色</b>：這是依站內競技場評價榜整理的方向，並非上述 Altema 文章原文列出的優先類別；可對照下方持有名單。</li>" +
      "</ol></div></div>" +
      '<h4>你目前持有的優先推薦名單 <span class="sub">（依持有狀態與 tier-list.json 自動更新）</span></h4>' +
      '<div class="gg-cards"><div class="gg-card"><b>クエスト評價榜</b><div data-gg-owned="quest">' + ownedListHtml("quest") + "</div></div>" +
      '<div class="gg-card"><b>競技場評價榜</b><div data-gg-owned="arena">' + ownedListHtml("arena") + "</div></div></div>" +
      '<p class="sub">評價榜來源：' + esc(state.tier && state.tier.sources ? ((state.tier.sources.filter(function (s) { return s.used; })[0] || {}).name || "") : "") + "。點角色名稱會開啟官方 Wiki。</p>" +
      "<h4>避坑提醒</h4><ul>" +
      "<li><b>過渡角色不要投入プラチナ素材</b>：プラチナ不會增加 HP／ATK，只為了解鎖グレードアビリティ，應留給長期主力。" + srcLinks(["shot", "official"]) + "</li>" +
      "<li><b>デウスエクスマキナ</b>：カルディアビット要先升到ゴールド3 才能究極融合，究極化後グレード會回到最初狀態，請先準備好重新升級的素材。" + srcLinks(["mg"]) + "</li>" +
      "<li><b>プラチナ I～III</b>：需要プレイヤーグレード（ユーザーグレード）先達到プラチナ I 以上。" + srcLinks(["official"]) + "</li>" +
      "<li>モンスターグレード幾乎適用所有角色，但「進撃の巨人」之前的聯動角色不適用。" + srcLinks(["mg"]) + "</li>" +
      "</ul>";
  }

  var TABS = [
    ["growth", "成長一覧", growthHtml],
    ["cost", "素材合計＆刷取指南", costHtml],
    ["items", "解放の刻印＆方塊", itemsHtml],
    ["ability", "アビリティ詞條", abilityHtml],
    ["training", "養成建議", trainingHtml]
  ];

  function render(panel) {
    var open = panel.open;
    var cur = TABS.filter(function (t) { return t[0] === state.tab; })[0] || TABS[0];
    panel.innerHTML =
      '<summary><span class="gg-caret" aria-hidden="true">▶</span> <span class="gg-title">モンスターグレード與階級被動（解放の刻印）參考表</span>' +
      '<div class="sub">15 階成長、★6 升到プラチナ III 的素材合計與刷取指南、解放の刻印／エレメンタルキューブ、グレードアビリティ詞條與養成建議。每項都附來源。</div></summary>' +
      '<div class="gg-bd"><div class="gg-tabs" role="tablist">' + TABS.map(function (t) {
        return '<button type="button" class="ch' + (state.tab === t[0] ? " on" : "") + '" data-gg-tab="' + t[0] + '" role="tab" aria-selected="' + (state.tab === t[0]) + '">' + esc(t[1]) + "</button>";
      }).join("") + '</div><div data-gg-body="' + cur[0] + '">' + cur[2]() + "</div>" +
      '<p class="sub" style="margin-top:12px">資料查核：2026-12-26（台北時間）。Altema 目前維護中，部分 Altema 內容取自 Wayback Machine 存檔。</p></div>';
    panel.open = open;
  }

  function refreshOwned() {
    var panel = document.getElementById(PANEL_ID);
    if (!panel) return;
    var sig = ownedSig() + "|" + (state.tier ? "t" : "n") + "|" + (state.tierErr || "");
    if (sig === state.ownedSig && panel.querySelector("[data-gg-owned]")) return;
    state.ownedSig = sig;
    ["quest", "arena"].forEach(function (m) {
      var el = panel.querySelector('[data-gg-owned="' + m + '"]');
      if (el) el.innerHTML = ownedListHtml(m);
    });
  }

  function loadTier() {
    if (state.tier || state.tierLoading) return;
    state.tierLoading = true;
    fetch(TIER_URL, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { state.tier = j; state.tierErr = null; })
      .catch(function (e) { state.tierErr = String((e && e.message) || e); })
      .then(function () {
        state.tierLoading = false;
        var panel = document.getElementById(PANEL_ID);
        if (panel && state.tab === "training") render(panel);
        refreshOwned();
      });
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
    if (panel && panel.parentNode === main) { refreshOwned(); return; }
    if (panel) panel.remove();
    // 若已有其他同 id 以外的重複節點，一併清掉
    Array.prototype.forEach.call(document.querySelectorAll('[data-grade-guide]'), function (n) { n.remove(); });
    injectStyle();
    panel = document.createElement("details");
    panel.id = PANEL_ID;
    panel.className = "c";
    panel.setAttribute("data-grade-guide", "1");
    panel.open = true;
    var news = document.getElementById(NEWS_ID);
    if (news && news.parentNode === main) main.insertBefore(panel, news);
    else main.appendChild(panel);
    render(panel);
    state.ownedSig = "";
    loadTier();
    refreshOwned();
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-gg-tab]");
    if (t) {
      state.tab = t.getAttribute("data-gg-tab");
      var p = document.getElementById(PANEL_ID);
      if (p) render(p);
      if (state.tab === "training") { loadTier(); state.ownedSig = ""; refreshOwned(); }
      return;
    }
    var a = e.target.closest && e.target.closest("[data-gg-abil]");
    if (a) {
      state.abil = a.getAttribute("data-gg-abil");
      var body = document.querySelector("#" + PANEL_ID + " [data-gg-abilbody]");
      if (body) body.innerHTML = abilTable(state.abil);
      Array.prototype.forEach.call(document.querySelectorAll("#" + PANEL_ID + " [data-gg-abil]"), function (b) {
        var on = b.getAttribute("data-gg-abil") === state.abil;
        b.classList.toggle("on", on);
        b.setAttribute("aria-selected", String(on));
      });
      return;
    }
    // 持有狀態切換後更新名單
    if (e.target.closest && e.target.closest("[data-own]")) setTimeout(refreshOwned, 0);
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
