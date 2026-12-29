const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const noop=()=>{}, node={addEventListener:noop,querySelector:()=>node,querySelectorAll:()=>[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},value:'',setAttribute:noop,appendChild:noop,replaceChildren:noop};
const ctx=vm.createContext({console,performance,setTimeout,clearTimeout,URL,AbortController,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/assets/battle-engine.v2.json','utf8'))}),localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>node,querySelectorAll:()=>[],getElementById:()=>node,addEventListener:noop,body:node,createElement:()=>node,documentElement:node},addEventListener:noop,history:{replaceState:noop,pushState:noop},location:{hash:'',search:'',href:'http://localhost'},scrollTo:noop,requestAnimationFrame:noop,window:null});
ctx.window=ctx;
for(const f of ['db.v9.js','roster.v1.js','assist-unlock.v1.js','combat-rules.v3.js'])vm.runInContext(fs.readFileSync(root+'/assets/'+f,'utf8'),ctx,{filename:f});
const html=fs.readFileSync(root+'/index.html','utf8'),code=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).sort((a,b)=>b.length-a.length)[0];
// Exclude late DOM startup; combat and roster setup is real production code.
vm.runInContext(code.slice(0,code.indexOf('try{history.replaceState({i:0}')) ,ctx,{filename:'index.html'});
(async()=>{await vm.runInContext(`(async()=>{
await Battle.load();
const L=pool(),T=['4081','5919','5988','5987'].map(i=>L.find(x=>x.id===i)),ws=[['498'],['360','251'],['1007'],['458','291']].map(l=>l.map(i=>[i,W[i].o,1])),as=['4909','5833','5608','5559'];
const O={a:3,boss:2,bc:[],bsp:0,lv:0,mp:2,mpReady:true,pin:[],out:[],mix:1,combo:85,V:AVO,pure:1,joint:1};
const check=(v,msg)=>{if(!v)throw Error(msg)};
const P='20112131021222324213233324';
const original=jointClean(T,P,O,ws,as);
check(original.e.hitCount===35 && original.e.tot===86197365000000,'wood team baseline changed');
check(contributionInfo(original).includes('0.16%'),'personal share');
for(const [id,hits] of [['5989',18],['5990',35]]){
 const alt=jointClean([L.find(c=>c.id===id),...T.slice(1)],P,O,ws,as);
 check(alt.e.hitCount===hits && alt.e.tot>original.e.tot,'same pattern swap '+id);
}
for(const mp of [1,2]){
 const [best]=await solve({...O,mp});
 check(best.e.tot>original.e.tot && !best.T.some(c=>c.id==='4081'),'recheck pattern mp='+mp);
 const pin=T.map(c=>c.id);
 const [fixed]=await solve({...O,mp,pin});
 check(pin.every(id=>fixed.T.some(c=>c.id===id)),'respect pins mp='+mp);
 console.log('Passed',mp,best.T.map(c=>c.id),best.e.tot);
}
})()`,ctx)})().catch(e=>{console.error(e);process.exitCode=1});
