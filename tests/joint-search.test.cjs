const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const noop=()=>{}, node={addEventListener:noop,querySelector:()=>node,querySelectorAll:()=>[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},value:'',setAttribute:noop,appendChild:noop,replaceChildren:noop};
const ctx=vm.createContext({console,performance,setTimeout,clearTimeout,URL,AbortController,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/assets/battle-engine.v2.json','utf8'))}),localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>node,querySelectorAll:()=>[],getElementById:()=>node,addEventListener:noop,body:node,createElement:()=>node,documentElement:node},addEventListener:noop,history:{replaceState:noop,pushState:noop},location:{hash:'',search:'',href:'http://localhost'},scrollTo:noop,requestAnimationFrame:noop,window:null});
ctx.window=ctx;
for(const f of ['db.v9.js','roster.v1.js','assist-unlock.v1.js','combat-rules.v3.js','skill-audit.v1.js'])vm.runInContext(fs.readFileSync(root+'/assets/'+f,'utf8'),ctx,{filename:f});
const html=fs.readFileSync(root+'/index.html','utf8'),code=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).sort((a,b)=>b.length-a.length)[0];
// Exclude late DOM startup; combat and roster setup is real production code.
vm.runInContext(code.slice(0,code.indexOf('try{history.replaceState({i:0}')) ,ctx,{filename:'index.html'});
(async()=>{
 const result=await vm.runInContext(`(async()=>{
 await Battle.load();
 const assert=(v,m)=>{if(!v)throw Error(m)};
 const L=pool(),T=['5987','5988','5919','5832'].map(id=>L.find(c=>c.id===id));
 assert(T.every(Boolean),'fixture roster');
 const out={};
 const maxOwned=growthPool({ownedMax:1,pin:[]});
 assert(maxOwned.length===L.length&&maxOwned.every((c,i)=>c.lv===120&&c.id===L[i].id)&&L.some(c=>c.lv<120),'owned max isolates roster');
 const maxGear=equip(T,T[0].h[2],{mp:2,bc:[],pin:[],out:[],ownedMax:1,combo:85,V:AVO});
 assert(maxGear.ws.flat().length&&maxGear.ws.flat().every(([j,s])=>W[j].o&&s===5)&&maxGear.as.every(j=>!j||asl().includes(j)),'owned max gear');
 assert(stageGoal({stageLabel:"アタックグランプリ"})==="最高傷害","race");assert(stageGoal({stageLabel:"天上界 素材集め"})==="速刷","farm");assert(stageGoal({stageLabel:"周回",bc:new Set(["bd"])})==="穩定過關","mechanic");assert(teamEvidence({T}).includes("等級未記錄"),"unknown level");
 for(const mp of [1,2]){
   const O={mp,mpReady:true,boss:2,a:3,bc:[],pin:T.map(c=>c.id),out:[],mix:1,multiPieces:30,combo:85,V:AVO,pure:1};
   const P=tops(T,O).sort((a,b)=>tev(T,b,O).tot-tev(T,a,O).tot)[0];
   const seed=equip(T,P,O);seed.z=seed.s+Battle.grade(seed,O);
   const r=await jointRefine(seed,L,O);
   assert(r.z>=seed.z-1e-8,'refinement never lowers rank');
   assert(r.T.length===4&&r.T.every(c=>O.pin.includes(c.id)),'pin respected');
   assert(new Set(r.ws.flat().map(x=>x[0])).size===r.ws.flat().length,'unique weapons');
   assert(new Set(r.as.filter(Boolean)).size===r.as.filter(Boolean).length,'unique assists');
   assert(r.ws.every((ws,i)=>ws.length<=r.T[i].w&&ws.every(([j,st])=>W[j].o===st&&canW(r.T[i],DB.AW[j]))),'legal equipment');
   assert(r.as.every(j=>!j||asl().includes(j)&&!r.T.some(c=>c.id===j||CM[c.id]?.i.includes(j))),'legal support');
   assert(Number.isFinite(r.e.tot),'finite');
   out['mp'+mp]={before:seed.e.tot,after:r.e.tot,checks:r.joint?.checked};
 }
 const eq=equip(T,T[0].h[2],{mp:2,bc:[],pin:[],out:[],all:true,combo:85,V:AVO});
 assert(eq.ws.flat().every(([j,s])=>s===5),'all-mode uses full weapon range at V');
 for(const strict of [false,true]){
  const O={mp:2,bc:[],pin:[],out:[],sfMode:0,strict,sfStage:0,sfPen:0,sfPref:0,boss:2};
  const e=sfEquip(T,T.at(-1),O);
  assert(e.ws.every((ws,i)=>ws.length<=T[i].w&&ws.every(([j,s])=>W[j].o===s&&canW(T[i],DB.AW[j]))),'speed weapon constraints');
  const seed={T,M:T.at(-1),ws:e.ws,as:e.as,penSrc:e.penSrc,sc:sfScore(T,e,O),O};
  assert(sfDmg(seed).cells.every(c=>Number.isFinite(c.total)),'speed finite');
  const refined=sfJointRefine(seed);
  assert(sfRankDmg(refined)>=sfRankDmg(seed),'speed refinement preserves damage');
  assert(new Set(refined.ws.flat().map(x=>x[0])).size===refined.ws.flat().length,'speed unique weapons');
  assert(refined.ws.every((ws,i)=>ws.length<=T[i].w&&ws.every(([j,s])=>W[j].o===s&&canW(T[i],DB.AW[j]))),'speed refined constraints');
  out['speed'+strict]={before:sfRankDmg(seed),after:sfRankDmg(refined),checks:refined.joint.checked};
 }
 if (${process.env.FULL==='1'}){
  const opt={mp:2,mpReady:true,boss:2,a:3,bc:[],pin:[],out:[],mix:1,combo:85,V:AVO,pure:1,joint:1};
  const t=performance.now(),R=await solve(opt);
  assert(R.length&&R.every(r=>r.T.length===4),'unlocked roster solve');
  out.full={seconds:(performance.now()-t)/1000,teams:R.length,checks:R.n,top:R[0].e.tot,refined:R[0].joint};
  for(const mode of [0,1,2]){
   Object.assign(AQ,{m:2,sfMode:mode,a:3,boss:2,pin:[],out:[],mp:2});
   const t=performance.now(),R=sfBuild();
   assert(R.teams.length&&R.teams.every(r=>r.T.length===4&&new Set(r.T.map(c=>c.row)).size===4),'farm build '+mode);
   assert(R.teams.every(r=>r.ws.flat().length===new Set(r.ws.flat().map(x=>x[0])).size),'farm weapon uniqueness');
   out['farm'+mode]={seconds:(performance.now()-t)/1000,top:R.teams[0].rd,teams:R.teams.length};
  }

 }
 return out;
})()`,ctx);
 console.log(result);
})().catch(e=>{console.error(e);process.exitCode=1});
