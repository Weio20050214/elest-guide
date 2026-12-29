const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const noop=()=>{}, node={addEventListener:noop,querySelector:()=>node,querySelectorAll:()=>[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},value:'',setAttribute:noop,appendChild:noop,replaceChildren:noop};
const ctx=vm.createContext({console,performance,setTimeout,clearTimeout,URL,AbortController,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/assets/battle-engine.v2.json','utf8'))}),localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>node,querySelectorAll:()=>[],getElementById:()=>node,addEventListener:noop,body:node,createElement:()=>node,documentElement:node},addEventListener:noop,history:{replaceState:noop,pushState:noop},location:{hash:'',search:'',href:'http://localhost'},scrollTo:noop,requestAnimationFrame:noop,window:null});
ctx.window=ctx;
for(const f of ['db.v9.js','roster.v1.js','assist-unlock.v1.js','combat-rules.v3.js'])vm.runInContext(fs.readFileSync(root+'/assets/'+f,'utf8'),ctx,{filename:f});
const html=fs.readFileSync(root+'/index.html','utf8'),code=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).sort((a,b)=>b.length-a.length)[0];
// Exclude late DOM startup; combat and roster setup is real production code.
vm.runInContext(code.slice(0,code.indexOf('try{history.replaceState({i:0}')) ,ctx,{filename:'index.html'});
vm.runInContext(`(()=>{
 const ok=(v,msg)=>{if(!v)throw Error(msg)};
 const c=pool(true).find(c=>c.id==='5838');
 ok(c.k[2][0][1]===6&&!c.k[2][0][5],'Libra S3 base');
 Object.assign(AQ,{m:0,mpRound:5,mpNet:13,multiPieces:71,mpCeil:100,mp:1});
 ok(Battle.config().multiPieces===100&&Battle.config().turn===5,'capped growth');
 ok(roundMP(10,-4,0,5)===0&&roundMP(71,13,0,5)===123,'net gain and consumption');
 AQ.mp=2;
 ok(Battle.config().turn===1&&!scenarioFields(),'no MP mode');
 const unit={t:[[4]],skillPower:[{multiPiece:2}]};
 ok(skillPower(unit,0,Battle.config())===4,'stale MP ignored');
 AQ.mp=1;
 ok(skillPower(unit,0,Battle.config())===204,'MP applied');
 const a={miss:[],z:1},b={miss:[1],z:10};
 ok(questOrder(a,b,{bc:[1]})<0&&questOrder(a,b,{bc:[1],pure:1})>0,'coverage priority');
 let n=0;
 for(const x of DB.T){
  const mp=Battle.infer(x.s);if(!mp||x.m.length!==4||!x.u.startsWith('https://x.com/'))continue;
  const r={T:x.m.map(id=>({id}))},label=x.s.replaceAll(' ','_');
  ok(clearMatch(r,label,mp)?.seats===4,'stage '+label);
  ok(!clearMatch(r,label,3-mp)&&!clearMatch(r,label+'ExtraProbe',mp),'wrong stage/mode');
  n++;
 }
 ok(n>0,'no matching records');
 console.log('matched stage and mode',n);
})()`,ctx);
