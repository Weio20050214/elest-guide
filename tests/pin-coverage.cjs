const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const noop=()=>{}, node={addEventListener:noop,querySelector:()=>node,querySelectorAll:()=>[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},value:'',setAttribute:noop,appendChild:noop,replaceChildren:noop};
const ctx=vm.createContext({console,performance,setTimeout,clearTimeout,URL,AbortController,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/assets/battle-engine.v2.json','utf8'))}),localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>node,querySelectorAll:()=>[],getElementById:()=>node,addEventListener:noop,body:node,createElement:()=>node,documentElement:node},addEventListener:noop,history:{replaceState:noop,pushState:noop},location:{hash:'',search:'',href:'http://localhost'},scrollTo:noop,requestAnimationFrame:noop,window:null});
ctx.window=ctx;
for(const f of ['db.v9.js','roster.v1.js','assist-unlock.v1.js','combat-rules.v3.js','skill-audit.v1.js'])vm.runInContext(fs.readFileSync(root+'/assets/'+f,'utf8'),ctx,{filename:f});
const html=fs.readFileSync(root+'/index.html','utf8'),code=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).sort((a,b)=>b.length-a.length)[0];
// Exclude late DOM startup; combat and roster setup is real production code.
vm.runInContext(code.slice(0,code.indexOf('try{history.replaceState({i:0}')) ,ctx,{filename:'index.html'});
ctx.allTest=process.env.ALL==='1';ctx.mpTest=Number(process.env.MP||2);
vm.runInContext(`(async()=>{
 await Battle.load();
 const all=allTest, ids=searchableForms(all),L=pool(all),results={all,mp:mpTest,total:ids.length,modeled:0,draft:0,blocked:[],fail:[]};
 for(const id of ids){
  const row=rosterById[id],c=poolEntry(row,id,all,true);
  if(!c){results.blocked.push(id);continue}
  try{
   const O={mp:mpTest,mpReady:true,a:0,boss:0,pin:[id],out:[],all,bc:[],mix:0,combo:85,V:AVO,pure:0};
   const idx=L.findIndex(t=>t.row===c.row),list=L.slice();if(idx<0)list.push(c);else list[idx]=c;
   if(fixedForm(row,all,new Set([id]))!==id)throw Error('wrong form');
   const a=c.a===9?3:c.a;
   const T=gen(a,list,O).next().value;
   if(!T||!T.some(x=>x.id===id)||new Set(T.map(x=>x.row)).size!==4)throw Error('no legal team');
   const P=tops(T,O)[0];if(!P)throw Error('shape');
   const e=tev(T,P,O);if(!Number.isFinite(e.tot))throw Error('nonfinite');
   if(!all||id==='4296'||id==='2002'){
    const r=equip(T,P,O),ws=r.ws.flat(),as=r.as.filter(Boolean);
    if(!Number.isFinite(r.e.tot)||new Set(ws.map(x=>x[0])).size!==ws.length||new Set(as).size!==as.length||as.some(j=>T.some(t=>rosterById[t.id].i.map(String).includes(j))))throw Error('invalid equipment');
    if(!r.ws.every((w,i)=>w.length<=r.T[i].w&&w.every(([j,st])=>canW(r.T[i],DB.AW[j])&&(all||W[j].o===st))))throw Error('rank or slot');
    if(c.draft&&r.as[r.T.findIndex(x=>x.id===id)])throw Error('draft assist')
   }
   results[c.draft?'draft':'modeled']++;
  }catch(err){results.fail.push([id,err.message]);if(results.fail.length===5)break}
 }
 console.log(results);if(results.fail.length)throw Error('coverage');
})()`,ctx).catch(e=>{console.error(e);process.exitCode=1});
