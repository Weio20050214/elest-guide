/* Description-first team search. Scores are ordinal mechanism evidence, not damage. */
(()=>{'use strict';
const D=globalThis.ElestMechanismData, F=D.forms, AE=globalThis.ElestAbilityEngine;
const AB=new Map(), aidCache=new Map();let coverage=null;
async function loadAbilities(O){
 const ids=new Set([...inventory.flatMap(c=>O.all?c.i.map(String):c.o?[String(c.o)]:[]),...DB.MYS.map(x=>String(x.i)),...(DB.T||[]).flatMap(x=>x.m||[]).map(String)]);
 const groups=U([...ids].map(id=>Math.floor(Number(id)/500)).filter(x=>Number.isInteger(x)&&x>=0&&x<=12));
 const loaded=await Promise.allSettled(groups.map(async g=>{const data=await loadAbilityPage(g);for(const [id,d] of Object.entries(data))if(!AB.has(id))AB.set(id,d.rows.map(AE.classify));}));
 coverage={loaded:groups.length-loaded.filter(x=>x.status==='rejected').length,total:groups.length,missing:[...ids].filter(id=>/^\d+$/.test(id)&&!AB.has(id)).length}; aidCache.clear();
}
function auditAbility(id,O,c,assist=false){return AE.evaluate(AB.get(String(id))||[],O,c,assist)}
function abilityTags(rows){return AE.tagged(rows)}
function supportIds(O){return U([...jointAidIds(O),...(O.all?[...AB.keys()]:DB.MYS.map(x=>String(x.i)))].filter(id=>O.all||!CM[id]||CM[id].o===id).filter(id=>DB.AS[id]||AB.get(id)?.some(r=>r.kind==='アシスト')))}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
for(const v of Object.values(F))for(const r of [...v[0],...v[1]])if(typeof r[2]==='string')r[2]=Array.from(r[2],c=>D.tagKeys[alphabet.indexOf(c)]);
const LABEL={damage:'攻擊',boost:'增傷',amp:'增幅',cap:'提高上限',multi:'多段／追加攻擊',combo:'連擊',mpGain:'MP供給',mpUse:'MP消耗／連動',board:'盤面供給',heal:'回復',guard:'減傷',guts:'生存',dispel:'解除補助',core:'破核心',abnormal:'異常對策',bind:'束縛對策',silence:'封技對策',crit:'會心',pen:'貫通',keep:'保護強化',reward:'報酬',open:'開場觸發',tap:'操作觸發',end:'回合末',weather:'天候',stack:'明示疊加',mpCap:'MP 上限／成長',allSkills:'全技能同時發動',rewardChance:'額外報酬機率提升',rewardHigh:'高機率額外報酬',stats:'基礎能力',equip:'裝備連動',risk:'負面條件',linkSupport:'Link 強化',normalArea:'普攻全體化',counter:'反擊',skillTrigger:'條件式技能發動',time:'操作時間',xp:'經驗／資源',enemyDelay:'延遲敵方',resist:'耐性',none:'無效果',crossAttack:'跨屬性普攻',coreMove:'移動核心',cover:'代替承傷',evade:'迴避／避開鎖定',resource:'專屬資源循環',antiBoard:'盤面負面效果',genderRestriction:'性別限制'};
const PERM=[];function perm(a,p=[]){if(!a.length){PERM.push(p);return}a.forEach((x,i)=>perm(a.filter((_,j)=>j!==i),[...p,x]))}perm([0,1,2,3]);
const U=a=>[...new Set(a)], tags=a=>U(a.flatMap(x=>x[2])), has=(t,k)=>t.includes(k), pause=()=>new Promise(r=>setTimeout(r,0));
const KEY='elest_mechanism_success_v1', memo=new Map();let latest=null;
function saved(){try{const s=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(s)?s.filter(x=>Array.isArray(x.ids)&&x.ids.length===4&&typeof x.note==='string'):[]}catch{return[]}}
function allowed(t,O){return !has(t,'limitArena')&&!(O.mp!==1&&has(t,'limitmp'))}
function modeTags(t,O){return O.mp===1?t:t.filter(k=>!['mpGain','mpUse','mpCap'].includes(k))}
function shapeMasks(shape){if(!shape||shape.length<4)return [];const pts=shape.match(/../g).map(s=>[+s[0],+s[1]]);if(pts.some(p=>p.some(x=>!Number.isFinite(x))))return [];let arr=[];const mx=Math.max(...pts.map(p=>p[0])),my=Math.max(...pts.map(p=>p[1]));for(let x=0;x+mx<6;x++)for(let y=0;y+my<5;y++)arr.push(pts.reduce((m,p)=>m|(1<<((p[1]+y)*6+p[0]+x)),0));return arr}
const masks=new Map();function placements(h){if(!masks.has(h))masks.set(h,shapeMasks(h));return masks.get(h)}
function pop(x){let n=0;for(;x;x&=x-1)n++;return n}
function data(c,O){
 const f=F[c.id]||[[],[]], rows=auditAbility(c.id,O,c), skills=f[0].filter(x=>allowed(x[2],O)).map(x=>[x[0],x[1],modeTags(x[2],O)]);
 const pass=rows.length?rows.filter(r=>r.active.length).map(r=>[Number(r.row[0]),'passive',abilityTags([r]),0,r.row[4]]):f[1].filter(x=>x[1]==='passive'&&allowed(x[2],O));
 const speed=O.m===2, puzzle=!speed||O.sfMode===1;
 const triggered=new Set(rows.flatMap(r=>r.active.filter(p=>p.slot&&(p.timing==='open'||speed&&O.sfMode===0&&p.timing==='tap')).map(p=>p.slot)));
 if(speed&&!puzzle){for(const k of SF_OPENK[c.id]||[])if(k>=0)triggered.add(+k+1);if(SF_OPEN[c.id]?.k>=0)triggered.add(+SF_OPEN[c.id].k+1)}
 let pts=modeTags(tags(pass),O);
 if(speed&&!puzzle&&O.sfMode===3&&!sfHas(c.id,'penOpen')&&!c.start&&!SF_OPEN[c.id]){triggered.clear();pts=pts.filter(k=>!['open','damage','multi'].includes(k))}
 const act=puzzle?skills:skills.filter(x=>triggered.has(x[0]));
 let st=tags(act),t=U([...pts,...st]);
 if(speed&&!puzzle&&SF_OPEN[c.id])t=U([...t,'open','damage']);
 if(speed&&!puzzle&&!t.includes('open')&&!t.includes('tap')){t=t.filter(k=>!['damage','multi'].includes(k));pts=pts.filter(k=>!['damage','multi'].includes(k))}
 if(speed&&O.sfStage===1)t=t.filter(k=>!['reward','rewardChance','rewardHigh'].includes(k));
 if(speed&&O.sfStage!==1&&!rows.length){if((farmTraits[c.id]||[]).some(([k,n])=>!n.startsWith('アシスト')&&k!=='2400'))t=U([...t,'reward']);if((farmTraits[c.id]||[]).some(([k,n])=>!n.startsWith('アシスト')&&k==='2400'))t=U([...t,'rewardChance'])}
 const linkRows=AB.get(String(c.id))?.filter(r=>r.kind==='リンク')||[];const links=linkRows.length?[[],...Array.from({length:3},(_,i)=>AE.evaluate(linkRows,O,c,false,i+1))]:null;
 const abilityParts=rows.flatMap(r=>r.active), confirmed=rows.filter(r=>r.state==='描述已確認');
 const uncertain=U(rows.filter(r=>r.state==='條件式／養成待確認').flatMap(r=>abilityTags([r]))).filter(k=>!abilityTags(confirmed).includes(k)&&!st.includes(k));

 const rawCap=Math.max(0,...(c.t||[]).map(x=>Array.isArray(x)?Number(x[5]||0):0));
 return {...c,pass,skills,act,t,pts,rows,abilityParts,uncertain,st,links,potential:Math.min(9,Math.log10(1+rawCap)*2.7),unknown:!f[0].length,shapes:act.map(x=>({slot:x[0],h:c.h?.[x[0]-1],t:x[2]})).filter(x=>x.h&&placements(x.h).length)};
}
const COUNTER={cb:['combo','multi','pen'],gd:['multi','dispel','pen'],df:['dispel','pen'],defup:['dispel','pen'],sl:['silence'],co:['core'],ab:['abnormal'],ko:['guts','guard','cover','evade'],dt:['heal','guard'],bd:['bind'],rm:['keep'],cp:['multi'],ov:['dispel'],cr:['crit'],c2:['crit'],c3:['crit']};
function need(O){return [...O.bc].filter(k=>COUNTER[k]).map(k=>[k,COUNTER[k].filter(t=>!(t==='pen'&&O.bc.has('np'))&&!(t==='dispel'&&O.bc.has('nd')))])}
function rankUnit(c,O){let s=0;for(const t of c.t){s+=({damage:6,boost:4,amp:4,cap:3,multi:3,combo:2,mpGain:O.mp===1?5:0,mpUse:O.mp===1?3:0,board:3,heal:O.hard?3:1,guard:O.hard?3:1,guts:O.hard?3:1,reward:O.m===2&&O.sfPref===2?5:0,rewardChance:O.m===2&&O.sfPref===2?3:0,mpCap:O.mp===1?4:0,allSkills:3,skillTrigger:2,counter:O.hard?2:0,time:1,cover:O.hard?2:0,evade:O.hard?2:0,resource:1,coreMove:O.bc.has('co')?2:0,enemyDelay:O.hard?3:0,open:O.m===2?5:0,tap:O.sfMode===0&&O.m===2?2:0,crit:2,pen:O.sfPen?4:1})[t]||0}
 for(const [,ks] of need(O))if(ks.some(k=>has(c.t,k)))s+=7;
 // Keep existing usage evidence weak; never make absence of known rates a penalty.
 return s+Math.min(4,Math.log1p(DB.UP?.u?.[c.id]||0)*.45)+Math.max(0,((c.sc||70)-70)/4)+(has(c.t,'damage')?c.potential:0);
}
function roleWeights(O,style){return {damage:style==='burst'?10:8,boost:5,amp:5,cap:style==='burst'?6:4,multi:4,combo:O.hard?4:2,board:O.m===2&&O.sfMode!==1?0:style==='balanced'?7:4,mpGain:O.mp===1?(style==='cycle'?10:6):0,mpUse:O.mp===1?5:0,mpCap:O.mp===1?5:0,allSkills:2,skillTrigger:2,counter:O.hard?2:0,time:1,cover:O.hard?3:0,evade:O.hard?2:0,resource:1,coreMove:O.bc.has('co')?2:0,enemyDelay:O.hard?4:0,heal:O.hard?(style==='survive'?9:5):1,guard:O.hard?(style==='survive'?9:5):1,guts:O.hard?(style==='survive'?9:5):1,crit:3,pen:O.sfPen?8:2,weather:1,open:O.m===2?7:0,tap:O.m===2&&O.sfMode===0?3:0,reward:0}}
// Official v10.1: identical attribute and identical activated shape; one matching ally per stage.
function linkLevel(T,i,slots){
 const c=T[i];if(!c.links)return 0;
 const shapes=(u,j)=>u.shapes.filter(s=>!slots||slots[j]?.includes(s.slot)).map(s=>s.h);
 let level=0;for(const h of shapes(c,i))level=Math.max(level,T.filter((x,j)=>j!==i&&x.a===c.a&&shapes(x,j).includes(h)).length);return Math.min(3,level);
}
function linkEffects(T,i,slots,O){
 const c=T[i],level=linkLevel(T,i,slots);if(!level||O.m===2&&O.sfMode!==1)return [];
 return U(c.links[level].flatMap(r=>r.active.filter(p=>(p.attr<1||T.some(x=>x.a===p.attr))&&(p.species<1||T.some(x=>x.p===p.species))).flatMap(p=>p.t)));
}
function score(T,O,style,extra=[],active=null,slots=null){
 let u=T.map((c,i)=>{const src=active?active[i]:c.t;const link=linkEffects(T,i,slots,O);const t=U([...src,...(extra[i]||[]),...link]);return t.filter(k=>{if(link.includes(k)||!c.abilityParts?.length||c.st?.includes(k)||(extra[i]||[]).includes(k)||!c.abilityParts.some(p=>p.t.includes(k)))return true;return c.abilityParts.some(p=>p.t.includes(k)&&(!['boost','cap','crit','pen','multi','mpGain','mpCap','mpUse'].includes(k)||((p.scope==='self'? [c]:T).some(x=>(!['boost','cap','crit','pen','multi'].includes(k)||has(x.t,'damage'))&&(p.attr<1||x.a===p.attr)&&(p.species<1||x.p===p.species)))));})}), counts={};
 for(const a of u)for(const k of a)counts[k]=(counts[k]||0)+1;
 const w=roleWeights(O,style);let n=0;
 for(const [k,v] of Object.entries(w)){const count=counts[k]||0;if(!count)continue;
 // Standard buffs of the same kind are not assumed to add. Cap benefit requires attack + damage support.
 const countWeight=k==='damage'?Math.min(2,count):k==='cap'?(counts.damage&&(counts.boost||counts.amp)?1:.3):k==='multi'?Math.min(2,count):k==='mpGain'?Math.min(2,count):1;
 const confirmed=u.some((a,i)=>a.includes(k)&&(!T[i].uncertain?.includes(k)||(extra[i]||[]).includes(k)));
 n+=v*countWeight*(confirmed?1:.65);
 }
 for(const [,ks] of need(O))n+=ks.some(k=>counts[k])?12:-15;
 if(O.bc.has('na')&&counts.amp)n-=5;
 if(counts.risk)n-=2;if(counts.antiBoard)n-=1;
 if(O.bc.has('np')&&counts.pen)n-=2;
 if(O.sfPen&&O.m===2&&!counts.pen)n-=12;
 if(!counts.damage)n-=50;
 if(O.mp===1&&counts.mpUse&&!counts.mpGain)n-=5;
 if(O.m===2&&O.sfMode!==1&&!counts.open&&!counts.tap)n-=18;
 if(O.lv)n-=T.filter(c=>c.lv<O.lv).length*12;
 if(O.a)n-=T.filter(c=>c.a!==O.a&&c.a!==9).length*4;
 if(O.m===2&&O.sfPref===2&&O.sfStage!==1){
  // Reward preference only after qualitative damage prerequisites, not a verified HP threshold.
  const viable=counts.damage&&(counts.open||O.sfMode===1)&&(counts.boost||counts.amp||counts.multi||counts.cap);
  n+=(counts.reward||0)*(viable?9:1);if(counts.reward)n+=(counts.rewardChance||0)*(viable?5:.1)+(counts.rewardHigh||0)*(viable?3:.1);
 }
 for(let i=0;i<T.length;i++){if(!T[i].abilityParts?.length)continue;for(const k of ['boost','cap','mpGain','mpCap']){if((counts[k]||0)>1&&u[i].includes(k)&&T[i].abilityParts.some(p=>p.t.includes(k)&&p.t.includes('stack')&&p.scope!=='self'))n+=.7}}
 const damage=T.map((c,i)=>u[i].includes('damage')?c.potential||0:0).sort((a,b)=>b-a);
 if(damage.length)n+=(damage[0]||0)*1.45+(damage[1]||0)*.40;
 // Public overall ratings are corroboration (weak prior), unknown is neutral rather than zero.
 return n+T.reduce((s,c,i)=>s+(linkEffects(T,i,slots,O).length?linkLevel(T,i,slots)*.7:0),0)+T.reduce((s,c)=>s+Math.max(-1,((c.sc||78)-78)/5),0);
}
function candidates(O){
 let L=[];const pins=new Set(O.pin);
 for(const c of inventory){if(!O.all&&!c.o)continue;const ids=O.all?c.i.map(String):[String(c.o)];
 for(const id of ids){
  let u=poolEntry(c,id,O.all,true);if(!u&&F[id])u={id,row:c.b,a:+c.a,p:+c.sp,lv:O.all?120:lvOf(c.b),h:fieldData[id]?.[3]||[],w:0,sc:0,draft:true};
  if(!u||!pinAllowed(u,{...O,rc:[...O.rc],rx:[...O.rx]}))continue;
  if(O.a&&O.mix===1&&u.a!==O.a)continue;
  if(O.a&&O.mix!==2&&O.mix!==1&&u.a!==O.a&&u.a!==9&&!u.v&&!O.rc.size&&!pins.has(id)&&O.m!==2)continue;
  if(O.m===2&&O.a&&u.a!==O.a&&u.a!==9&&!pins.has(id)&&O.mix!==2)continue;
  const v=data(u,O);v.rank=rankUnit(v,O);L.push(v);
 }}
 return L.sort((a,b)=>b.rank-a.rank||a.id.localeCompare(b.id));
}
function board(T,O){
 if(O.m===2&&O.sfMode!==1)return {active:T.map(c=>c.t),shape:[],cost:0,slots:T.map(c=>c.act.map(x=>x[0]))};
 // Beam of feasible same-element unions, then combine other colors without overlapping.
 let states=[{colors:{},slots:[],active:[],cost:0}];
 for(const c of T){let next=[];
  for(const s of states){
   const options=c.shapes.length?c.shapes:[{slot:0,h:'',t:[]}];
   for(const opt of options){
    const own=s.colors[c.a]||0, other=Object.entries(s.colors).reduce((m,[a,v])=>+a===c.a?m:m|v,0);
    const choices=opt.h?placements(opt.h).filter(m=>!(m&other)).sort((a,b)=>pop(a|own)-pop(b|own)).slice(0,5):[0];
    for(const m of choices){const union=own|m; const triggered=c.shapes.filter(q=>placements(q.h).some(b=>(union&b)===b));next.push({colors:{...s.colors,[c.a]:union},slots:[...s.slots,U([opt.slot,...triggered.map(q=>q.slot)]).filter(Boolean)],active:[...s.active,U([...c.pts,...opt.t,...triggered.flatMap(q=>q.t)])],cost:s.cost+pop(union)-pop(own)+(own&&m&&own!==m?.7:0)})}
   }
   // A role may be only passive if no viable activation.
   next.push({...s,slots:[...s.slots,[]],active:[...s.active,c.pts],cost:s.cost+8});
  }
  states=next.sort((a,b)=>(b.active.flat().length-a.active.flat().length)*2+a.cost-b.cost).slice(0,36);
 }
 // Recheck prior actors against the final board, where later union can enable extra skill shapes.
 for(const s of states){s.active=T.map((c,i)=>{const mask=s.colors[c.a]||0;const act=c.shapes.filter(q=>placements(q.h).some(b=>(mask&b)===b));const max=act.sort((a,b)=>b.slot-a.slot).slice(0,c.pts.includes('allSkills')?act.length:1);s.slots[i]=max.map(q=>q.slot);return U([...c.pts,...max.flatMap(q=>q.t)])})}
 return states.sort((a,b)=>score(T,O,'burst',[],b.active,b.slots)-b.cost*.45-(score(T,O,'burst',[],a.active,a.slots)-a.cost*.45))[0];
}
function aidChoices(T,O,B){
 const available=supportIds(O), rows=new Set(T.map(c=>String(c.row))), used=new Set(T.map(c=>c.id));
 const opt={...Battle.config(),...O,bc:bcs(O.bc),sfMode:O.m===2?O.sfMode:undefined,strict:O.sfMode===2||O.sfMode===3};
 const dominant=O.a||T.find(c=>has(c.t,'damage'))?.a||T[0].a;
 let states=[{ids:[],extra:[],rows:new Set(rows),value:0}];
 for(let i=0;i<T.length;i++){
  const c=T[i], options=[{id:null,t:[],row:null}];
  for(const id of available){if(used.has(id)||rows.has(String(CM[id]?.b||id)))continue;const info=Aid46.get(id,c,dominant,opt);
   const cacheKey=[id,c.a,c.p].join(':');if(!aidCache.has(cacheKey))aidCache.set(cacheKey,auditAbility(id,O,c,true));const a=aidCache.get(cacheKey);let t=a.length?abilityTags(a):tags((F[id]?.[1]||[]).filter(x=>x[1]==='assist'&&allowed(x[2],O)));
   if(DB.AS[id]&&!info)continue;
   t=modeTags(t,O);
   if(!info&&!a.some(r=>r.active.some(p=>p.t.length)))continue;
   if(!info)t=t.filter(k=>!['damage','open','tap'].includes(k)); // no inferred attack activation for unverified assist
   if(!has(c.t,'damage')&&a.length)t=t.filter(k=>!['boost','cap','crit','pen','multi'].includes(k)||a.some(r=>r.active.some(p=>p.t.includes(k)&&p.scope!=='self')));
   if(a.length)t=t.filter(k=>a.some(r=>r.active.some(p=>p.t.includes(k)&&(p.attr<1||T.some(x=>x.a===p.attr))&&(p.species<1||T.some(x=>x.p===p.species)))));
   if(O.m===2&&O.sfMode!==1)t=t.filter(k=>!['end','board'].includes(k));
   if(id==='5663'&&O.sfStage!==1)t=U([...t,'reward']);
   if(info?.u&&!t.length)t=['conditional'];
   options.push({id,t,row:String(CM[id]?.b||id),u:info?.u||0});
  }
  const val=x=>score(T,O,'burst',T.map((_,j)=>j===i?x.t:[]),B.active,B.slots)-score(T,O,'burst',[],B.active,B.slots)+(x.u||0)*.05;
  options.sort((a,b)=>val(b)-val(a));
  const shortlist=options.slice(0,12);if(O.aid&&!shortlist.some(x=>x.id===O.aid)){const x=options.find(x=>x.id===O.aid);if(x)shortlist.push(x)}
  if(!shortlist.some(x=>!x.id))shortlist.push(options.find(x=>!x.id));
  let next=[];
  for(const s of states)for(const x of shortlist){if(x.id&&s.rows.has(x.row))continue;const extra=[...s.extra,x.t],ids=[...s.ids,x.id];const r=new Set(s.rows);if(x.id)r.add(x.row);next.push({ids,extra,rows:r,value:score(T,O,'burst',extra,B.active,B.slots)+(ids.includes(O.aid)&&O.aid?1000:0)+ids.filter(Boolean).length*.005})}
  states=next.sort((a,b)=>b.value-a.value).slice(0,24);
 }
 return states.find(x=>!O.aid||x.ids.includes(O.aid));
}
function gear(T,O){
 const used=new Set();return T.map(c=>{if(c.draft||!c.w)return [];
 const L=DB.WE.filter(w=>(O.all||w.o)&&DB.AW[w.i]&&canW(c,DB.AW[w.i])&&!used.has(w.i)).map(w=>({w,r:O.all||O.ownedMax?5:w.o||1}));
 const val=x=>{const reward=O.m===2&&O.sfPref===2&&O.sfStage!==1&&farmGear[x.w.i]?.[x.r-1];return (reward?100:0)+(x.w.u||0)*.01+x.r*.1};
 L.sort((a,b)=>val(b)-val(a));return L.slice(0,Math.min(2,c.w)).map(x=>{used.add(x.w.i);return [x.w.i,x.r]})});
}
function empirical(O,L){
 const by=new Map(L.map(c=>[c.id,c])), records=[];
 const norm=s=>String(s||'').normalize('NFKC').replace(/\s/g,'');
 const target=norm(O.stageLabel);
 for(const r of DB.T||[]){if(!r.u||!Array.isArray(r.m)||r.m.length!==4)continue;const mode=Battle.infer(r.s);const same=target&&(norm(r.s)===target||norm(r.s).includes(target)||target.includes(norm(r.s)));
 if(!same&&(O.mp===0||mode!==O.mp||O.m===2))continue;
 const existing=r.m.map(id=>by.get(String(id))), shared=existing.filter(Boolean).length;
 let date=0;try{date=Number((BigInt(r.u.match(/status\/(\d+)/)?.[1]||0)>>22n)+1288834974657n)}catch{}
 const age=date>1288834974657?Math.max(0,(Date.now()-date)/86400000):3650;
 const weight=(same?9:2)+shared*1.5+2/(1+age/180);
 records.push({r,same:!!same,weight,existing,shared,age});
 }
 return records.sort((a,b)=>b.weight-a.weight).slice(0,12).map(rec=>{
  const original=rec.r.m.map(id=>{const row=CM[id];return row?data(poolEntry(row,String(id),true,true)||{id:String(id),h:[],a:+row.a},O):{id:String(id),t:[],shapes:[]}});
  const matched=rec.existing.map((c,i)=>c||L.filter(x=>!rec.existing.some(y=>y?.row===x.row)).map(x=>[x,similar(x,original[i])]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]));
  return {...rec,original,matched};
 });
}
function similar(a,b){return (a.a===b.a?3:0)+a.t.filter(x=>b.t.includes(x)&&LABEL[x]).length*2+a.shapes.some(x=>b.shapes.some(y=>x.h===y.h))*5+a.rank*.04}
const teamKey=T=>T.map(x=>x.id).sort().join(',');
function valid(T,O){return T.length===4&&new Set(T.map(c=>String(c.row))).size===4&&O.pin.every(id=>T.some(c=>c.id===id))&&(!O.a||T.some(c=>c.a===O.a))}
function seatTeam(T,O,A,B){
 let best=null;
 for(const p of PERM){let n=0;const actions=p.map(i=>tags(T[i].skills.filter(s=>B.slots[i]?.includes(s[0]))));for(let j=0;j<4;j++){const t=actions[j];if(!has(t,'damage'))continue;for(let k=0;k<j;k++){const prev=actions[k];if((has(prev,'boost')||has(prev,'amp'))&&!has(prev,'self')&&!has(prev,'next'))n+=.6}}
 // Only same-turn possible ordering is credited. Passive/unknown trigger order is not asserted.
 if(!best||n>best.n)best={p,n};
 }
 return {T:best.p.map(i=>T[i]),as:best.p.map(i=>A.ids[i]),slots:best.p.map(i=>B.slots[i]),active:best.p.map(i=>U([...B.active[i],...A.extra[i],...linkEffects(T,i,B.slots,O)])),aidTags:best.p.map(i=>A.extra[i]),linkLevels:best.p.map(i=>O.m===2&&O.sfMode!==1?0:linkLevel(T,i,B.slots)),orderScore:best.n};
}
async function run(task,notify){
 const key=searchKey();if(memo.has(key)){latest=memo.get(key);return latest}latest=null;
 const O={...AQ,mp:Battle.mode(),hard:Battle.config().hard||AQ.bc.size>0};notify('讀取全部適用型態的 Ability…');await loadAbilities(O);if(task.stop||key!==searchKey())return;const L=candidates(O), pins=O.pin.map(id=>L.find(x=>x.id===id));
 if(pins.some(x=>!x)||new Set(pins.map(x=>x.row)).size!==pins.length){latest={key,L:L.length,results:[],reason:'固定角色不符合持有型態或條件。'};return latest}
 const records=empirical(O,L), styles=O.m===2?['farm']:O.mp===1?['cycle','burst']:O.hard?['survive','burst']:['burst','balanced'];
 const all=new Map(),evidenceKeys=new Set();let examined=0;
 for(const style of styles){
  const shortlist=U([...pins,...L.slice(0,48),...Object.keys(LABEL).flatMap(k=>L.filter(c=>has(c.t,k)).slice(0,6)),...records.flatMap(x=>x.matched.flat())]).filter(Boolean);
  let states=[{T:pins,s:score(pins,O,style)}];
  for(let depth=pins.length;depth<4;depth++){
   const next=new Map();
   for(const st of states)for(const c of shortlist){if(st.T.some(x=>x.row===c.row))continue;const T=[...st.T,c],k=teamKey(T);if(next.has(k))continue;const s=score(T,O,style)+T.reduce((v,x)=>v+x.rank*.05,0);next.set(k,{T,s});examined++}
   states=[...next.values()].sort((a,b)=>b.s-a.s).slice(0,76);notify('技能機制深搜 · '+examined.toLocaleString()+' 組候選');await pause();if(task.stop||key!==searchKey())return;
  }
  for(const s of states.slice(0,36))if(valid(s.T,O))all.set(teamKey(s.T),s.T);
 }
 // Explicit empirical seeds, with replacements and the same fixed/ban rules.
 for(const rec of records){let list=[pins];for(const opts of rec.matched){let next=[];for(const t of list)for(const c of [opts].flat()){if(!c||t.some(x=>x.row===c.row))continue;next.push([...t,c])}list=U([...next,...list]).sort((a,b)=>b.length-a.length).slice(0,40)}for(const T of list){if(valid(T,O)){all.set(teamKey(T),T);evidenceKeys.add(teamKey(T))}}}
 for(const record of saved()){if(record.mp!==O.mp||record.stage!==(O.stageLabel||''))continue;const T=record.ids.map(id=>L.find(c=>c.id===id));if(T.every(Boolean)&&valid(T,O))all.set(teamKey(T),T)}
 const refined=[];
 for(const T of all.values()){const B=board(T,O);const v=score(T,O,styles[0],[],B.active,B.slots)-B.cost*.4;refined.push({T,B,v});if(refined.length%8===0){await pause();if(task.stop||key!==searchKey())return}}
 refined.sort((a,b)=>b.v-a.v);
 const choices=[];
 const finalists=U([...refined.slice(0,36),...refined.filter(x=>evidenceKeys.has(teamKey(x.T))).slice(0,6),...refined.filter(x=>saved().some(z=>z.stage===(O.stageLabel||'')&&z.mp===O.mp&&z.ids.slice().sort().join(',')===teamKey(x.T))).slice(0,3)]);
 for(const x of finalists){const A=aidChoices(x.T,O,x.B);if(!A)continue;const B=x.B, q=seatTeam(x.T,O,A,B), hints=records.map(r=>({...r,fit:q.T.reduce((n,c)=>n+Math.max(...r.original.map(v=>c.id===v.id?12:Math.min(5,similar(c,v)))),0)})).sort((a,b)=>b.weight+b.fit*.25-a.weight-a.fit*.25);
 const rewards=O.sfStage===1?0:q.active.filter(t=>has(t,'reward')).length;
 const own=saved().find(z=>z.mp===O.mp&&z.stage===(O.stageLabel||'')&&z.ids.slice().sort().join(',')===teamKey(q.T));
 const values=Object.fromEntries(styles.map(s=>[s,score(x.T,O,s,A.extra,B.active,B.slots)-B.cost*.4+q.orderScore+(own?4:0)]));
 choices.push({...q,values,cost:B.cost,rewards,source:hints[0],empirical:evidenceKeys.has(teamKey(x.T)),own,exams:PERM.length});await pause();if(task.stop||key!==searchKey())return}
 const picked=[];
 function select(style,desc,items){const c=items.find(x=>!picked.some(y=>teamKey(y.T)===teamKey(x.T)));if(c){c.style=style;c.desc=desc;c.ws=gear(c.T,O);if(O.m===2)c.knownRewards=rewardList({T:c.T,ws:c.ws,as:c.as,O});picked.push(c)}}
 if(records.length)select('real','實戰紀錄改組',choices.filter(x=>x.empirical||x.source?.same||x.T.some(c=>x.source?.r.m.includes(c.id))).sort((a,b)=>(b.source.weight+b.source.fit*.4+b.values[styles[0]]*.3)-(a.source.weight+a.source.fit*.4+a.values[styles[0]]*.3)));
 for(const s of styles)select(s,({farm:'機制推理 · 速刷／報酬',cycle:'機制推理 · MP 循環',burst:'機制推理 · 爆發火力',survive:'機制推理 · 高難對策',balanced:'機制推理 · 互補打法'})[s],[...choices].sort((a,b)=>b.values[s]-a.values[s]));
 const result={key,L:L.length,examined,results:picked,records:records.length,O,coverage:{...coverage,forms:L.filter(c=>c.rows.length).length,rows:L.reduce((n,c)=>n+c.rows.length,0),unclassified:L.reduce((n,c)=>n+c.rows.filter(r=>r.unknown).length,0)}};latest=result;if(!coverage.missing&&coverage.loaded===coverage.total)memo.set(key,result);if(memo.size>4)memo.delete(memo.keys().next().value);return result;
}
function e(s){return esc(String(s??''))}
function link(url,label){return '<a href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(label)+'</a>'}
function names(t){return U(t.filter(k=>LABEL[k]).map(k=>LABEL[k])).join('、')||'效果尚未分類'}
function card(c,i,O){let missing=need(O).filter(([,ks])=>!ks.some(k=>c.active.flat().includes(k))).map(([k])=>BC.find(x=>x[0]===k)?.[1]||k);
 const match=c.source;const confidence=match?.same&&c.T.filter(x=>match.r.m.includes(x.id)).length>=3?'同關卡近似陣容':match?.same?'同關卡替代推理':match?'相似關卡參考':'技能機制推理';const facts=c.T.map((x,j)=>'<div class="box"><b>'+e(N(x.id))+'</b> · '+e(names(c.active[j]))+'<p class="sub">盤面可用技能：'+(c.slots[j]?.join('、')||'無已確認形狀／自動觸發')+'；'+link('https://elementalstory.com/monster_'+x.id+'/','官方圖鑑')+'</p><details data-mech-skill="'+e(x.id)+'"><summary>中文技能全文</summary></details>'+x.skills.filter(s=>c.slots[j]?.includes(s[0])).map(s=>{const estimate=D.estimate[s[1]];return '<p class="sub">技能 '+s[0]+' · '+e(names(s[2]))+(estimate?' · '+link(estimate[1],'社群估計（非官方倍率）')+(estimate[0][0]!=null?' 基礎 '+estimate[0][0]+' 倍'+(Array.isArray(audit.f[x.id]?.[1]?.[s[0]-1])&&audit.f[x.id][1][s[0]-1][0]!==estimate[0][0]?'（與既有來源不同，待核對）':''):''):' · 倍率待確認')+'</p>'}).join('')+'<details><summary>Ability 判讀（'+x.rows.length+' 筆）</summary>'+x.rows.map(r=>r.kind==='リンク'&&c.linkLevels[j]?x.links[c.linkLevels[j]].find(v=>v.row[0]===r.row[0])||r:r).map(r=>'<p class="sub">'+link('https://elementalstory.com/ability_'+r.row[0]+'/',r.row[1])+' · '+e(r.state)+' · '+e(names(abilityTags([r])))+'<br>'+e(r.row[2]||r.row[3]||'官方未列效果')+'</p>').join('')+'</details>'+'</div>').join('');
 return '<article class="box"><h3>'+e(c.desc)+'</h3><p><b>'+e(c.T.map(x=>N(x.id)).join(' ／ '))+'</b></p><div style="display:flex;gap:8px;flex-wrap:wrap">'+c.T.map((x,j)=>'<div style="min-width:68px;max-width:105px;flex:1;text-align:center">'+mi(x.id)+'<p class="sub">'+e(N(x.id))+'</p><p class="sub">'+(c.as[j]?'輔助 '+e(N(c.as[j])):'無已確認輔助')+'</p></div>').join('')+'</div><p>可信度：'+e(confidence)+'（非實測通關）。</p><p>結論：'+e(names(c.active.flat()))+'。'+(O.m===2?' 傷害達標尚未驗證；辨識到 '+c.rewards+' 個可能提供額外報酬的站位（不等於實際掉落率）；另有 '+c.active.filter(t=>t.includes('rewardChance')).length+' 個機率加成站位。':'')+'</p><p class="sub">待確認：'+(missing.length?e(missing.join('、'))+'；':'')+'倍率、條件觸發、疊加、盤面實際珠量及養成解鎖。'+(c.cost>0?'盤面便利性成本 '+Math.round(c.cost)+'（越低越容易）；':'')+'Link 同屬同形同步發動依'+link('https://elementalstory.com/updver1010/','官方規則')+'推理；已比較 24 種站位（按可能的同回合增傷順序）。</p><details><summary>完整技能連動、輔助、武器與實戰佐證</summary>'+facts+'<p>輔助：'+c.as.map((id,j)=>id?e(N(c.T[j].id))+' ← '+link('https://elementalstory.com/monster_'+id+'/',N(id))+'（'+e(names(c.aidTags[j]))+'；'+e(auditAbility(id,O,c.T[j],true).map(r=>r.row[1]+'：'+r.state+' · '+(r.row[2]||r.row[3]||'官方未列效果')).join('；')||'既有輔助規則')+'）':'').filter(Boolean).join('；')+'</p><p>武器（最後配入，未參與角色排名）：'+c.ws.map((w,j)=>w.length?e(N(c.T[j].id))+'：'+w.map(([id,r])=>e(W[id]?.n)+' '+r+'階').join('、'):'').filter(Boolean).join('；')+'</p>'+(c.knownRewards?'<p>已列入既有報酬模型：'+e(c.knownRewards.lines.map(r=>r.name+' · '+r.effect).join('；')||'無')+'；機率加成：'+e(c.knownRewards.boost.map(r=>r.name+' · '+r.effect).join('；')||'無已確認')+'</p>':'')+(match?'<p>實戰參考：'+link(match.r.u,match.r.s)+' · 原陣容 '+e(match.r.m.map(N).join('、'))+'；'+(match.same?'同關卡':'相似模式，非同關卡')+'；'+e(match.r.d||'未記錄傷害')+'；紀錄距今約 '+Math.round(match.age)+' 天。改組不繼承原通關／傷害，能力卡、養成與站位差異待核對。</p><p>原隊缺角：'+e(match.r.m.filter(id=>!c.T.some(x=>x.id===id)).map(N).join('、')||'無')+'；改用：'+e(c.T.filter(x=>!match.r.m.includes(x.id)).map(x=>N(x.id)+'（'+names(x.t)+'）').join('、')||'原陣容')+'。</p>':'<p>無同模式可用紀錄；純技能機制推理。</p>')+(c.own?'<p>自己的成功紀錄：'+e(c.own.note)+'</p>':'')+'<p class="sub">'+link(D.sources[0],'日文配隊機制參考')+'。同類增傷不直接相乘；只將明示疊加列為證據。</p></details><label>成功原因（自行實戰後記錄） <input data-mech-note="'+i+'" maxlength="240" placeholder="例如第 2 回合 MP 足夠"></label> <button class="ch" data-mech-save="'+i+'">收藏成功隊伍</button></article>';
}
function panel(){if(AQ.m===1)return '';const r=latest;if(!r||r.key!==searchKey())return '<div class="box"><b>技能機制深度配隊</b><p class="sub">實戰改組與技能推理並列。未知倍率也可入選；傷害未核定時不會標作達標。</p></div>';
 return '<section id="mechanism-results"><h3>技能機制深度配隊</h3><p class="sub">'+(AQ.m===2?'速刷以後方數值模型的已估傷達標隊優先；此處補充無法完整估傷的候選。':'')+'Ability：'+(r.coverage?r.coverage.forms+' / '+r.L+' 型態、'+r.coverage.rows.toLocaleString()+' 筆能力已逐筆判讀，其中 '+r.coverage.unclassified+' 筆未分類／缺效果；'+(r.coverage.loaded<r.coverage.total?'部分資料載入失敗，請重試；':'')+(r.coverage.missing?'另有 '+r.coverage.missing+' 型態未取得官方能力；':''):'')+' 分析 '+r.L+' 個符合條件的型態，'+(r.examined||0).toLocaleString()+' 組候選；有限深搜，非全組合窮舉。'+(r.records?' 實戰參考 '+r.records+' 筆。':'')+'</p>'+ (r.results.length?r.results.map((c,i)=>card(c,i,r.O)).join(''):'<p>'+e(r.reason||'本次找不到合法四人組合或指定輔助。')+'</p>')+'<details><summary>自己收藏的成功紀錄（'+saved().length+'）</summary>'+saved().slice(0,12).map(s=>'<p>'+e(s.stage||'未指定關卡')+' · '+e(s.ids.map(N).join('、'))+'：'+e(s.note)+'</p>').join('')+'</details><h3>既有數值模型推薦（獨立試算）</h3></section>';
}
document.addEventListener('toggle',ev=>{const d=ev.target;if(!d.matches?.('details[data-mech-skill]')||!d.open||d.querySelector('elest-skills'))return;const el=document.createElement('elest-skills');el.dataset.id=d.dataset.mechSkill;d.append(el)},true);
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-mech-save]');if(!b)return;const c=latest?.results[+b.dataset.mechSave],input=document.querySelector('[data-mech-note="'+b.dataset.mechSave+'"]');if(!c||!input?.value.trim())return;try{let s=saved();s.unshift({ids:c.T.map(x=>x.id),as:c.as,ws:c.ws,stage:AQ.stageLabel||'',mp:Battle.mode(),note:input.value.trim(),version:D.version,date:Date.now()});localStorage.setItem(KEY,JSON.stringify(s.slice(0,100)));memo.clear();b.textContent='已收藏'}catch{b.textContent='儲存失敗'}});
globalThis.ElestMechanism={run,panel,shapeMasks,board,score,linkLevel,get latest(){return latest}};
})();
