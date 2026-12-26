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
#mentor .photos{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:10px;padding:8px 0}
#mentor .proof{flex:0 0 89%;scroll-snap-align:start}
#mentor .proof button,#mentor .fullpic{display:block;width:100%;padding:0;overflow:hidden;background:#382218;color:#fff}
#mentor .proof img{width:100%;aspect-ratio:2.3;object-fit:cover;object-position:50% 47%;display:block}
#mentor .fullpic img{width:100%;display:block}
#mentor .proof a{margin:3px 0}
#mentor .findbar{display:flex;gap:6px;margin-bottom:7px}
#mentor .findbar input{flex:1;min-width:0;font-size:16px;border-radius:10px;border:1px solid #b68b53;padding:10px;color:#422918;background:#fffdf5}
#mentor .findbar input::placeholder{color:#84674d}
#mentor .stageCard{display:flex;align-items:center;text-align:left;gap:10px;width:100%;margin:8px 0;padding:8px;background:linear-gradient(105deg,#f3d9af,#fff8e9 35%);border-color:#d6b683}
#mentor .entry{flex:1;min-width:0;line-height:1.35}
#mentor .entry small{margin-top:4px;font-size:.8rem}
#mentor .stageCard em{font:700 12px serif;color:#8e3325;flex:none;border:1px solid #ac5642;border-radius:5px;padding:3px}
#mentor .sigil{display:grid;place-items:center;flex:none;width:65px;height:65px;border:2px solid #ba9145;outline:1px solid #5c3718;border-radius:12px;background:radial-gradient(#b9814d,#372015);overflow:hidden}
#mentor .sigil .ic{--s:62px;margin:0}
#mentor .floor{color:#ffe5a3;font:bold 14px Georgia;text-align:center}
#mentor .stageHero{position:relative;display:flex;align-items:center;justify-content:space-between;min-height:120px;padding:12px 16px;background:radial-gradient(circle at 83% 50%,#c28f48,transparent 42%),linear-gradient(110deg,#381b19,#763527);border:3px double #edc37c;border-radius:12px;color:#ffdb94;overflow:hidden;margin-bottom:6px}
#mentor .stageHero>div{max-width:62%;z-index:1;line-height:1.45;text-shadow:0 1px 4px #341109}
#mentor .stageHero b{font:700 1.08rem serif;color:#fff9e6}
#mentor .stageHero>img{position:absolute;width:44%;right:-1%;top:50%;transform:translateY(-50%);visibility:hidden}
#mentor .ready>img{visibility:visible}
#mentor .ready .sigil{visibility:hidden}
#mentor button:active{transform:translateY(1px)}
`
document.head.append(css)
const ids=['5985','3088','5698','5695'],fast='5725',labels=['最穩隊','最快隊'],fail=['開場就死','傷害不足','放不出技能'],states=['穩刷','能過不穩','打不過']
const groups=Object.keys(reports),names=['メジェド · RE:CHALLENGE','メジェド · 一般版','プロキオン · Lv.113 Very Hard']
const stages=[...names,...DB.SG.filter(x=>!(x.s.includes('プロキオン')&&x.s.includes('113Very Hard'))).map(x=>x.s)]
let photoOffset=0,previousY=0,page='home',speed=0,reason=-1,time=0,n=0,book={}
try{book=JSON.parse(localStorage.getItem('mentor.demo.1'))||{}}catch{}
const btn=(k,t,c='')=>`<button type="button" class="${c}" data-m="${k}">${t}</button>`
const op=(k,a,b,i)=>btn(k,(i?'<i>'+i+'</i>':'')+'<span><b>'+a+'</b><small>'+b+'</small></span>','option')
const row=(k,L,v)=>'<div class="row">'+L.map((x,i)=>btn(k+i,x,i===v?'on':'')).join('')+'</div>'
const note=x=>'<div class="call">'+x+'</div>',more=(x,y)=>'<details><summary>'+x+'</summary>'+y+'</details>',link=(x,y)=>'<a target="_blank" rel="noopener noreferrer" href="'+x+'">'+y+'</a>'
const menu=()=>op('raid','高難關卡與通關紀錄','官方公告、玩家配隊、我的戰績','Ⅰ')+op('team','幫我配隊或找敗因','最穩隊與最快隊，先試換一格','Ⅱ')+op('grow','誰進化後最有感？','比較目前型態和進化後的評分','Ⅲ')+op('plan','今天先做哪三件事？','依照你有的時間安排','Ⅳ')+op('miss','我可能漏打了哪一關？','比對站內通關隊與持有清單','Ⅴ')+op('new','新角色能補哪個位置？','水隊換人前後比較','Ⅵ')
const backup={"2136709248113672376": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-DlbtN_9pgWtiJAzC0IOaDm4YlZXbaKqjMcyWix3S7y4KGEw-Y6RrwgDfM8LKPQ8-yMkr335s9_tWEHk39_sF4Axo4Q8H-SuDSg2NGbQM0kZl6Uq4Ute82I3wqXJzfabeWG3JnWrsCZaScgm9NFs2_g==", "2136708242382475771": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-qapwDg45b8oUYR4RriB1GS9QQzrFfzI1bWPZ3g77yLramdDTZ9NF8c2PkcmP5ye9lTz9PYnpKZnPIZihQ-q62fcLUzfYRdhWYk-3RQZsSTkL7oDscdtcRYPor4jGZJPiFoVKpTY8WSf_cLdL4wQDRQ==", "2136678330338574780": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-dNk_mr5mYgYC9SRIg3JzylC5poCc5cGqgPs_8lKFW3mcCqnlqzYJglqotbH62dkoXVRT_u7QYZWGMMxfIVlOoYzB2Vp4YLju-sa9bo_YuzAdtcU2yQ9ZFdJjUhOMjBocXWTEVOBNpxyFog7ENAcwOw==", "2136673919990149469": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-tuwAV5Rxq_8m91F1_YNs2Y7wSj3QsT-zBpekd_KsKyuvLJO9mX3mQpRKMD6Amse6LB17lYB3DQhJMjF3Utb3emp1lpI41aCum5bfOkXXZiQNkxrqMOEcYkrweNlpT4fXyTVdp9k15DqqgtYOotDbCQ==", "2136654088372978146": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-oOgPlCLMWNOGU_KU6Iiu4yc1X8DmOWTQzn_Koy0BUMo0LhCGSNHH8WQiALLxDG3eECnI180qBYAwPP8U0eFtV9XK5ZOx4tJCoUh2VjlVOgajRHPNdwYiKoHwIw6Z3bBFtHA35_hxTwJ9zTX6qBo48A==", "2136652550980108408": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-kTwYO36mLl4s5aTwInrIuV-7qeQAjfAyfQ3UXFotuBKvVIce6Wd0Xx-wbdPcsDsSanfd7uSm6q0VDatkzyTgeqorEwqTyJGrSUGyD32tI_TjsxxAyxkDxh9wWhMSwriW2frHywRDxX1jHRWtiDmmWw==", "2136532073372590568": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-1DwdHmrFDviahn_wFR1kwH4-P3HaoLzosgC9g1vvGnraGhkXfkE5v2bddyfkqp8lA1N5WnGD-WRGE-841fQUcycEYvZQOmwGZ54zW7L8a0HGLes1lnYZ_L-ExhEXdQSYevJixyX6jzyDCQluCCdVZA==", "2136521573674991880": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-nILO743f7UE2xRv8-O3zVaC_UZt4q4aN9i_JB3r6PwJVfRZOSpLO__gpiVbvSd98tSwJpslKPRrkL7NdYofueQuHbLOtf0I6SFbCBPXYvOQaKEFqO-J90n72hLMtjWf_YNoaOktObSec7tYQkG8Lqw==", "2136502256312979595": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-pjFJu1f3EDdOB1r1f4RUlHOcbVZpOmswWPmg01ySQUdWiqBn4JUbLIBVxnOkq3jl3yS95Vo8_bk_zumlxVC1t_iFFqkFvez5tduPvyAgiS188zNDSGuzy20cCLvgXVpHx7pag6Ud2xBNbQCYToEkNg==", "2136491072364953795": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-oRCNmSVf9qbH02DaxTaHGpf4M0Ongi81jeP8DvF6UC5k4GuHpnUlhLOnVzPAOQkA74DZ1Me8ejY0Xau_iZl8QDcdR2QcuEsvVbSsAQ-L-FHTecQMtVWiR7g-s9QVj-J37Jm2KIlPx0LYUOKmypZkJQ==", "2136470434107511073": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-s-RvvQT-lu61fWc1AG7-2IBxXwZxNGIjSTyeHi9E12NPks8JYvrZYCp2N-ByRP8ajwhn30iASJfo8rVWvyc63Tnnzd-5owzqgQtO83Gk0jH9iUwykSo8IT-Nt8419FV0NMZK_4ke6bGh9--5JnEAbw==", "2136646384275312916": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-2hfpkGFpJi1YqteHL0PvlqqDLsuSW3PMtS4c7vlGsAfdtyubp-RgV4Ryx7dAI6WoMbCVdU_-YUXfZFNDP0Q4G0exUey_t8RbWqruYPC51EG2gzreQX4MdWWul3ankcwBLGACN5WGTWvdWQvulQGG7A==", "2136495316086235451": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-O1V_T-wpVgKIvaBuf_4hlqbFdS6uPq2oOmDRizVCoJKqqH_uU9XfwsuoQHszgKeqAE6Ajuhpo7FO3_Ft2N5fFC50waT2EZGHhEmkjvhiNyJb4AKRtV1PWz5lQC8CUNbjZIBNAnBWOjyh-yimPI12uQ==", "2136732445697523952": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-AAuOvujuS9VVB1FzwUqwUt6EmDEW94qFXGgmcTnfwQv4dPQcfpXOpehzd5122AzsX0dh7iJr9Le80bzfbbwbM4LM2CjgztoNnrSdfj345Px5EECZHtJte_3UdCsYe9GmKgbj14ZtwdZSW2v6i8IYkQ==", "2136631002839777696": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-_vldAseEW0NEaZYFJhgVE6UFjxRDfudsZHAK-vHIE8IKnXMbSb8nyNT4za9sPhYs4MVX8JZ1X7Lw0OKIz8qIzsv0-jffRVeN-Z3wG4wfBBNEQJZPnDg7JG5uGa8mz933KS02gUgG9tqumtcBSWLftw=="}
function card(u){
 const id=u.split('/').pop()
 return '<section class="proof"><button data-m="pic'+id+'"><img loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fallback="'+id+'" src="/assets/clear/'+id+'.webp" alt="通關隊伍 · 點開看完整裝備"></button>'+link(u,'@'+u.split('/')[3]+(u.includes('yochin1122')?'　03:44.56':'')+' ↗')+'</section>'
}
d.addEventListener('error',e=>{
 const img=e.target
 if(img.matches('.stageHero>img')){img.remove();return}
 if(img.dataset?.fallback){const id=img.dataset.fallback;delete img.dataset.fallback;img.src=backup[id]}
 else if(img.tagName==='IMG')img.closest('button').textContent='圖片無法載入，請點下方原文'
},true)
let searchText='',pick=0,atY=0
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[\s._:：・·★「」\-]/g,'').replaceAll('試煉','試練').replaceAll('災難','災厄').replaceAll('蜃氣樓','蜃気楼').replaceAll('極彩獸','極彩獣').replaceAll('惡魔','悪魔').replaceAll('冰','氷').replaceAll('戰','戦').replaceAll('龍','竜').replaceAll('聖誕','クリスマス')
const catalog=stages.map((key,i)=>{
 const s=i<2?null:DB.SG.find(x=>i===2?(x.s.includes('プロキオン')&&x.s.includes('113Very Hard')):x.s===key)
 const id=i<2?'5674':s?.b,full=s?.s||key,tag=full.match(/RE:?CHALLENGE|Very Hard|Extra\d*|Normal|Easy|Hard|チャレンジ|第\d+層|\d+F|STAGE\s*\d+/i)?.[0]||''
 const lv=full.match(/レベルオーダー(\d+)/)?.[1]
 const title=id?N(id):full
 const level=[lv?'Lv.'+lv:'',i===1?'一般版':tag==='チャレンジ'?'挑戰':tag||''].filter(Boolean).join(' ')
 const aliases=[id==='5674'?'梅傑德 梅杰德 梅傑多 梅傑特 聖誕飾品 medjed':id==='4958'?'南河三 普羅基翁 普羅基昂 procyon':'',/Very Hard/i.test(tag)?'VH 極難':tag==='Hard'?'困難':tag==='Normal'||i===1?'普通 一般':/challenge|チャレンジ/i.test(tag)?'挑戰':'',full.includes('グランバトル')?'GB 大戰':'',full.includes('蜃気楼')?'蜃氣樓 海市蜃樓 塔':'',id==='5984'?'櫻島麻衣':''].join(' ')
 const count=reports[groups[i]]?.length||0
 return {key,i,id,s,title,level,full,count,match:norm([key,title,full,aliases,level,id||'',count?'通關圖':''].join(' '))}
})
const isHard=x=>book[x.key]?.hard??(x.i===0||/次元|深淵|災厄|★7|第[567]層|Very Hard|RE:?CHALLENGE/i.test(x.full+(x.s?.g||'')))
function badge(x){
 return '<span class="sigil">'+(x.id?(DB.ZM[x.id]?'<img width="62" height="62" alt="" loading="lazy" src="data:image/webp;base64,'+DB.ZM[x.id]+'">':mi(x.id)):'<span class="floor">✦<br>'+esc(x.level)+'</span>')+'</span>'
}
function finder(){
 return '<div class="findbar"><input type="search" id="findStage" autocomplete="off" aria-label="搜尋關卡" placeholder="搜尋關卡、頭目、樓層或難度" value="'+esc(searchText)+'">'+btn('reset','清除')+'</div><small>試搜「梅傑德」、「プロキオン」、「7層」或「VH」</small><div id="found"></div>'
}
function updateList(){
 const parts=searchText.trim().split(/\s+/).map(norm)
 const matches=catalog.filter(x=>parts.every(q=>x.match.includes(q)||(isHard(x)&&'高難'.includes(q))))
 const sets=[matches,matches.filter(isHard),matches.filter(x=>x.count)]
 d.querySelector('#found').innerHTML=row('filter',['全部','高難','有通關圖'].map((s,i)=>s+' '+sets[i].length),pick)+
 (sets[pick].map(x=>btn('stage'+x.i,badge(x)+'<span class="entry"><b>'+esc(x.title)+'</b><small>'+esc([x.level||x.s?.g||'一般',x.count?x.count+' 張通關圖':x.s.n+' 筆紀錄'].join('　·　'))+'</small></span>'+(isHard(x)?'<em>高難</em>':'')+'<span>›</span>','stageCard')).join('')||note(matches.length?'其他分類有結果，切換「全部」看看。':'查無關卡，試試更短的日文關名或樓層。')+btn('reset','顯示全部'))
}
function banner(x){
 return '<div class="stageHero"><div><b>'+esc(x.title)+'</b><div>'+esc(x.level||x.s?.g||'')+'</div></div>'+badge(x)+(x.id?'<img decoding="async" referrerpolicy="no-referrer" alt="'+esc(x.title)+' 頭目立繪" src="'+RI+'QuestMonster/monster_'+x.id+'.png">':'')+'</div><small>'+esc(x.full)+'</small>'
}
d.addEventListener('load',e=>{if(e.target.matches('.stageHero>img'))e.target.parentElement.classList.add('ready')},true)
d.oninput=e=>{if(e.target.id==='findStage'){searchText=e.target.value;updateList()}}
d.addEventListener('keydown',e=>{if(e.target.id==='findStage'){e.stopPropagation();if(e.key==='Enter'&&!e.isComposing){e.target.blur();const cards=d.querySelectorAll('.stageCard');if(cards.length===1)cards[0].click()}}})
function raid(){
 const key=stages[n],s=catalog[n].s
 const r=book[key]||{},hard=isHard(catalog[n])
 const list=reports[groups[n]]||[]
 return banner(catalog[n])+
 (n<3?note(['官方確認新增高難版。玩家以 RE:CHALLENGE 標記，對應關係待核對。','這是復刻一般版，通關隊與高難版分開看。','先看攻擊手等級。官方說明等級會改變最終傷害。'][n])+link('https://x.com/elementalstory/status/'+(n===2?'2135676570807443775':'2136387725490290799'),'官方公告 ↗'):'')+
 (list.length?'<p><b>玩家通關分享 · '+list.length+' 則</b></p><small>12/26 樣本 · 已核對貼文與標籤，未驗證隊伍可重現性。</small>'+'<small>左右滑動比較隊伍 · 點圖看完整裝備</small><div class="photos">'+list.map(card).join('')+'</div>':'<small>這次抽樣沒有對應貼文。</small>')+
 '<div class="row">'+btn('hard',hard?'✓ 高難關卡 · 點此移除':'＋ 加入高難關卡',hard?'on':'')+'</div>'+
 (hard?'<b>我的實戰</b>'+row('res',states,r.result)+'<small>'+(r.result!=null?'已記錄「'+states[r.result]+'」 · 僅此預覽裝置':'僅記在此預覽裝置')+'</small>'+(r.result===2?op('team','卡在哪裡？','用範例水隊試試換位診斷'):''):'')+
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
 const title={home:'我現在該做什麼？',raid:'高難關卡與通關紀錄',detail:'關卡攻略',team:'水隊作戰筆記',grow:'進化前後比較',plan:'今天的三件事',miss:'值得回頭看的關卡',new:'新角色換位試算'}[page]
 const content={home:menu,raid:finder,detail:raid,team,grow,miss,plan:()=>row('tm',['5 分鐘','15 分鐘','30 分鐘'],time)+note(['先確認一支能直接上場的隊伍。','先解決一個卡關原因，別整隊重練。','先挑一關試打，再決定是否投入進化素材。'][time])+[['miss','找一隊已集齊的角色','核對武器，缺關鍵裝備就先停'],['team','挑出最可能的敗因','比較第 3 格的取捨'],['raid','查看同難度通關圖','核對關卡，打過再記結果'],['grow','挑一個養成目標','素材不足就先記下目標']].filter((_,i)=>i!==[3,0,1][time]).map(([k,a,b],i)=>op(k,a,b,i+1)).join(''),new:()=>note('舊水隊若已有減傷卻缺強化，可試著把第 1 格的副攻換成美東美織。')+op('id5985','美東美織 · 查看技能','全隊傷害上限 +75%，代價是少一個攻擊位。')+more('怎麼判斷值得換？','同關比較換人前後三場的回合數。若強化開不出來或回合沒變，就先換回原隊。')+op('team','看示範水隊','第 1 格強化，第 2 格減傷')}[page]()
 d.innerHTML='<header>'+btn(page==='detail'?'backlist':'home',page==='home'?'✦':'‹ 返回')+'攻略參謀　／　預覽'+btn('close','關閉')+'</header><article><h2>'+title+'</h2>'+content+'</article>'
 if(page==='raid')updateList()
 d.scrollTop=0
}
function open(){page='home';render();d.showModal()}
document.addEventListener('click',e=>{if(e.target.closest('[data-coach]'))open()})

d.onclick=e=>{
 const k=e.target.closest('button')?.dataset.m
 if(!k)return
 e.stopPropagation()
 if(k.startsWith('stage')){n=+k.slice(5);atY=d.scrollTop;page='detail';render();return}
 if(k==='backlist'){page='raid';render();d.scrollTop=atY;return}
 if(k.startsWith('filter')){pick=+k.slice(6);updateList();return}
 if(k==='reset'){pick=0;searchText='';d.querySelector('#findStage').value='';updateList();return}
 if(k.startsWith('pic')){
 photoOffset=d.querySelector('.photos').scrollLeft;previousY=d.scrollTop;const id=k.slice(3),u=reports[groups[n]].find(u=>u.endsWith('/'+id))
 d.querySelector('header button').dataset.m='backpic'
 d.querySelector('article').innerHTML='<p>通關裝備 · 點圖返回</p><button class="fullpic" data-m="backpic"><img alt="完整通關圖" referrerpolicy="no-referrer" data-fallback="'+id+'" src="/assets/clear/'+id+'.jpg"></button>'+link(u,'@'+u.split('/')[3]+' · 查看原文 ↗')
 d.scrollTop=0;return
 }
 if(k==='backpic'){render();d.querySelector('.photos').scrollLeft=photoOffset;d.scrollTop=previousY;return}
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
