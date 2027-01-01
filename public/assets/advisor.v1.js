(()=>{const reports=
{"イベントグランバトル_RECHALLENGEオーナメント_メジェド": ["https://x.com/yochin1122/status/2136709248113672376", "https://x.com/hane_zu17/status/2136708242382475771", "https://x.com/Mofumofu_Com/status/2136678330338574780", "https://x.com/A_dabana/status/2136673919990149469", "https://x.com/17sen20030213/status/2136654088372978146", "https://x.com/tanaka_kunyo/status/2136652550980108408", "https://x.com/nananashik/status/2136532073372590568", "https://x.com/syura634/status/2136521573674991880", "https://x.com/ldc_ppj/status/2136502256312979595", "https://x.com/ugxMdZdbeF97153/status/2136491072364953795", "https://x.com/yuyakekoyake022/status/2136470434107511073"], "イベントグランバトル_オーナメント_メジェド": ["https://x.com/mamoru_o_0610/status/2136646384275312916", "https://x.com/sig66_/status/2136495316086235451"], "試練のクエスト_6_プロキオンの試練レベルオーダー113Very_Hardコンテ不可": ["https://x.com/HuncaMunca_ES_r/status/2136732445697523952", "https://x.com/A_dabana/status/2136631002839777696"]};
const d=document.createElement('dialog')
d.id='mentor';d.setAttribute('aria-label','攻略參謀')
document.body.append(d)
const css=document.createElement('style')
css.textContent=`
body:has(#mentor[open]){overflow:hidden}
body [data-coach]{margin:8px 0 0;background:var(--surface)!important;color:var(--text)!important;border:var(--rule);border-radius:var(--radius);min-height:44px;padding:8px 16px;font-weight:700}
#mentor::backdrop{background:var(--surface)}
#mentor{position:fixed;inset:0;margin:auto;padding:0;width:min(510px,100%);max-width:100%;max-height:92dvh;border:var(--rule);border-radius:var(--radius);overflow:auto;overscroll-behavior:contain;color:var(--text);background:var(--surface);font-size:var(--size-16);line-height:1.55;text-align:left;box-shadow:var(--shadow)}
@media(max-width:530px){#mentor{margin:auto auto 0;border-radius:var(--radius) var(--radius) 0 0}}
#mentor *{box-sizing:border-box}
#mentor :is(button,select,a):focus-visible{outline:2px solid var(--text);outline-offset:2px}
#mentor article{padding:0 16px calc(20px + env(safe-area-inset-bottom))}
#mentor header{display:flex;align-items:center;justify-content:space-between;background:var(--surface);color:var(--text);position:sticky;top:0;z-index:3;border-bottom:var(--rule);padding:0 8px;font:700 var(--size-13) var(--font);letter-spacing:2px}
#mentor button,#mentor select,#mentor a{color:var(--text);font:inherit;letter-spacing:0;min-height:44px;padding:8px;border:var(--rule);border-radius:var(--radius);background:var(--surface);cursor:pointer;overflow-wrap:anywhere;box-shadow:var(--shadow)}
#mentor header button{background:none;color:var(--text);border:0;font:var(--size-16) var(--font);min-width:46px}
#mentor h2{font:bold var(--size-24)/1.4 var(--font);color:var(--text);margin:16px 0 8px;border:0;padding:0}
#mentor .option,#mentor select,#mentor a{display:flex;width:100%;align-items:center;gap:16px;margin:8px 0;text-decoration:none;text-align:left;padding:16px}
#mentor .option:after,#mentor a:after{content:'›';margin-left:auto;color:var(--text);font-size:var(--size-20)}
#mentor .option i{display:grid;place-items:center;flex-shrink:0;background:var(--surface);color:var(--text);border-radius:var(--radius);width:35px;height:35px;font:bold var(--size-16) var(--font);outline:1px solid var(--border);outline-offset:-4px}
#mentor small{display:block;font-size:var(--size-13);line-height:1.55;color:var(--text);font-weight:400}
#mentor .call{border-left:var(--rule);padding:8px 12px;background:var(--surface);margin:8px 0;color:var(--text);font-weight:bold}
#mentor .row{display:flex;gap:8px;margin:8px 0}
#mentor .row button{flex:1;padding:8px 0;font-size:var(--size-14)}
#mentor .row .on{background:var(--surface);color:var(--text)}
#mentor .party{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
#mentor .party button{padding:8px 0;font-size:var(--size-13)}
#mentor .ic{--s:min(14vw,60px);display:block;pointer-events:none;margin:3px auto}
#mentor details{border-top:var(--rule);margin-top:16px;padding:8px 0}
#mentor summary{padding:8px 0;color:var(--text);font-weight:700;cursor:pointer}
#mentor p{color:inherit;margin:8px 0}
#mentor a{font-size:var(--size-14);padding:8px 12px}
#mentor .photos{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:8px;padding:8px 0}
#mentor .proof{flex:0 0 89%;scroll-snap-align:start}
#mentor .proof button,#mentor .fullpic{display:block;width:100%;padding:0;overflow:hidden;background:var(--surface);color:var(--text)}
#mentor .proof img{width:100%;aspect-ratio:2.3;object-fit:cover;object-position:50% 47%;display:block}
#mentor .fullpic img{width:100%;display:block}
#mentor .proof a{margin:0 0}
#mentor .findbar{display:flex;gap:8px;margin-bottom:8px}
#mentor .findbar input{flex:1;min-width:0;font-size:var(--size-16);border-radius:var(--radius);border:var(--rule);padding:8px;color:var(--text);background:var(--surface)}
#mentor .findbar input::placeholder{color:var(--text)}
#mentor .stageCard{display:flex;align-items:center;text-align:left;gap:8px;width:100%;margin:8px 0;padding:8px;background:var(--surface);border-color:var(--border)}
#mentor .entry{flex:1;min-width:0;line-height:1.35}
#mentor .entry small{margin-top:0;font-size:var(--size-13)}
#mentor .stageCard em{font:700 var(--size-12) var(--font);color:var(--text);flex:none;border:var(--rule);border-radius:var(--radius);padding:0}
#mentor .sigil{display:grid;place-items:center;flex:none;width:65px;height:65px;border:var(--rule);outline:1px solid var(--border);border-radius:var(--radius);background:var(--surface);overflow:hidden}
#mentor .popular{padding:8px;gap:8px}
#mentor .popular .sigil{width:56px;height:56px;pointer-events:none}
#mentor .popular .sigil img{width:100%;height:100%}
#mentor .popular .sigil .ic{--s:53px}
#mentor .popular .entry{font-size:var(--size-16)}
#mentor .sigil .ic{--s:62px;margin:0}
#mentor .floor{color:var(--text);font:bold var(--size-14) var(--font);text-align:center}
#mentor .stageHero{position:relative;display:flex;align-items:center;justify-content:space-between;min-height:120px;padding:16px 16px;background:var(--surface);border:3px double var(--border);border-radius:var(--radius);color:var(--text);overflow:hidden;margin-bottom:8px}
#mentor .stageHero>div{max-width:62%;z-index:1;line-height:1.45;text-shadow:var(--shadow)}
#mentor .stageHero b{font:700 var(--size-16) var(--font);color:var(--text)}
#mentor .stageHero>img{position:absolute;width:44%;right:-1%;top:50%;transform:translateY(-50%);visibility:hidden}
#mentor .ready>img{visibility:visible}
#mentor .ready .sigil{visibility:hidden}
#mentor .lineup{margin:8px 0}
#mentor .lineup .party{margin:8px 0}
#mentor .lineup .party button{border-radius:var(--radius);font-weight:bold;font-size:var(--size-13);background:var(--surface);color:var(--text);border-color:var(--border);padding:0 0}
#mentor .lineup .party button.st0{color:var(--text);background:var(--surface);border-color:var(--border)}
#mentor .lineup .ic{--s:min(12vw,52px)}
#mentor .fixBox{display:grid;grid-template-columns:36% 1fr;gap:8px;align-items:center;margin-bottom:8px}
#mentor .slice{position:relative;aspect-ratio:225/292;overflow:hidden;border-radius:var(--radius);background:var(--surface)}
#mentor .slice img{position:absolute;width:400%;max-width:none;top:-135%}
#mentor .pickName{display:flex;align-items:center;text-align:left;font-size:var(--size-13);width:100%;gap:8px;padding:0;margin:0 0;line-height:1.2}
#mentor .pickName .ic{--s:38px;margin:0}
#mentor .findbar{margin-top:8px}
#mentor .comparison{border-top:var(--rule);padding:8px 0;margin-top:8px;font-size:var(--size-14)}
#mentor .shapeBox{flex:1;min-width:0;text-align:center;overflow-wrap:anywhere;font-weight:700;display:flex;flex-direction:column;align-items:center;gap:8px}
#mentor .puzzle{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;width:min(100%,126px);margin-top:auto;padding:8px;background:var(--surface);border-radius:var(--radius)}
#mentor .puzzle i{aspect-ratio:1;border-radius:var(--radius)}
#mentor .photos{align-items:flex-start}
#mentor .lineup summary{font-size:var(--size-14)}
#mentor .lineup details{margin-top:8px}
#mentor .lineup{overflow-wrap:anywhere}
#mentor .proof{min-width:0}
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
const menu=()=>op('raid','高難關卡與通關紀錄','官方公告、玩家配隊、我的戰績','Ⅰ')+op('team','幫我配隊或找敗因','依 MP、關卡機制與速刷時機，比較技能推理、實戰改組及數值試算','Ⅱ')+op('grow','誰進化後最有感？','輔助解鎖、素材與進化評分','Ⅲ')+op('plan','今天先做哪三件事？','依照你有的時間安排','Ⅳ')+op('miss','我可能漏打了哪一關？','比對通關隊與持有清單；持有頁可復原誤取消角色、套用已確認的截圖更新','Ⅴ')+op('new','新角色能補哪個位置？','水隊換人前後比較','Ⅵ')
const backup={"2136709248113672376": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-DlbtN_9pgWtiJAzC0IOaDm4YlZXbaKqjMcyWix3S7y4KGEw-Y6RrwgDfM8LKPQ8-yMkr335s9_tWEHk39_sF4Axo4Q8H-SuDSg2NGbQM0kZl6Uq4Ute82I3wqXJzfabeWG3JnWrsCZaScgm9NFs2_g==", "2136708242382475771": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-qapwDg45b8oUYR4RriB1GS9QQzrFfzI1bWPZ3g77yLramdDTZ9NF8c2PkcmP5ye9lTz9PYnpKZnPIZihQ-q62fcLUzfYRdhWYk-3RQZsSTkL7oDscdtcRYPor4jGZJPiFoVKpTY8WSf_cLdL4wQDRQ==", "2136678330338574780": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-dNk_mr5mYgYC9SRIg3JzylC5poCc5cGqgPs_8lKFW3mcCqnlqzYJglqotbH62dkoXVRT_u7QYZWGMMxfIVlOoYzB2Vp4YLju-sa9bo_YuzAdtcU2yQ9ZFdJjUhOMjBocXWTEVOBNpxyFog7ENAcwOw==", "2136673919990149469": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-tuwAV5Rxq_8m91F1_YNs2Y7wSj3QsT-zBpekd_KsKyuvLJO9mX3mQpRKMD6Amse6LB17lYB3DQhJMjF3Utb3emp1lpI41aCum5bfOkXXZiQNkxrqMOEcYkrweNlpT4fXyTVdp9k15DqqgtYOotDbCQ==", "2136654088372978146": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-oOgPlCLMWNOGU_KU6Iiu4yc1X8DmOWTQzn_Koy0BUMo0LhCGSNHH8WQiALLxDG3eECnI180qBYAwPP8U0eFtV9XK5ZOx4tJCoUh2VjlVOgajRHPNdwYiKoHwIw6Z3bBFtHA35_hxTwJ9zTX6qBo48A==", "2136652550980108408": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-kTwYO36mLl4s5aTwInrIuV-7qeQAjfAyfQ3UXFotuBKvVIce6Wd0Xx-wbdPcsDsSanfd7uSm6q0VDatkzyTgeqorEwqTyJGrSUGyD32tI_TjsxxAyxkDxh9wWhMSwriW2frHywRDxX1jHRWtiDmmWw==", "2136532073372590568": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-1DwdHmrFDviahn_wFR1kwH4-P3HaoLzosgC9g1vvGnraGhkXfkE5v2bddyfkqp8lA1N5WnGD-WRGE-841fQUcycEYvZQOmwGZ54zW7L8a0HGLes1lnYZ_L-ExhEXdQSYevJixyX6jzyDCQluCCdVZA==", "2136521573674991880": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-nILO743f7UE2xRv8-O3zVaC_UZt4q4aN9i_JB3r6PwJVfRZOSpLO__gpiVbvSd98tSwJpslKPRrkL7NdYofueQuHbLOtf0I6SFbCBPXYvOQaKEFqO-J90n72hLMtjWf_YNoaOktObSec7tYQkG8Lqw==", "2136502256312979595": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-pjFJu1f3EDdOB1r1f4RUlHOcbVZpOmswWPmg01ySQUdWiqBn4JUbLIBVxnOkq3jl3yS95Vo8_bk_zumlxVC1t_iFFqkFvez5tduPvyAgiS188zNDSGuzy20cCLvgXVpHx7pag6Ud2xBNbQCYToEkNg==", "2136491072364953795": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-oRCNmSVf9qbH02DaxTaHGpf4M0Ongi81jeP8DvF6UC5k4GuHpnUlhLOnVzPAOQkA74DZ1Me8ejY0Xau_iZl8QDcdR2QcuEsvVbSsAQ-L-FHTecQMtVWiR7g-s9QVj-J37Jm2KIlPx0LYUOKmypZkJQ==", "2136470434107511073": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-s-RvvQT-lu61fWc1AG7-2IBxXwZxNGIjSTyeHi9E12NPks8JYvrZYCp2N-ByRP8ajwhn30iASJfo8rVWvyc63Tnnzd-5owzqgQtO83Gk0jH9iUwykSo8IT-Nt8419FV0NMZK_4ke6bGh9--5JnEAbw==", "2136646384275312916": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-2hfpkGFpJi1YqteHL0PvlqqDLsuSW3PMtS4c7vlGsAfdtyubp-RgV4Ryx7dAI6WoMbCVdU_-YUXfZFNDP0Q4G0exUey_t8RbWqruYPC51EG2gzreQX4MdWWul3ankcwBLGACN5WGTWvdWQvulQGG7A==", "2136495316086235451": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-O1V_T-wpVgKIvaBuf_4hlqbFdS6uPq2oOmDRizVCoJKqqH_uU9XfwsuoQHszgKeqAE6Ajuhpo7FO3_Ft2N5fFC50waT2EZGHhEmkjvhiNyJb4AKRtV1PWz5lQC8CUNbjZIBNAnBWOjyh-yimPI12uQ==", "2136732445697523952": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-AAuOvujuS9VVB1FzwUqwUt6EmDEW94qFXGgmcTnfwQv4dPQcfpXOpehzd5122AzsX0dh7iJr9Le80bzfbbwbM4LM2CjgztoNnrSdfj345Px5EECZHtJte_3UdCsYe9GmKgbj14ZtwdZSW2v6i8IYkQ==", "2136631002839777696": "https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-_vldAseEW0NEaZYFJhgVE6UFjxRDfudsZHAK-vHIE8IKnXMbSb8nyNT4za9sPhYs4MVX8JZ1X7Lw0OKIz8qIzsv0-jffRVeN-Z3wG4wfBBNEQJZPnDg7JG5uGa8mz933KS02gUgG9tqumtcBSWLftw=="}
const examples={"2136709248113672376": {"m": ["5903", "5913", "5826", "5816"], "a": ["5781", "5721", "5760", "5518"], "w": ["978", "965", "545", "365", "985", "514"], "near": [["5903", "5673", "5834"], ["5913", "5928", "5843"], ["5826", "5816", "5838"], ["5816", "5936", "5569"]]}, "2136708242382475771": {"m": ["5826", "5936", "5569", "5816"], "a": ["5721", "5781", "5760", "5518"], "w": ["796", "938", "79", "923", "794", "743", "514"], "near": [["5826", "5816", "5838"], ["5936", "5659", "5843"], ["5569", "5936", "5816"], ["5816", "5936", "5569"]]}, "2136678330338574780": {"m": ["5826", "5659", "5559", "5816"], "a": [null, "5518", null, "5626"], "w": ["633", "925", "938", "680", "838", "365", "514"], "near": [["5826", "5816", "5838"], ["5659", "5834", "5843"], ["5559", "5826", "5702"], ["5816", "5936", "5569"]]}, "2136673919990149469": {"m": ["5984", "5928", "5904", "5826"], "a": ["5781", "5721", "5589", "5518"], "w": ["923", "925", "79", "838", "514", "846", "365", "938"], "near": [["5984", "5263", "5843"], ["5928", "5913", "5263"], ["5904", "5936", "5838"], ["5826", "5816", "5838"]]}, "2136654088372978146": {"m": ["5903", "5843", "5826", "5816"], "a": ["5781", "5760", "5721", "5723"], "w": ["796", "755", "79", "633", "514"], "near": [["5903", "5834", "5673"], ["5843", "5659", "5928"], ["5826", "5816", "5838"], ["5816", "5936", "5569"]]}, "2136652550980108408": {"m": ["5913", "5928", "5905", "5826"], "a": ["5721", "5984", "5781", "5687"], "w": ["2", "922", "985", null, "947", "965", "950", "938"], "near": [["5913", "5928", "5926"], ["5928", "5913", "5826"], ["5905", "5936", "5904"], ["5826", "5816", "5838"]]}, "2136532073372590568": {"m": ["5903", "5913", "5936", "5816"], "a": ["k5081", "5721", "5781", "5518"], "w": ["79", "925", "978", "796", "695", "938", "846"], "near": [["5903", "5673", "5834"], ["5913", "5928", "5263"], ["5936", "5905", "5904"], ["5816", "5826", "5838"]]}, "2136521573674991880": {"m": ["5838", "5928", "5826", "5816"], "a": ["5694", "5721", "5760", "5518"], "w": ["877", "853", "794", "838", "796", "365", "514"], "near": [["5838", "5826", "5904"], ["5928", "5913", "5843"], ["5826", "5816", "5838"], ["5816", "5936", "5569"]]}, "2136502256312979595": {"m": ["5838", "5905", "5816", "5826"], "a": [null, "5694", "5518", "5721"], "w": ["545", "838", "514", "902"], "near": [["5838", "5826", "5816"], ["5905", "5936", "5673"], ["5816", "5904", "5936"], ["5826", "5816", "5838"]]}, "2136491072364953795": {"m": ["5263", "5984", "5904", "5700"], "a": ["4870", "5761", "5760", "5580"], "w": ["978", "902", "12", "563", "408", "938", "298"], "near": [["5263", "5913", "5838"], ["5984", "5659", "5843"], ["5904", "5936", "5838"], ["5700", "5816", "5936"]]}, "2136470434107511073": {"m": ["5816", "5559", "5659", "5904"], "a": ["5694", "k5081", "5760", "5518"], "w": ["514", "978", "633", "545", "365", "997", "1007"], "near": [["5816", "5834", "5659"], ["5559", "5919", "5826"], ["5659", "5843", "5936"], ["5904", "5838", "5826"]]}, "2136646384275312916": {"m": ["5838", "5837", "5659", "5826"], "a": ["4601", null, null, null], "w": ["848", "853", "900", "365", "689", "633", "298"], "near": [["5838", "5904", "5826"], ["5837", "5936", "5569"], ["5659", "5843", "5838"], ["5826", "5816", "5838"]]}, "2136495316086235451": {"m": ["5834", "5838", "5826", "5816"], "a": [], "w": [], "near": [["5834", "5673", "5903"], ["5838", "5843", "5659"], ["5826", "5816", "5838"], ["5816", "5936", "5569"]]}, "2136732445697523952": {"m": ["5752", "5702", "5673", "5727"], "a": ["5518", null, "5222", null], "w": ["545", "772", "729", "475", "835", "934", "937"], "near": [["5752", "5834", "5659"], ["5702", "5559", "5263"], ["5673", "5834", "5903"], ["5727", "5834", "5673"]]}, "2136631002839777696": {"m": ["5919", "5988", "5987", "5926"], "a": ["5781", "5721", "5518", "5588"], "w": ["572", "772", "78", "545", "824", "845", "937"], "near": [["5919", "5936", "5673"], ["5988", "5913", "5263"], ["5987", "5673", "5263"], ["5926", "5913", "5928"]]}},patterns={"5752": "000000030000333333030000000000", "4387": "000000404040404040404040000000", "5838": "004000044400004000044400004000", "5659": "004000044400004000044400004000", "5244": "033300033300003000003000003000", "5263": "004000044400044400004000004000", "1210": "000000333330000000333330000000", "5843": "004000044400004000044400004000", "4385": "002000002000222220002000002000", "5904": "004000044400044400004000004000", "3173": "004000044400044400004000000000", "5073": "004000044400004000044400004000", "4384": "000000011100011100011100000000", "5816": "000000040400040400040400000000", "3918": "004000004000044400004000004000", "3014": "004000044400004000004000004000", "5455": "066600066600006000006000006000", "5385": "055500055500005000005000005000", "4406": "044400044400004000004000004000", "5559": "000000000000044400000000000000", "2993": "000000022220000000022220000000", "5761": "001000011100011100001000001000", "4231": "004000044400004000044400004000", "5569": "004000044400004000044400004000", "4386": "000000303030303030303030000000", "5522": "003000033300003000003000003000", "5928": "004000044400044400004000004000", "5988": "003000033300003000003000003000", "4388": "055500005000055500005000005000", "1243": "000000044400040400044400000000", "5608": "000000040000444444040000000000", "3066": "033300000000000000000000033300", "5826": "004000044400004000044400004000", "5727": "033300033300003000003000003000", "5913": "004000044400044400004000004000", "5702": "000000030000333333030000000000", "564": "000000030030333333030030000000", "2485": "222220222220222220222220000000", "5456": "000000010000111111010000000000", "5837": "004000044400004000044400004000", "2280": "033300003000003000003000003000", "5241": "033300033300003000003000003000", "5936": "004000044400044400004000004000", "5673": "000000030000333333030000000000", "5404": "004000044400004000004000004000", "567": "000000444440040400444440000000", "4296": "000000400004400004400004000000", "5905": "004000044400044400004000004000", "5984": "004000044400004000044400004000", "570": "000000555550505050555550000000", "5834": "004000044400004000044400004000", "5919": "003000033300003000033300003000", "5700": "044400044400004000004000004000", "5703": "000000030000333333030000000000", "2877": "000000404040404040404040000000", "558": "011100100010100010100010011100", "5926": "003000033300003000033300003000", "3588": "004000004000044400004000004000", "5989": "003000033300003000003000003000", "5847": "005000055500005000055500005000", "5987": "003000033300003000003000003000", "5903": "004000044400044400004000004000"}
let corrections={},slotKey='',slotIndex=0,origin=0
try{corrections=JSON.parse(localStorage.getItem('mentor.edits1'))||{}}catch{}
const members=k=>examples[k].m.map((id,i)=>corrections[k+':'+i]??id)
function state(id){
 const c=CM[id]
 if(!c)return 4
 if(!c.o)return 3
 if(String(c.o)===String(id))return 0
 const now=c.f.find(x=>x[0]===c.o),goal=c.f.find(x=>x[0]===id)
 return now&&goal&&now[3]<goal[3]?1:2
}
function cost(k){
 if(!examples[k])return 9999
 const a=members(k).map(state)
 return (a.includes(4)?1000:0)+a.filter(x=>x>0).length*10+a.reduce((x,y)=>x+y,0)
}
function equipment(k){
 const {w,a}=examples[k],missing=w.filter(i=>i&&W[i]&&!W[i].o).map(i=>W[i].n)
 const aids=a.filter(i=>i&&!DB.MYS.some(x=>x.i===i)).map(i=>DB.SUP.find(x=>x.i===i)?.n||N(i))
 const unknown=w.filter(i=>!W[i]).length+a.filter(i=>!i).length
 return !w.length&&!a.length?'<small>圖中未顯示武器或輔助</small>':more('缺武器 '+missing.length+' · 缺輔助 '+aids.length+' · 待辨識 '+unknown,
 ['武器','輔助'].map((v,i)=>'<p>'+v+'未標持有<br>'+esc((i?aids:missing).join('、')||'無')+'</p>').join('')+'<small>依持有標記比對，未核對武器等級、數量、能力卡與寶石。</small>')
}
function lineup(k){
 const a=members(k),count=a.filter(x=>state(x)===0).length
 return '<div class="lineup"><b>'+(a.includes('?')?'辨識待確認':count===4?'角色齊全':count+' / 4 隻符合')+'</b><div class="party">'+a.map((x,i)=>btn('check'+k+':'+i,(x==='?'?'？':mi(x))+['已持有','需進化','異型態','缺角','待確認'][state(x)],'st'+state(x))).join('')+'</div><small>點頭像看替代角或修正辨識</small>'+equipment(k)
}
function shape(i){
 const p=patterns[i]
 return '<div class="shapeBox">'+mi(i)+esc(N(i))+(p?'<div class="puzzle">'+[...p].map(x=>'<i style="background:'+['var(--surface)','var(--surface)','var(--surface)','var(--surface)','var(--surface)','var(--surface)','var(--surface)'][x]+'"></i>').join('')+'</div>':'<small>形狀待確認</small>')+'</div>'
}
function mask(i){
 const points=[...(patterns[i]||'')].flatMap((x,j)=>x==='0'?[]:[[j%6,Math.floor(j/6),x]])
 const x=Math.min(...points.map(p=>p[0])),y=Math.min(...points.map(p=>p[1]))
 return points.map(([a,b,c])=>[a-x,b-y,c].join(',')).join('|')
}
const exact=(a,b)=>mask(a)&&mask(a)===mask(b)
function recommend(id){
 const c=CM[id],m=members(slotKey)
 if(!c)return note('先確認角色，再比對替代方案。')
 const common=j=>c.tg.filter(t=>CM[j].tg.includes(t))
 const score=j=>common(j).length/(new Set(c.tg.concat(CM[j].tg)).size||1)
 const choices=DB.CH.filter(x=>x.o&&x.a===c.a&&x.b!==c.b&&!m.some(j=>CM[j]?.b===x.b)&&x.tg.length).map(x=>x.o).filter(j=>score(j)>0).sort((a,b)=>score(b)-score(a)||Number(!!exact(id,b))-Number(!!exact(id,a)))
 const available=choices.filter(j=>patterns[j]).slice(0,3)
 for(const j of choices)if(available.length<3&&!available.includes(j))available.push(j)
 const upgrades=DB.CH.filter(x=>x.o&&x.a===c.a&&x.b!==c.b&&!m.some(j=>CM[j]?.b===x.b)).flatMap(x=>x.f.map(f=>f[0])).filter(j=>state(j)===1&&score(j)>0).sort((a,b)=>score(b)-score(a)).slice(0,2)
 function compare(j){
  const matches=m.flatMap((x,i)=>i!==slotIndex&&exact(x,j)?[i+1]:[])
  const gap=c.tg.filter(t=>!common(j).includes(t))
  return '<div class="comparison"><div class="row">'+shape(id)+shape(j)+'</div><b>'+esc(common(j).join('、'))+'</b> 功能相近<br>'+(gap.length?'未確認能補上 '+esc(gap.join('、')):'技能倍率與發動限制仍要核對')+note((exact(id,j)?'原角與候選同色同形。':'')+(matches.length?'可與第 '+matches.join('、')+' 格共用第 3 技珠形，其餘待確認。':'與隊友能否同時發動待確認。'))+btn('id'+j,'看候選技能 ›')+'</div>'
 }
 const other=reports[groups[n]].filter(u=>u.split('/').pop()!==slotKey&&!cost(u.split('/').pop()))
 return (state(id)===1?note('已持有較早型態，先查能否進化成原角。'):'')+(other.length?btn('another'+other[0].split('/').pop(),'查看另一隊角色齊全的通關圖 ›'): '<small>同關其他通關圖暫無四隻都齊的隊伍。</small>')+
 '<h2>持有替代候選</h2><small>同屬性、功能相近，優先列有圖形的角色。左為原角，右為候選，均顯示第 3 技。功能標籤可能涵蓋其他型態，尚未驗證能否通關。</small>'+
 (available.map(compare).join('')||note('目前沒有可比較的候選。'))+
 (upgrades.length?more('進化後再考慮 · '+upgrades.length,upgrades.map(compare).join('')):'')
}
function matchOption(x){
 return btn('use'+x,mi(x)+'<span>'+esc(N(x))+'<small>No.'+x+'</small></span>','pickName')
}
function inspectSlot(){
 const x=members(slotKey)[slotIndex],sample=examples[slotKey]
 d.querySelector('header button').dataset.m='returnTeam'
 d.querySelector('article').innerHTML='<h2>第 '+(slotIndex+1)+' 格 · '+(x==='?'?'待確認':esc(N(x)))+'</h2><div class="fixBox"><div class="slice"><img alt="原圖第 '+(slotIndex+1)+' 格" src="/assets/clear/'+slotKey+'.jpg" style="left:-'+slotIndex*100+'%"></div><div>'+sample.near[slotIndex].map(matchOption).join('')+'</div></div><small>左為通關原圖，右為樣本內相似的 3 隻。點選即可修正。</small><div class="findbar"><input id="queryUnit" type="search" placeholder="搜尋角色名稱或編號" aria-label="搜尋角色名稱或編號">'+btn('unknown','待確認')+'</div><div id="unitMatches"></div>'+btn('restore','還原這一格')+recommend(x)
 d.scrollTop=0
}
function returnTeam(key=slotKey){
 render()
 const el=d.querySelector('[data-m="pic'+key+'"]').closest('.proof')
 d.querySelector('.photos').scrollLeft=el.offsetLeft-el.parentElement.firstElementChild.offsetLeft
 d.scrollTop=origin
}
function revise(value){
 const key=slotKey+':'+slotIndex
 if(value&&value!=='?'&&members(slotKey).some((a,i)=>i!==slotIndex&&CM[a]?.b===CM[value]?.b)){alert('這隻角色已在其他格，請再核對原圖。');return}
 if(value)corrections[key]=value
 else delete corrections[key]
 try{localStorage.setItem('mentor.edits1',JSON.stringify(corrections))}catch{alert('這次修正只保留到重新整理。')}
 returnTeam()
}
function card(u){
 const id=u.split('/').pop()
 const image='/assets/clear/'+id;
 return '<section class="proof"><button data-m="pic'+id+'"><img loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fallback="'+id+'" src="'+image+'.webp" srcset="'+image+'.webp 1x, '+image+'.jpg 2x" alt="通關隊伍 · 點開看完整裝備"></button>'+(examples[id]?lineup(id):'<small>玩家通關圖 · 角色與裝備待辨識</small>')+link(u,'@'+u.split('/')[3]+(u.includes('yochin1122')?'　03:44.56':'')+' ↗')+'</section>'
}
d.addEventListener('error',e=>{
 const img=e.target
 if(img.matches('.stageHero>img')){img.remove();return}
 if(!img.matches('.proof img,.fullpic img'))return
 if(img.hasAttribute('srcset')&&img.currentSrc.endsWith('.jpg')){img.removeAttribute('srcset');return}
 img.removeAttribute('srcset')
 if(backup[img.dataset?.fallback]){const id=img.dataset.fallback;delete img.dataset.fallback;img.src=backup[id]}
 else if(img.tagName==='IMG'&&img.closest('button'))img.closest('button').textContent='圖片無法載入，請點下方原文'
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
// Share the same aliases and difficulty labels with the global search.
const stageIndex=catalog.filter(x=>x.s).map(x=>({s:x.full,index:DB.SG.indexOf(x.s),match:x.match}))
window.elestStageMatches=raw=>{
 const parts=raw.trim().split(/\s+/).map(norm).filter(Boolean)
 return parts.length?stageIndex.filter(x=>parts.every(q=>x.match.includes(q))).sort((a,b)=>Number(b.s===raw)-Number(a.s===raw)):[]
}
const scoreEvent='美東美織 · 水屬傷害賽'
function appendStage(key,tag,news){
 const i=stages.length
 stages.push(key)
 groups[i]=tag||'empty-'+i
 const id=key===scoreEvent?'5985':null
 catalog.push({key,i,id,s:null,title:key,full:key,level:news?'官方公告 · 難度待核對':id?'5 回合 · 水屬':'玩家投稿 · 待核對',count:0,news,match:norm(key+(id?' 傷害比賽 活動':' '))})
 return i
}
const scoreIdx=appendStage(scoreEvent)
const rowKey=t=>t.normalize('NFKC').replace(/[\s_]/g,'').toLowerCase()
for(const x of catalog)if(!groups[x.i])groups[x.i]='stage-'+x.i
const sourceMap=new Map(catalog.map(x=>[rowKey(x.full),x.i]))
groups.slice(0,3).forEach((g,i)=>sourceMap.set(rowKey(g),i))
async function refreshFeed(){
 try{
 const r=await fetch('/assets/raid-feed.json',{cache:'no-store'})
 if(!r.ok)throw Error(r.status)
 const data=await r.json()
 for(const {url,tag} of Object.values(data.posts)){
  if(!/^https:\/\/x\.com\/\w+\/status\/\d{18,20}$/.test(url)||typeof tag!=='string')continue
  const key=rowKey(tag)
  let i=sourceMap.get(key)
  if(i==null){i=appendStage(tag.replaceAll('_',' '),'user-'+key);sourceMap.set(key,i)}
  const list=reports[groups[i]]??=[]
  if(!list.includes(url))list.push(url)
  catalog[i].count=list.length
  catalog[i].match+=norm('通關圖')
 }
 for(const news of data.announcements||[]){
  if(!/^https:\/\/x\.com\/elementalstory\/status\/\d+$/.test(news.url)||!news.title||['2135676570807443775','2136387725490290799'].includes(news.url.split('/').pop()))continue
  if(!catalog.some(x=>x.news?.url===news.url))appendStage(news.title+' · '+news.date,null,news)
 }
 if(d.open&&page==='detail'&&d.querySelector('[data-m=build]')&&!d.scrollTop&&!d.querySelector('details[open]'))render()
 if(d.open&&page==='raid'&&d.querySelector('#found'))updateList()
 }catch(e){console.warn('使用內建通關紀錄',e)}
}
function configFor(x){
 const el=document.createElement('div')
 if(x.s)el.innerHTML=uxStageBody(x.s)
 const v=el.querySelector('[data-sg]')?.dataset||{}
 const score=x.i===scoreIdx
 const boss=score?2:x.i<2?5:x.i===2?2:knownStageBoss(x.full)
 const a=score?3:x.i<2?4:+(v.sg||0)
 const split=t=>(t||'').split(',').filter(Boolean)
 return {...freshBattle(),mp:0,mpStage:score||x.i<2?1:Battle.infer(x.full,x.s?.g),a,boss,lv:+v.sl||lvS(x.full)||0,bsp:0,rc:new Set(),rx:new Set(split(v.sx).map(Number)),bc:new Set(split(v.sb)),ck:split(v.sk).map(Number),mix:score||x.i<2?1:+(v.sp||0),m:0,aid:null,all:0,ownedMax:0,pure:0,pin:split(v.si).filter(i=>String(CM[i]?.o)===i),out:[],msg:'',res:null,rt:0}
}
function stageControls(x){
 const o=configFor(x)
 const info=[o.a?AT[o.a]+'隊':'全屬性試算',o.boss?'對'+AT[o.boss]+'屬':'',o.lv?'Lv.'+o.lv:'',o.bc.size?o.bc.size+' 項機制':'機制待確認'].filter(Boolean).join(' · ')
 return '<div class="row">'+btn('build','用我的角色配這一關 ›','on')+'</div><small>'+esc(info)+' · '+Battle.label(o.mpStage)+' · 僅使用已持有角色</small>'+
 (x.i===scoreIdx?note('水屬 · 5 回合 AUTO，已核對 8 場。相同四人會附實測條件，預設純火力，實測資料另列，傷害賽不扣生存分。花楓先於シャルルナ碰珠時，指定木隊另計首回實測值與 EX 追擊，五回合成績分開顯示。這組四人隊第 4 格單裝時，泳裝布莉姬特 +11.54%，猫又むらゆき +3.15%。換隊後會依宿主、出手時機與剩餘 EX 次數重算。可在「盤面與武器條件」調整隊首同屬珠數與武器被動，單輪估算未含 MP 累積和武器追加攻擊。'):'')+
 (x.news?link(x.news.url,'官方公告 ↗'):'')
}
function buildForStage(){
 if(AQ.run){alert('上一隊仍在計算，請稍後再試。');return}
 const x=catalog[n],config=configFor(x)
 Object.assign(AQ,config,{stageLabel:x.full||x.key,scoreTrial:n===scoreIdx})
 applyStageGoal(AQ)
 d.close()
 setTab(6,'')
 aRun()
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-return-stage]')){page='detail';render();d.showModal()}
 if(e.target.closest('[data-open-raid]')){page='raid';render();d.showModal()}
})
refreshFeed()
document.addEventListener('click',e=>{
 if(!e.target.closest('[data-clear-stage]')||AQ.run)return
 Object.assign(AQ,configFor({i:999999,full:''}),{stageLabel:'',scoreTrial:false})
 aRe()
})

const isHard=x=>book[x.key]?.hard??(x.i===0||x.i===scoreIdx||!!x.news||/次元|深淵|災厄|★7|第[567]層|Very Hard|RE:?CHALLENGE|チャレンジ|ダメージランキング|スコアアタック|グランバトル.*EX|試練.*(?:Hard|Extra)/i.test(x.full+(x.s?.g||'')))
function badge(x){
 return '<span class="sigil">'+(x.id?mi(x.id,false):'<span class="floor">關卡<br>'+esc(x.level)+'</span>')+'</span>'
}
function finder(){
 return '<div class="findbar"><input type="search" id="findStage" autocomplete="off" aria-label="搜尋關卡" placeholder="搜尋關卡、頭目、樓層或難度" value="'+esc(searchText)+'">'+btn('reset','清除')+'</div><small>試搜「梅傑德」、「プロキオン」、「7層」或「VH」</small><div id="found"></div>'
}
function updateList(){
 const parts=searchText.trim().split(/\s+/).map(norm)
 const matches=catalog.filter(x=>parts.every(q=>x.match.includes(q)||(isHard(x)&&'高難'.includes(q))))
 matches.sort((a,b)=>Number(!!b.count)-Number(!!a.count)||Number(b.i===scoreIdx)-Number(a.i===scoreIdx))
 const sets=[matches,matches.filter(isHard),matches.filter(x=>x.count)]
 d.querySelector('#found').innerHTML=row('filter',['全部','高難','有通關圖'].map((s,i)=>s+' '+sets[i].length),pick)+
 (sets[pick].map(x=>btn('stage'+x.i,badge(x)+'<span class="entry"><b>'+esc(x.title)+'</b><small>'+esc([x.level||x.s?.g||'一般',x.count?x.count+' 張通關圖':(x.s?.n||0)+' 筆紀錄'].join('　·　'))+'</small></span>'+(isHard(x)?'<em>高難</em>':'')+'<span>›</span>','stageCard')).join('')||note(matches.length?'其他分類有結果，切換「全部」看看。':'查無關卡，試試更短的日文關名或樓層。')+btn('reset','顯示全部'))
}
function banner(x){
 return '<div class="stageHero"><div><b>'+esc(x.title)+'</b><div>'+esc(x.level||x.s?.g||'')+'</div></div>'+badge(x)+(x.id?'<img decoding="async" referrerpolicy="no-referrer" alt="'+esc(x.title)+' 頭目立繪" src="'+RI+'QuestMonster/monster_'+x.id+'.png">':'')+'</div><small>'+esc(x.full)+'</small>'
}
d.addEventListener('load',e=>{if(e.target.matches('.stageHero>img'))e.target.parentElement.classList.add('ready')},true)
d.oninput=e=>{
 if(e.target.id==='queryUnit'){
 const q=norm(e.target.value.replace(/^#/,''))
 d.querySelector('#unitMatches').innerHTML=q?Object.keys(CM).filter(j=>j===q||norm(N(j)).includes(q)).slice(0,12).map(matchOption).join('')||'<small>沒有符合的角色</small>':''
 return
 }
 if(e.target.id==='findStage'){searchText=e.target.value;updateList()}}
d.addEventListener('keydown',e=>{if(e.target.id==='queryUnit')e.stopPropagation();if(e.target.id==='findStage'){e.stopPropagation();if(e.key==='Enter'&&!e.isComposing){e.target.blur();const cards=d.querySelectorAll('.stageCard');if(cards.length===1)cards[0].click()}}})
function raid(){
 const key=stages[n],s=catalog[n].s
 const r=book[key]||{},hard=isHard(catalog[n])
 const list=[...(reports[groups[n]]||[])].sort((a,b)=>cost(a.split('/').pop())-cost(b.split('/').pop()))
 return banner(catalog[n])+stageControls(catalog[n])+
 (n<3?note(['官方確認新增高難版。玩家以 RE:CHALLENGE 標記，對應關係待核對。','這是復刻一般版，通關隊與高難版分開看。','先看攻擊手等級。官方說明等級會改變最終傷害。'][n])+link('https://x.com/elementalstory/status/'+(n===2?'2135676570807443775':'2136387725490290799'),'官方公告 ↗'):'')+
 (list.length?'<p><b>玩家通關分享 · '+list.length+' 則</b></p><small>已核對的隊伍優先 · 依角色準備成本排序，未驗證通關。</small>'+'<small>左右滑動比較隊伍 · 點圖看完整裝備</small><div class="photos">'+list.map(card).join('')+'</div>':'<small>尚未取得這個難度的通關圖。</small>')+
 '<div class="row">'+btn('hard',hard?'✓ 高難關卡 · 點此移除':'＋ 加入高難關卡',hard?'on':'')+'</div>'+
 (hard?'<b>我的實戰</b>'+row('res',states,r.result)+'<small>'+(r.result!=null?'已記錄「'+states[r.result]+'」 · 僅此裝置':'僅記在此裝置')+'</small>'+(r.result===2?op('team','卡在哪裡？','用範例水隊試試換位診斷'):''):'')+
 (s?more('站內紀錄常見角色',s.u.slice(0,4).map(([i,c])=>btn('id'+i,badge({id:i})+'<span class="entry"><b>'+esc(N(i))+'</b><small>'+c+' 次 · '+(CM[i]?.o?'持有':'未標持有')+'</small></span>','option popular')).join('')):'<small>站內尚無完整關卡資料，敵方數值與掉落待補。</small>')
}
function team(){
 const team=ids.slice();if(speed)team[2]=fast
 return btn('myfarm','配速刷隊 · 比較傷害與報酬')+'<small>依持有型態深搜；比較已核對估傷與報酬，也保留未知倍率的機制候選，未實測通關或計時</small>'+row('sp',labels,speed)+note(speed?'第 3 格改用技 2 貫通，須對上形狀，會失去復活。':'先留第 3 格復活解異常，讓第 2 格負責減傷。')+
 '<div class="party">'+team.map((x,i)=>btn('id'+x,mi(x)+(i+1)+' '+['強化','減傷',speed?'技 2 貫通':'復活','連鎖'][i])).join('')+'</div>'+
 more('看角色與換人代價',team.map((x,i)=>(i+1)+' · '+esc(N(x))+(CM[x]?.o?'':'（未持有）')).join('<br>')+'<p>復讐のクリームヒルト登場削血會影響非水隊友，關卡效果會降低，技 2 自動施放限競技場。</p>')+
 note('ゲフィオン技 3 在無 MP 關卡只施放 1 次，水 MP 每 1 點追加 1 次，最多追加 39 次。消除 30 顆水珠才有 6 倍威力。美東美織技 3 追加強化另需 20 水 MP。ゲフィオン技 3 的基礎倍率和美東美織技 3 的強化量仍待查，兩項都未計入估傷。')+'<b>你卡在哪一步？</b>'+row('why',fail,reason)+(reason<0?'':note([speed?'先把第 3 格換回ルリエール。若整隊被秒，復活也救不了，先查開場減傷。':'先查第 2 格能否在敵人出手前減傷。來不及就換成開場自動減傷角。',speed?'第 1 格先確認強化有發動。已達傷害上限再換提高上限的角色。':'遇到減傷或次數盾，先把第 3 格換成貫通角，再比較傷害。','先檢查第 4 格的技能形狀。水珠不夠就改放轉水角，若被封技則先解封。'][reason]))
}
function grow(){
 const a=DB.CH.filter(c=>c.o).map(c=>[c,c.f.find(x=>x[0]===c.o),c.f.reduce((x,y)=>x[2]>=y[2]?x:y)]).filter(([,f,g])=>f?.[2]&&g[2]>f[2]).sort((x,y)=>y[2][2]-y[1][2]-x[2][2]+x[1][2])
 return assistTraining('full')+note('先查分差最大的角色，確認能解鎖再投入素材。')+'<small>依持有型態比較最高分，估分以「估」標示。未核對素材庫存。</small>'+a.slice(0,6).map(([c,f,g])=>op('id'+c.b,esc(f[1]),'目前 '+uxGrade(f[2])+' '+f[2]+(f[4]?'':' 估')+' → '+(g[3]===4?'真究極':g[3]===3?'究極':'進化')+' '+uxGrade(g[2])+' '+g[2]+(g[4]?'':' 估'))).join('')
}
function miss(){
 const a=DB.T.filter(x=>x.m.length===4&&x.m.every(i=>CM[i]?.o))
 return note('先看四名角色都持有的通關隊，再確認武器與型態。')+'<small>沒有遊戲通關進度，無法判斷是否已打過或仍開放。</small>'+(a.slice(0,6).map(x=>more(esc(x.s),x.m.map(i=>esc(N(i))).join('、')+(/^https:\/\//.test(x.u)?link(esc(x.u),'查看來源 ↗'):''))).join('')||op('raid','暫無四人齊全的紀錄','改查各關常見角色'))
}
function render(){
 const title={home:'我現在該做什麼？',raid:'高難關卡與通關紀錄',detail:'關卡攻略',team:'水隊作戰筆記',grow:'進化前後比較',plan:'今天的三件事',miss:'值得回頭看的關卡',new:'新角色換位試算'}[page]
 const content={home:menu,raid:finder,detail:raid,team,grow,miss,plan:()=>row('tm',['5 分鐘','15 分鐘','30 分鐘'],time)+note(['先確認一支能直接上場的隊伍。','先解決一個卡關原因，別整隊重練。','先挑一關試打，再決定是否投入進化素材。'][time])+[['miss','找一隊已集齊的角色','核對武器，缺關鍵裝備就先停'],['team','挑出最可能的敗因','比較第 3 格的取捨'],['raid','查看同難度通關圖','核對關卡，打過再記結果'],['grow','挑一個養成目標','素材不足就先記下目標']].filter((_,i)=>i!==[3,0,1][time]).map(([k,a,b],i)=>op(k,a,b,i+1)).join(''),new:()=>note('舊水隊若已有減傷卻缺強化，可試著把第 1 格的副攻換成美東美織。')+op('id5985','美東美織 · 查看技能','全隊傷害上限 +75%，代價是少一個攻擊位。')+more('怎麼判斷值得換？','同關比較換人前後三場的回合數。若強化開不出來或回合沒變，就先換回原隊。')+op('team','看示範水隊','第 1 格強化，第 2 格減傷')}[page]()
 d.innerHTML='<header>'+btn(page==='detail'?'backlist':'home',page==='home'?'首頁':'返回')+'攻略參謀'+btn('close','關閉')+'</header><article><h2>'+title+'</h2>'+content+'</article>'
 if(page==='raid')updateList()
 d.scrollTop=0
}
function open(){page='home';render();d.showModal()}
document.addEventListener('click',e=>{if(e.target.closest('[data-coach]'))open()})

d.onclick=e=>{
 const k=e.target.closest('button')?.dataset.m
 if(!k)return
 e.stopPropagation()
 if(k==='myfarm'){
  if(AQ.run){alert('上一隊仍在計算，請稍後再試。');return}
  d.close()
  Object.assign(AQ,{m:2,all:0,ownedMax:0,sfPref:2,res:null,msg:''})
  setTab(6,'')
  return aRun()
 }
 if(k==='build')return buildForStage()
 if(k.startsWith('check')){const [id,j]=k.slice(5).split(':');slotKey=id;slotIndex=+j;origin=d.scrollTop;inspectSlot();return}
 if(k==='returnTeam')return returnTeam()
 if(k.startsWith('another'))return returnTeam(k.slice(7))
 if(k.startsWith('use'))return revise(k.slice(3))
 if(k==='restore')return revise(null)
 if(k==='unknown')return revise('?')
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
const params=new URLSearchParams(location.search)
if(params.get('coach')==='1'){
 open();page='raid'
 const boss=params.get('popular'),target=params.get('raid')==='score'?catalog[scoreIdx]:params.get('raid')==='medjed'?catalog[0]:boss&&catalog.find(x=>x.s?.b===boss&&x.s.u.length)
 if(target){n=target.i;page='detail'}
 render()
 if(target&&boss){
  const box=d.querySelector('.popular')?.closest('details')
  if(box){box.open=true;requestAnimationFrame(()=>{d.scrollTop=d.scrollHeight})}
 }
}
})()
