(()=>{const reports=
{"イベントグランバトル_RECHALLENGEオーナメント_メジェド": ["https://x.com/yochin1122/status/2136709248113672376", "https://x.com/hane_zu17/status/2136708242382475771", "https://x.com/Mofumofu_Com/status/2136678330338574780", "https://x.com/A_dabana/status/2136673919990149469", "https://x.com/17sen20030213/status/2136654088372978146", "https://x.com/tanaka_kunyo/status/2136652550980108408", "https://x.com/nananashik/status/2136532073372590568", "https://x.com/syura634/status/2136521573674991880", "https://x.com/ldc_ppj/status/2136502256312979595", "https://x.com/ugxMdZdbeF97153/status/2136491072364953795", "https://x.com/yuyakekoyake022/status/2136470434107511073"], "イベントグランバトル_オーナメント_メジェド": ["https://x.com/mamoru_o_0610/status/2136646384275312916", "https://x.com/sig66_/status/2136495316086235451"], "試練のクエスト_6_プロキオンの試練レベルオーダー113Very_Hardコンテ不可": ["https://x.com/HuncaMunca_ES_r/status/2136732445697523952", "https://x.com/A_dabana/status/2136631002839777696"]};
const d=document.createElement('dialog')
d.id='mentor';d.setAttribute('aria-label','攻略參謀')
document.body.append(d)
const css=document.createElement('style')
css.textContent=`
body:has(#mentor[open]){overflow:hidden}
body [data-coach]{margin:10px 0 2px;background:#792e26!important;color:#fff2cf!important;border:1px solid #c29654;border-radius:24px;min-height:44px;padding:6px 18px;font-weight:700}
#mentor::backdrop{background:#23130dcc}
#mentor{position:fixed;inset:0;margin:auto;padding:0;width:min(510px,100%);max-width:100%;max-height:92dvh;border:1px solid #c6924d;border-radius:18px;overflow:auto;overscroll-behavior:contain;color:#41291b;background:linear-gradient(120deg,#fff6df,#f5dfb7);font-size:1rem;line-height:1.55;text-align:left;box-shadow:0 12px 50px #17060060}
@media(max-width:530px){#mentor{margin:auto auto 0;border-radius:20px 20px 0 0}}
#mentor *{box-sizing:border-box}
#mentor article{padding:0 16px calc(20px + env(safe-area-inset-bottom))}
#mentor header{display:flex;align-items:center;justify-content:space-between;background:#48291d;color:#ffdb99;position:sticky;top:0;z-index:3;border-bottom:3px double #bc8948;padding:4px 10px;font:700 13px serif;letter-spacing:2px}
#mentor button,#mentor select,#mentor a{color:#4b291b;font:inherit;letter-spacing:0;min-height:44px;padding:9px;border:1px solid #c5a16b;border-radius:10px;background:#fff8e8;cursor:pointer;overflow-wrap:anywhere;box-shadow:none}
#mentor header button{background:none;color:#ffebc6;border:0;font:16px sans-serif;min-width:46px}
#mentor h2{font:bold 1.38rem/1.4 serif;color:#54281b;margin:18px 0 10px;border:0;padding:0}
#mentor .option,#mentor select,#mentor a{display:flex;width:100%;align-items:center;gap:12px;margin:8px 0;text-decoration:none;text-align:left;padding:12px}
#mentor .option:after,#mentor a:after{content:'›';margin-left:auto;color:#8d4324;font-size:22px}
#mentor .option i{display:grid;place-items:center;flex-shrink:0;background:#78322c;color:#ffdfa5;border-radius:50%;width:35px;height:35px;font:bold 16px Georgia;outline:1px solid #d49d4f;outline-offset:-4px}
#mentor small{display:block;font-size:.84rem;line-height:1.55;color:#795337;font-weight:400}
#mentor .call{border-left:3px solid #923e2a;padding:8px 12px;background:#edce944a;margin:10px 0;color:#692e20;font-weight:bold}
#mentor .row{display:flex;gap:6px;margin:10px 0}
#mentor .row button{flex:1;padding:8px 3px;font-size:.92rem}
#mentor .row .on{background:#78322c;color:#fff3da}
#mentor .party{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
#mentor .party button{padding:5px 0;font-size:.83rem}
#mentor .ic{--s:min(14vw,60px);display:block;pointer-events:none;margin:3px auto}
#mentor details{border-top:1px solid #cda96b;margin-top:12px;padding:6px 0}
#mentor summary{padding:10px 0;color:#753120;font-weight:700;cursor:pointer}
#mentor p{color:inherit;margin:10px 0}
#mentor a{font-size:.92rem;padding:8px 12px}
#mentor button:active{transform:translateY(1px)}
`
document.head.append(css)
const ids=['5985','3088','5698','5695'],fast='5725',labels=['最穩隊','最快隊'],fail=['開場就死','傷害不足','放不出技能'],states=['穩刷','能過不穩','打不過']
const groups=Object.keys(reports),names=['メジェド · RE:CHALLENGE','メジェド · 一般版','プロキオン · Lv.113 Very Hard']
const stages=[...names,...DB.SG.filter(x=>!x.s.includes('113Very Hard')).map(x=>x.s)]
let page='home',speed=0,reason=-1,time=0,n=0,book={}
try{book=JSON.parse(localStorage.getItem('mentor.demo.1'))||{}}catch{}
const btn=(k,t,c='')=>`<button type="button" class="${c}" data-m="${k}">${t}</button>`
const op=(k,a,b,i)=>btn(k,(i?'<i>'+i+'</i>':'')+'<span><b>'+a+'</b><small>'+b+'</small></span>','option')
const row=(k,L,v)=>'<div class="row">'+L.map((x,i)=>btn(k+i,x,i===v?'on':'')).join('')+'</div>'
const note=x=>'<div class="call">'+x+'</div>',more=(x,y)=>'<details><summary>'+x+'</summary>'+y+'</details>',link=(x,y)=>'<a target="_blank" rel="noopener noreferrer" href="'+x+'">'+y+'</a>'
const menu=()=>op('raid','高難關卡與通關紀錄','官方公告、玩家配隊、我的戰績','Ⅰ')+op('team','幫我配隊或找敗因','最穩隊與最快隊，先試換一格','Ⅱ')+op('grow','誰進化後最有感？','比較目前型態和進化後的評分','Ⅲ')+op('plan','今天先做哪三件事？','依照你有的時間安排','Ⅳ')+op('miss','我可能漏打了哪一關？','比對站內通關隊與持有清單','Ⅴ')+op('new','新角色能補哪個位置？','水隊換人前後比較','Ⅵ')
function raid(){
 const key=stages[n],s=DB.SG.find(x=>x.s===key||(n===2&&x.s.includes('113Very Hard')))
 const r=book[key]||{},hard=r.hard??(n===0||/次元|深淵|災厄|★7|第[56]層|Very Hard/.test(key+(s?.g||'')))
 const list=reports[groups[n]]||[]
 return '<select aria-label="選關卡" id="stage">'+stages.map((x,i)=>'<option value="'+i+'" '+(i===n?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select>'+
 (n<3?note(['官方確認新增高難版。玩家以 RE:CHALLENGE 標記，對應關係待核對。','這是復刻一般版，通關隊與高難版分開看。','先看攻擊手等級。官方說明等級會改變最終傷害。'][n])+link('https://x.com/elementalstory/status/'+(n===2?'2135676570807443775':'2136387725490290799'),'官方公告 ↗'):'')+
 '<div class="row">'+btn('hard',hard?'✓ 高難關卡 · 點此移除':'＋ 加入高難關卡',hard?'on':'')+'</div>'+
 (hard?'<b>我的實戰</b>'+row('res',states,r.result)+'<small>'+(r.result!=null?'已記錄「'+states[r.result]+'」 · 僅此預覽裝置':'僅記在此預覽裝置')+'</small>'+(r.result===2?op('team','卡在哪裡？','用範例水隊試試換位診斷'):''):'')+
 (list.length?'<p><b>玩家通關分享 · '+list.length+' 則</b></p><small>12/26 樣本 · 已核對貼文與標籤，未驗證隊伍可重現性。</small>'+list.slice(0,2).map(u=>link(u,'@'+u.split('/')[3]+(u.includes('yochin1122')?'　03:44.56':'')+' ↗')).join('')+(list.length>2?more('看其餘 '+(list.length-2)+' 則',list.slice(2).map(u=>link(u,'@'+u.split('/')[3]+' ↗')).join('')):''):'<small>這次抽樣沒有對應貼文。</small>')+
 (s?more('站內紀錄常見角色',s.u.slice(0,4).map(([i,c])=>op('id'+i,esc(N(i)),c+' 次 · '+(CM[i]?.o?'持有':'未標持有'))).join('')):'<small>站內尚無完整關卡資料，敵方數值與掉落待補。</small>')
}
function team(){
 const team=ids.slice();if(speed)team[2]=fast
 return '<small>持有水隊示範 · 依技能推估，未實測通關或計時</small>'+row('sp',labels,speed)+note(speed?'第 3 格改用先制貫通，省下破盾回合，但失去復活。':'先留第 3 格復活解異常，讓第 2 格負責減傷。')+
 '<div class="party">'+team.map((x,i)=>btn('id'+x,mi(x)+(i+1)+' '+['強化','減傷',speed?'先制':'復活','連鎖'][i])).join('')+'</div>'+
 more('看角色與換人代價',team.map((x,i)=>(i+1)+' · '+esc(N(x))+(CM[x]?.o?'':'（未持有）')).join('<br>')+'<p>先制會扣非水角色 70% HP，包含己方。混色隊先別照搬。</p>')+
 '<b>你卡在哪一步？</b>'+row('why',fail,reason)+(reason<0?'':note([speed?'先把第 3 格換回ルリエール。若整隊被秒，復活也救不了，先查開場減傷。':'先查第 2 格能否在敵人出手前減傷。來不及就換成開場自動減傷角。',speed?'第 1 格先確認強化有發動。已達傷害上限再換提高上限的角色。':'遇到減傷或次數盾，先把第 3 格換成貫通角，再比較傷害。','先檢查第 4 格的技能形狀。水珠不夠就改放轉水角，若被封技則先解封。'][reason]))
}
function grow(){
 const a=DB.CH.filter(c=>c.o).map(c=>[c,c.f.find(x=>x[0]===c.o),c.f.reduce((x,y)=>x[2]>=y[2]?x:y)]).filter(([,f,g])=>f?.[2]&&g[2]>f[2]).sort((x,y)=>y[2][2]-y[1][2]-x[2][2]+x[1][2])
 return note('先查分差最大的角色，確認能解鎖再投入素材。')+'<small>依持有型態比較最高分，估分以「估」標示。未核對素材庫存。</small>'+a.slice(0,6).map(([c,f,g])=>op('id'+c.b,esc(f[1]),'目前 '+uxGrade(f[2])+' '+f[2]+(f[4]?'':' 估')+' → '+(g[3]===4?'真究極':g[3]===3?'究極':'進化')+' '+uxGrade(g[2])+' '+g[2]+(g[4]?'':' 估'))).join('')
}
function miss(){
 const a=DB.T.filter(x=>x.m.length===4&&x.m.every(i=>CM[i]?.o))
 return note('先看四名角色都持有的通關隊，再確認武器與型態。')+'<small>沒有遊戲通關進度，無法判斷是否已打過或仍開放。</small>'+(a.slice(0,6).map(x=>more(esc(x.s),x.m.map(i=>esc(N(i))).join('、')+(/^https:\/\//.test(x.u)?link(esc(x.u),'查看來源 ↗'):''))).join('')||op('raid','暫無四人齊全的紀錄','改查各關常見角色'))
}
function render(){
 const title={home:'我現在該做什麼？',raid:'高難關卡與通關紀錄',team:'水隊作戰筆記',grow:'進化前後比較',plan:'今天的三件事',miss:'值得回頭看的關卡',new:'新角色換位試算'}[page]
 const content={home:menu,raid,team,grow,miss,plan:()=>row('tm',['5 分鐘','15 分鐘','30 分鐘'],time)+note(['先確認一支能直接上場的隊伍。','先解決一個卡關原因，別整隊重練。','先挑一關試打，再決定是否投入進化素材。'][time])+[['miss','找一隊已集齊的角色','核對武器，缺關鍵裝備就先停'],['team','挑出最可能的敗因','比較第 3 格的取捨'],['raid','查看同難度通關圖','核對關卡，打過再記結果'],['grow','挑一個養成目標','素材不足就先記下目標']].filter((_,i)=>i!==[3,0,1][time]).map(([k,a,b],i)=>op(k,a,b,i+1)).join(''),new:()=>note('舊水隊若已有減傷卻缺強化，可試著把第 1 格的副攻換成美東美織。')+op('id5985','美東美織 · 查看技能','全隊傷害上限 +75%，代價是少一個攻擊位。')+more('怎麼判斷值得換？','同關比較換人前後三場的回合數。若強化開不出來或回合沒變，就先換回原隊。')+op('team','看示範水隊','第 1 格強化，第 2 格減傷')}[page]()
 d.innerHTML='<header>'+btn('home',page==='home'?'✦':'‹ 返回')+'攻略參謀　／　預覽'+btn('close','關閉')+'</header><article><h2>'+title+'</h2>'+content+'</article>'
 d.scrollTop=0
}
function open(){page='home';render();d.showModal()}
document.addEventListener('click',e=>{if(e.target.closest('[data-coach]'))open()})
d.onchange=e=>{if(e.target.id==='stage'){n=+e.target.value;render()}}
d.onclick=e=>{
 const k=e.target.closest('button')?.dataset.m
 if(!k)return
 e.stopPropagation()
 if(k==='close')return d.close()
 if(k.startsWith('id')){d.close();return show(0,'#'+k.slice(2))}
 if(k==='hard'||k.startsWith('res')){
 const r=book[stages[n]]??={}
 if(k==='hard')r.hard=!d.querySelector('[data-m=hard]').classList.contains('on')
 else r.result=+k.slice(3)
 try{localStorage.setItem('mentor.demo.1',JSON.stringify(book))}catch{alert('無法儲存，紀錄只保留到重新整理。')}
 }else if(k.startsWith('sp'))speed=+k.slice(2)
 else if(k.startsWith('why'))reason=+k.slice(3)
 else if(k.startsWith('tm'))time=+k.slice(2)
 else page=k
 render()
}
if(new URLSearchParams(location.search).get('coach')==='1'){open();page='raid';render()}
})()
