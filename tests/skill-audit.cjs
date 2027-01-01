const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const noop=()=>{}, node={addEventListener:noop,querySelector:()=>node,querySelectorAll:()=>[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},value:'',setAttribute:noop,appendChild:noop,replaceChildren:noop};
const ctx=vm.createContext({console,performance,setTimeout,clearTimeout,URL,AbortController,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/assets/battle-engine.v2.json','utf8'))}),localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>node,querySelectorAll:()=>[],getElementById:()=>node,addEventListener:noop,body:node,createElement:()=>node,documentElement:node},addEventListener:noop,history:{replaceState:noop,pushState:noop},location:{hash:'',search:'',href:'http://localhost'},scrollTo:noop,requestAnimationFrame:noop,window:null});
ctx.window=ctx;
for(const f of ['db.v9.js','field-data.v1.js','roster.v1.js','assist-unlock.v1.js','combat-rules.v3.js','skill-audit.v1.js'])vm.runInContext(fs.readFileSync(root+'/assets/'+f,'utf8'),ctx,{filename:f});
const html=fs.readFileSync(root+'/index.html','utf8'),code=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).sort((a,b)=>b.length-a.length)[0];
// Exclude late DOM startup; combat and roster setup is real production code.
vm.runInContext(code.slice(0,code.indexOf('try{history.replaceState({i:0}')) ,ctx,{filename:'index.html'});
vm.runInContext(`(()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 const catalog=DB.CH.flatMap(c=>c.i.map(String)).filter(i=>/^\\d+$/.test(i));
 check(catalog.length===Object.keys(audit.f).length,'catalog coverage');
 let slots=0,modeRuns=0,blocked=0,known=0;
 for(const i of catalog){
  const row=audit.f[i];
  check(row&&row[0].some(Boolean),'missing '+i);
  const detail=auditDetails(i);
  row[0].forEach((sid,k)=>{
   if(!sid)return;
   slots++;
   check(audit.s[sid]&&detail.includes('actionskill_'+sid+'/'),'link '+i+' '+k);
  });
 }
 check(slots===audit.stats.slots,'slot mismatch');
 for(const [id,u] of Object.entries(DB.AU)){
  const c={id,...combatUnit(id,u)};
  for(let k=0;k<3;k++){
   const t=u.t[k],r=audit.f[id][1][k];if(!t)continue;
   if(Array.isArray(r)){known++;check(t[0]===r[0]&&t[1]===r[1],'source mismatch '+id)}
   else {blocked++;check(t[0]==null,'unattributed '+id)}
  }
  for(const mp of [1,2]){
   const O={mp,multiPieces:39,extraPieces:4,boss:1,combo:85,bc:[],V:AVO,bindCleared:1};
   for(const p of c.h.filter(Boolean)){
    const e=tev([c],p,O);
    check(Number.isFinite(e.tot)&&e.tot>=0,'quest '+id);
    for(const k of e.fd[0])if(c.t[k]&&c.t[k][0]==null)check(skillPower(c,k,O)===0,'unknown '+id);
    modeRuns++;
   }
   for(const sfMode of [0,1]){
    const d=sfDmg({T:[c],as:[null],ws:[[]],O:{...O,sfMode}});
    check(d.cells.length===5&&d.cells.every(cell=>Number.isFinite(cell.total)&&cell.total>=0),'speed '+id);
    modeRuns++;
   }
  }
 }
 const w=DB.AU['4975'],water=DB.AU['5695'],buff=DB.AU['5985'];
 check(skillPower(w,2,{mp:1,extraPieces:4,multiPieces:39})===4.5,'Halley extra pieces');
 check(!buff.k[2].some(o=>o[0]==='b')&&water.t[2][0]==null,'old water estimates');
 check(known===audit.stats.applied,'coefficient count');
 console.log({forms:catalog.length,slots,known,blocked,modeRuns});
})()`,ctx);
