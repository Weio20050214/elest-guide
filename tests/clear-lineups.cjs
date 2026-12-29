const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const noop=()=>{}, node={addEventListener:noop,querySelector:()=>node,querySelectorAll:()=>[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},value:'',setAttribute:noop,appendChild:noop,replaceChildren:noop};
const ctx=vm.createContext({console,performance,setTimeout,clearTimeout,URL,AbortController,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/assets/battle-engine.v2.json','utf8'))}),localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>node,querySelectorAll:()=>[],getElementById:()=>node,addEventListener:noop,body:node,createElement:()=>node,documentElement:node},addEventListener:noop,history:{replaceState:noop,pushState:noop},location:{hash:'',search:'',href:'http://localhost'},scrollTo:noop,requestAnimationFrame:noop,window:null});
ctx.window=ctx;
for(const f of ['db.v9.js','roster.v1.js','assist-unlock.v1.js','combat-rules.v3.js','skill-audit.v1.js'])vm.runInContext(fs.readFileSync(root+'/assets/'+f,'utf8'),ctx,{filename:f});
const html=fs.readFileSync(root+'/index.html','utf8'),code=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).sort((a,b)=>b.length-a.length)[0];
// Exclude late DOM startup; combat and roster setup is real production code.
vm.runInContext(code.slice(0,code.indexOf('try{history.replaceState({i:0}')) ,ctx,{filename:'index.html'});
const stats=vm.runInContext(`(()=>{
 const L=pool(true),O={pin:[],out:[],bc:[],mix:0,mp:1,combo:85,V:AVO};
 const rows=new Set(),examples=new Set();
 for(let a=1;a<=5;a++)for(const T of clearLineups(a,L,O)){
  if(!tops(T,O).some(P=>Number.isFinite(tev(T,P,O).tot)))throw Error('invalid score');
  rows.add(T.map(c=>c.id).sort().join());
 }
 for(const t of DB.T)if(rows.has(t.m.slice().sort().join()))examples.add(t.u);
 for(const id of ['4385','4386','4388','5847']){
  const c=L.find(t=>t.id===id);
  if(!c?.supportNote||c.t.some(Boolean))throw Error('support assumptions');
  const T=DB.T.find(t=>t.m.includes(id)).m.map(j=>L.find(c=>c.id===j));
  const r=equip(T,c.h[1],{...O,all:true});if(!Number.isFinite(r.e.tot)||!teamEvidence(r).includes('monster_'+id))throw Error('sources '+id);
  if(id!=='5847'&&Battle.profile([c],tev([c],c.h[0],O),0).start!==50)throw Error('MP bonus');
 }
 const m=L.find(c=>c.id==='4388'),e=tev([m],m.h[2],O);
 const teams=[...clearLineups(5,L,{...O,pin:['4388']})];
 if(!teams.length||teams.some(t=>!t.includes(m))||[...clearLineups(5,L,{...O,out:['4388']})].some(t=>t.includes(m)))throw Error('pin/out');
 const p=Battle.profile([m],e,4);
 if(p.start!==50||p.limit!==50||e.tot!==0||!e.fd[0].includes(2))throw Error('support-only');
 const test=pool().filter(c=>c.a===5&&c.t[0]&&inn(c.h[0],m.h[2])).find(c=>tev([m,c],m.h[2],O).amp===5);
 if(!test)throw Error('amplifier');
 if(mpTranslation('究極珠','究極ピース')!=='究極珠'||CM['5838'].sk[0][1][0][1].includes('究極珠'))throw Error('MP');
 return {unique:rows.size,posts:examples.size,all:DB.T.length,covered:DB.T.filter(t=>rows.has(t.m.slice().sort().join())).length};
})()`,ctx);
assert(stats.unique>0);console.log(stats)
