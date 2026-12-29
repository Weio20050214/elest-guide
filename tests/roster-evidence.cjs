const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const noop=()=>{}, node={addEventListener:noop,querySelector:()=>node,querySelectorAll:()=>[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},value:'',setAttribute:noop,appendChild:noop,replaceChildren:noop};
const ctx=vm.createContext({console,performance,setTimeout,clearTimeout,URL,AbortController,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/assets/battle-engine.v2.json','utf8'))}),localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>node,querySelectorAll:()=>[],getElementById:()=>node,addEventListener:noop,body:node,createElement:()=>node,documentElement:node},addEventListener:noop,history:{replaceState:noop,pushState:noop},location:{hash:'',search:'',href:'http://localhost'},scrollTo:noop,requestAnimationFrame:noop,window:null});
ctx.window=ctx;
for(const f of ['db.v9.js','roster.v1.js','assist-unlock.v1.js','combat-rules.v3.js','skill-audit.v1.js'])vm.runInContext(fs.readFileSync(root+'/assets/'+f,'utf8'),ctx,{filename:f});
const html=fs.readFileSync(root+'/index.html','utf8'),code=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).sort((a,b)=>b.length-a.length)[0];
// Exclude late DOM startup; combat and roster setup is real production code.
vm.runInContext(code.slice(0,code.indexOf('try{history.replaceState({i:0}')) ,ctx,{filename:'index.html'});
const report=vm.runInContext(`(()=>{
 const list=pool(),models=new Map(list.map(c=>[c.id,c]));
 const chars=teamCoverage(false).forms.map(id=>{
 const c=models.get(id),d=c?.checkedSkills;
 return {id,name:N(id),model:!!c,level:roster.levels[CM[id]?.b]||null,sources:d?.sources||[],note:d?.note||null,assist:asl().includes(id)};
 });
 const weapons=DB.WE.filter(w=>w.o).map(w=>({id:w.i,name:w.n,rank:w.o,model:!!DB.AW[w.i]}));
 const assists=asl().map(id=>({id,name:N(id),rule:!!Aid46.rules[id]}));
 return {scope:"網站預設清單，未讀取裝置或雲端覆寫。來源欄不代表倍率已驗證。",chars,weapons,assists};
})()`,ctx);
console.log(JSON.stringify(report,null,2));
