const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const noop=()=>{}, node={addEventListener:noop,querySelector:()=>node,querySelectorAll:()=>[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},value:'',setAttribute:noop,appendChild:noop,replaceChildren:noop};
const ctx=vm.createContext({console,performance,setTimeout,clearTimeout,URL,AbortController,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/assets/battle-engine.v2.json','utf8'))}),localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>node,querySelectorAll:()=>[],getElementById:()=>node,addEventListener:noop,body:node,createElement:()=>node,documentElement:node},addEventListener:noop,history:{replaceState:noop,pushState:noop},location:{hash:'',search:'',href:'http://localhost'},scrollTo:noop,requestAnimationFrame:noop,window:null});
ctx.window=ctx;
for(const f of ['db.v9.js','roster.v1.js','assist-unlock.v1.js','combat-rules.v3.js','skill-audit.v1.js'])vm.runInContext(fs.readFileSync(root+'/assets/'+f,'utf8'),ctx,{filename:f});
const html=fs.readFileSync(root+'/index.html','utf8'),code=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).sort((a,b)=>b.length-a.length)[0];
// Exclude late DOM startup; combat and roster setup is real production code.
vm.runInContext(code.slice(0,code.indexOf('try{history.replaceState({i:0}')) ,ctx,{filename:'index.html'});
// Reproduce both water loadouts. This checks the arithmetic for the configured
// coefficients, not empirical proof of the unknown skill and boost values.
vm.runInContext(`(()=>{
 const L=pool(1),unit=id=>L.find(c=>c.id===String(id));
 const check=(v,message)=>{if(!v)throw Error(message)};
 const near=(x,y)=>Math.abs(x-y)<Math.max(.001,y*1e-10);
 const O={combo:85,mp:2,a:2,boss:1,V:AVO,sfMode:1,bc:[],extraPieces:0};
 const T=[4975,5725,5985,5695].map(unit),P=T[3].h[2];
 const ws=[[['545',1]],[],[],[['375',5],['627',3]]],as=['5626','5559','5988','4838'];
 check(T[3].t[2][0]==null&&!T[2].k[2].some(o=>o[0]==='b'),'unverified water values leaked');
 for(const mp of [1,2]){
  const opt={...O,mp,multiPieces:39,ws};
  check(tev(T,P,opt).dm[3]===0,'unknown quest attack');
  check(sfDmg({T,ws,as,O:opt,probe:true,pattern:P}).cells.every(c=>c.direct[3]===0),'unknown speed attack');
 }
 // Recreate the legacy hypothetical coefficients only in an isolated arithmetic fixture.
 const legacy=(c,rates)=>({...c,skillPower:undefined,t:c.t.map((t,k)=>t&&[rates[k],...t.slice(1)])});
 T[0]=legacy(T[0],[5,15,150]);T[1]=legacy(T[1],[5,60]);
 T[3]=JSON.parse(JSON.stringify(T[3]));T[3].t[2][0]=900;
 T[2]=JSON.parse(JSON.stringify(T[2]));T[2].k[2].push(['b',130,'a2',2,0,0,1,1]);
 const run=(mp,multiPieces,extraPieces)=>{
  const opt={...O,mp,multiPieces,extraPieces,ws};
  const sup=as.map((id,i)=>Aid46.get(id,T[i],2,opt)?.ops);
  const e=tev(T,P,opt,sup),r={T,ws,as,O:opt,probe:true,pattern:P},D=sfDmg(r),C=D.cells[0];
  check(D.P===P&&near(C.total,e.tot)&&near(e.tot,e.dm.reduce((a,b)=>a+b)),'water engines disagree');
  check(C.parts.find(x=>x.i===3).h===e.best.h,'water hit display');
  return e;
 };
 for(const [mode,stored,mp] of [[2,39,0],[1,0,0],[1,1,1],[1,19,19],[1,20,20],[1,29,29],[1,30,30],[1,39,39],[1,75,39]]){
  const e=run(mode,stored,0),n=1+mp;
  check(e.best.h===n&&e.best.Z.x===1,'MP count must not grant the 30-water passive');
  const boost=2+130*(mp>=20?2:1);
  const perHit=705*1.5*900*boost*1.5*1.5*1.5*2;
  check(e.b===boost&&near(e.dm[3],Math.min(perHit,105e8*1.75*1.5)*(n+.5*Math.min(30,n))),'independent water arithmetic');
 }
 check(near(run(2,0,0).tot,1322289663.75),'water 9 pieces');
 check(run(2,0,20).best.Z.x===1&&run(2,0,21).best.Z.x===6,'29/30 water');
 const old=sfDmg({probe:true,pattern:P,T:[T[0],T[1],legacy(unit(2644),[5,5,5]),T[3]],ws,as:['5626','5559','4912','4838'],O});
 check(near(old.cells[0].total,8972265),'old team');
 const count=(id,k,combo,mp=0,spent=0)=>hitTotal(unit(id),k,unit(id).t[k],0,combo,mp,spent);
 check(count(5761,2,4)===1&&count(5761,2,5)===2&&count(5761,2,85)===6,'fire combo');
 check(castEffects(unit(5109),2,{mp:1,multiPieces:14}).length===1&&castEffects(unit(5109),2,{mp:1,multiPieces:15}).length===2,'fire MP');
 check(count(5464,2,85,0)===1&&count(5464,2,85,42)===15,'wood MP');
 check(ampValue('5919',2,unit(5919).k[2][0],19)===5&&ampValue('5919',2,unit(5919).k[2][0],20)===10,'wood amp');
 check(ampValue('5984',2,unit(5984).k[2][0],49)===7&&ampValue('5984',2,unit(5984).k[2][0],50)===10,'light amp');
 check(count(5986,2,9)===5&&count(5986,2,10)===10&&count(5986,2,30)===20,'dark combo');
 check(boostCasts('5791',2,85,6)===1&&boostCasts('5791',2,85,14)===3,'dark boost');
 console.log('Water loadouts, MP, EX, piece and combo thresholds passed');
})()`,ctx);
