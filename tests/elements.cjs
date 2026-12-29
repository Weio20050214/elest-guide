const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const noop=()=>{}, node={addEventListener:noop,querySelector:()=>node,querySelectorAll:()=>[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},value:'',setAttribute:noop,appendChild:noop,replaceChildren:noop};
const ctx=vm.createContext({console,performance,setTimeout,clearTimeout,URL,AbortController,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/assets/battle-engine.v2.json','utf8'))}),localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>node,querySelectorAll:()=>[],getElementById:()=>node,addEventListener:noop,body:node,createElement:()=>node,documentElement:node},addEventListener:noop,history:{replaceState:noop,pushState:noop},location:{hash:'',search:'',href:'http://localhost'},scrollTo:noop,requestAnimationFrame:noop,window:null});
ctx.window=ctx;
for(const f of ['db.v9.js','roster.v1.js','assist-unlock.v1.js','combat-rules.v3.js','skill-audit.v1.js'])vm.runInContext(fs.readFileSync(root+'/assets/'+f,'utf8'),ctx,{filename:f});
const html=fs.readFileSync(root+'/index.html','utf8'),code=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).sort((a,b)=>b.length-a.length)[0];
// Exclude late DOM startup; combat and roster setup is real production code.
vm.runInContext(code.slice(0,code.indexOf('try{history.replaceState({i:0}')) ,ctx,{filename:'index.html'});
if(!process.argv[2]){
 for(let a=1;a<=5;a++)for(const mode of ['normal','farm']){
  require('node:child_process').execFileSync(process.execPath,[__filename,String(a),mode],{stdio:'inherit'});
 }
 process.exit(0);
}
ctx.aTest=Number(process.argv[2]);
ctx.modeTest=process.argv[3];
(async()=>{await vm.runInContext(`(async()=>{
await Battle.load();
const a=aTest,boss=[0,3,1,2,5,4][a],ok=(x,s)=>{if(!x)throw Error(s)};
function legal(r){
 ok(r.T.length===4&&new Set(r.T.map(c=>c.row)).size===4,'team');
 const w=r.ws.flat().map(x=>x[0]),s=r.as.filter(Boolean);
 ok(new Set(w).size===w.length&&new Set(s).size===s.length,'duplicate');
 ok(r.ws.every((l,i)=>l.length<=r.T[i].w&&l.every(([id,st])=>W[id].o===st&&canW(r.T[i],DB.AW[id]))),'gear');
 ok(s.every(j=>asl().includes(j)&&!r.T.some(c=>c.id===j||CM[c.id]?.i.includes(j))),'assist');
}
if(modeTest==='farm'){
 for(const sfMode of [0,1,2,3]){
  Object.assign(AQ,{a,boss,m:2,sfMode,pin:[],out:[],joint:1});
  const {teams,emptyReason}=sfBuild();
  console.log(a,'farm',sfMode,teams.length,teams[0]?.rd,teams[0]?.T.map(c=>c.id).join(),emptyReason);
  ok(teams.length||emptyReason,'missing reason');
  if(sfMode===1){
   ok(teams.length&&teams[0].rd>0,'one turn missing');
   if(a===3)ok(!teams[0].T.some(c=>c.id==='4081')&&teams[0].rd>0&&teams[0].T.some(c=>c.t.some(t=>t&&t[0]!=null)),'shape-only finisher');
   for(const r of teams){
    const D=sfDmg(r);
    ok(sfDmgHtml(r).includes('四人直接輸出占比'),'share missing');
    for(const c of D.cells)ok(Math.abs(c.direct.reduce((v,x)=>v+x,0)-c.total)<Math.max(1,c.total*1e-7),'share sum');
   }
  }
  for(const r of teams){legal(r);ok(r.M.a===a&&Number.isFinite(r.rd),'farm score')}
 }
 return;
}
for(const mp of [2,1]){
 const O={a,boss,bc:[],bsp:0,lv:0,mp,mpReady:true,pin:[],out:[],mix:1,combo:85,V:AVO,pure:1,joint:1};
 const R=await solve(O),r=R[0];
 ok(r&&r.e.dom===a&&r.e.tot>0,'missing top');
 for(const x of R){legal(x);ok(Number.isFinite(x.e.tot),'damage')}
 let best=jointClean(r.T,r.P,O,r.ws,r.as);
 for(const c of growthPool(O)){
  if(c.a!==a||wash(c,a)||r.T.some(x=>x.row===c.row))continue;
  for(let i=0;i<4;i++){
   const T=r.T.slice();T[i]=c;
   const alt=jointClean(T,r.P,O,r.ws,r.as);
   if(alt&&alt.e.dom===a&&questOrder(alt,best,O)<-1e-8)best=alt;
  }
 }
 ok(best.e.tot<=r.e.tot*1.000001,'missed swap');console.log(a,mp,R.length,r.T.map(c=>c.id).join(),r.e.tot,best.T.map(c=>c.id).join(),best.e.tot);
}
})()`,ctx)})().catch(e=>{console.error(e);process.exitCode=1});
