const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const noop=()=>{}, node={addEventListener:noop,querySelector:()=>node,querySelectorAll:()=>[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},value:'',setAttribute:noop,appendChild:noop,replaceChildren:noop};
const ctx=vm.createContext({console,performance,setTimeout,clearTimeout,URL,AbortController,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/assets/battle-engine.v2.json','utf8'))}),localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>node,querySelectorAll:()=>[],getElementById:()=>node,addEventListener:noop,body:node,createElement:()=>node,documentElement:node},addEventListener:noop,history:{replaceState:noop,pushState:noop},location:{hash:'',search:'',href:'http://localhost'},scrollTo:noop,requestAnimationFrame:noop,window:null});
ctx.window=ctx;
for(const f of ['db.v9.js','roster.v1.js','assist-unlock.v1.js','combat-rules.v3.js','skill-audit.v1.js'])vm.runInContext(fs.readFileSync(root+'/assets/'+f,'utf8'),ctx,{filename:f});
const html=fs.readFileSync(root+'/index.html','utf8'),code=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).sort((a,b)=>b.length-a.length)[0];
// Exclude late DOM startup; combat and roster setup is real production code.
vm.runInContext(code.slice(0,code.indexOf('try{history.replaceState({i:0}')) ,ctx,{filename:'index.html'});
ctx.elestHdIcons={render:(type,id,n,raw)=>raw};
vm.runInContext(`(async()=>{
 await Battle.load();
 const byId=Object.fromEntries(pool().map(c=>[c.id,c]));
 const ty=byId[1453],ix=byId[1513],cr=byId[1554];
 if(skillPower(ty,0,{bsp:5})!==9||skillPower(ty,0,{})!==4.5||tev([ty],ty.h[2],{bc:[]}).tot!==0)throw Error('delayed attack incorrectly counted');
 if(skillFixed(cr,1,[cr])!==4000||cr.t[2]||ix.t[2][0]!==6.75)throw Error('partial data');
 for(const id of [650,826,3322,3323])if(!DB.verifiedPreviews[id]||byId[id])throw Error('unknown rates');
 for(const c of [ty,ix,cr]){
  const o={mp:2,bc:[],combo:85,ws:[[]],sfMode:1};
  if(!sfDmg({T:[c],as:[null],ws:[[]],O:o}).cells.every(x=>Number.isFinite(x.total)))throw Error('speed skill');
  if(!rosterSkillDetails(c).includes('actionskill_'))throw Error('skill evidence')
 }
 console.log('normal form evidence passed');
 for(const id of ['4296','2002','3322','c1']){
  const all=id==='c1';
  const o={all,pin:[id],out:[],a:0,mp:2,bc:[],mix:0,combo:85,V:AVO};
  const list=growthPool(o),c=list.find(x=>x.id===id);
  if(!c||!teamMatches(searchableForms(all),id).includes('data-team-pin'))throw Error('not searchable '+id);
  const t=gen(c.a,list,o).next().value;
  const r=equip(t,tops(t,o)[0],o);
  if(!Number.isFinite(r.e.tot)||!comparisonText(r,r).includes(c.draft||c.supportNote?'缺少':r.e.tot?'0.0%':'未固定時'))throw Error('compare '+id);
  if(id==='c1'&&(!rOk(c,{rx:[4]})||rOk(c,{rx:[5]})||c.p!==5))throw Error('Corinna is God');
 }
 for(const id of ['4296','2002','3322']){
  Object.assign(AQ,{a:0,m:2,pin:[id],aid:null,sfMode:0});
  const runs=sfBuild().teams;
  if(!runs.length||runs.some(r=>!r.T.some(c=>c.id===id)))throw Error('speed '+id)
 }
 AQ.m=0;
 console.log('pin search, draft, comparison, speed passed');
 for(const [id,a,aid,mp,joint] of [['4296',4,null,2,1],['2002',3,null,1,0],['3322',4,null,2,1],['5987',3,'5833',2,1],['5987',3,'k5081',1,1]]){
  const O={a,mp,mpReady:true,boss:0,pin:[id],out:[],all:false,bc:[],mix:0,combo:85,V:AVO,pure:0,joint,aid};
  const R=await solve(O);console.log({id,aid,count:R.length,checks:R.n});
  if(!R.length||R.some(r=>!r.T.some(c=>c.id===id)||aid&&!r.as.includes(aid)))throw Error('missing pin '+id+' '+aid);
  Object.assign(AQ,{res:R,pin:[id],aid,mp,a});R[0].O=[];if(!aCard(R[0],0).includes(esc(N(id))))throw Error('card');
 }
})()`,ctx).catch(e=>{console.error(e);process.exitCode=1});
