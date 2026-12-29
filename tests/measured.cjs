const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const noop=()=>{}, node={addEventListener:noop,querySelector:()=>node,querySelectorAll:()=>[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},value:'',setAttribute:noop,appendChild:noop,replaceChildren:noop};
const ctx=vm.createContext({console,performance,setTimeout,clearTimeout,URL,AbortController,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/assets/battle-engine.v2.json','utf8'))}),localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>node,querySelectorAll:()=>[],getElementById:()=>node,addEventListener:noop,body:node,createElement:()=>node,documentElement:node},addEventListener:noop,history:{replaceState:noop,pushState:noop},location:{hash:'',search:'',href:'http://localhost'},scrollTo:noop,requestAnimationFrame:noop,window:null});
ctx.window=ctx;
for(const f of ['db.v9.js','roster.v1.js','assist-unlock.v1.js','combat-rules.v3.js','skill-audit.v1.js'])vm.runInContext(fs.readFileSync(root+'/assets/'+f,'utf8'),ctx,{filename:f});
const html=fs.readFileSync(root+'/index.html','utf8'),code=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).sort((a,b)=>b.length-a.length)[0];
// Exclude late DOM startup; combat and roster setup is real production code.
vm.runInContext(code.slice(0,code.indexOf('try{history.replaceState({i:0}')) ,ctx,{filename:'index.html'});
// Real production search, no mocked damage functions. Values from no-MP dummy recordings.
vm.runInContext(`(async()=>{
 await Battle.load();
 const check=(x,msg)=>{if(!x)throw Error(msg)};
 const near=(x,y)=>check(Math.abs(x-y)<.001,x+' != '+y);
 const O={mp:2,boss:2,a:2,bc:[],combo:5,extraPieces:30,V:AVO,sfMode:1,mpReady:true,
  bsp:0,lv:0,pin:['5985','4975','5725'],out:[],mix:1,pure:1,joint:1};
 const L=growthPool(O),unit=id=>L.find(c=>c.id===String(id));
 const g=unit(5695),p=g.h[2],m=unit(5985),ka=unit(5987),po=unit(5522);
 const speed=(T,opt,P)=>sfDmg({T,O:opt,as:T.map(()=>null),ws:T.map(()=>[]),probe:true,pattern:P}).cells.find(x=>x.boss===opt.boss);
 // Corinna is stored under the catalogue's temporary ID. No writes to inventory.
 const row=CM.c1;
 const current=poolEntry(row,'c1',false),max=poolEntry(row,'c1',true);
 check(current.p===5&&current.lv===1&&current.q===438&&!current.awakened,'current panel');
 check(max.w===2&&max.g===1&&max.awakened&&max.lv===99,'ideal unlocks');
 check(autoTap(current).length===0&&autoTap(max)[0]===0,'automatic S1 timing');
 check(current.h.join()==='001020,0010203040,1001112131415112','shapes');
 for(const [profile,soul] of [[current,120],[max,500]]){
  check(!profile.t.some(Boolean),'no guessed damage');
  for(const mp of [1,2]){
   const fire=unit(744),o={...O,a:1,mp,boss:1,extraPieces:0},pat=fire.h[0];
   const e=tev([profile,fire],pat,o);
   near(e.dm[0],0); near(e.best.Z.s[9]-tev([fire],pat,o).best.Z.s[9],soul);
   near(tev([g,m,profile],p,{...O,mp}).tot,tev([g,m],p,{...O,mp}).tot);
   check((e.bits&8)!==0,'seal immunity');
   check(memberBits(profile,[2],o)&1,'piercing');
   near(speed([profile],{...o,sfMode:0},null).total,0);
   near(speed([profile,fire],o,pat).total,e.tot);
  }
 }
 for(const [water,combo,actual] of [[39,5,313875],[45,9,362475],[48,10,386775]]){
  const o={...O,combo,extraPieces:water-9};
  near(1125*1.5*6*(7+.8*(water-9)),actual);
  near(tev([g],p,o).tot,actual);
  near(speed([g],o,p).total,actual);
  near(speed([g],o,p).parts[0].d,actual);
  near(tev([g],p,{...o,combo:97}).tot,actual);
  near(tev([g],p,{...o,mp:1,multiPieces:39}).tot,0);
  near(tev([g],p,{...o,mp:0}).tot,0);
  near(tev([g],p,{...o,multiPieces:39}).tot,actual);
 }
 for(const extraPieces of [0,20,21,29,40,99])near(tev([g],p,{...O,extraPieces}).tot,0);
 near(speed([g],{...O,sfMode:0},null).total,0);
 near(tev([g],g.h[0],O).tot,0);
 near(gefionFit(g,2,O,3,p),0);
 near(piecePower(g,g.b.find(op=>op[0]==='x'),29),1);
 near(piecePower(g,g.b.find(op=>op[0]==='x'),30),6);
 near(tev([{...g,q:2250}],p,O).tot,627750);
 near(tev([m,g],p,O).tot,313875*1.5*1.5);
 const pack=ops=>[exPack(ops.find(o=>o[0]==='e'))], ex=pack(m.k[1]);
 for(const [main,extra] of [[41149568,20574784],[54882768,27441384]])near(main*(exWeight(ex,0,1)-1),extra);
 near(exWeight(ex,29,2),2.5); near(exWeight(ex,30,1),1);
 near(exWeight(pack(ka.b),0,1)*687997056,4127982336);
 near(exWeight(pack(ka.b),1,1),1);
 near(exWeight(pack(po.b),0,5,true),15);
 near(exWeight(pack(po.b),0,5)*44185600,5*44185600+10*22092800);
 near(exWeight(pack(po.b),5,1),1);
 check(!g.t[2][0]&&!ka.t[2][0]&&!m.k[2].some(o=>o[0]==='b'),'no universal guesses');
 for(const mp of [1,2]){
  const wood={...O,mp,a:3,boss:3,extraPieces:0};
  const solo=tev([po],po.h[0],wood);
  near(solo.hitCount,15); near(solo.best.m,10);
  const both=tev([ka,po],po.h[0],wood);
  near(both.hitCount,20);
 }
 for(const all of [0,1]){
  const o={...O,all},ids=[...o.pin,'5695','3088','3577','3026','2167','3273','2564','766','1648'];
  o.pool=growthPool(o).filter(c=>ids.includes(c.id));
  const [r]=await solve(o),i=r.T.findIndex(c=>c.id==='5695');
  check(i>=0&&r.e.dm[i]>0&&r.z>0&&o.keep[2][0].T.some(c=>c.id==='5695'),'candidate rank');
  const off=jointEval(r.T,r.P,{...o,extraPieces:29},r.ws,r.as);
  check(off.e.dm[i]===0&&off.s<r.s,'joint scoring');
  near(jointEval(r.T,r.P,o,r.ws,r.as).e.tot,r.e.tot);
  console.log({all,damage:r.e.tot,score:r.z,unit:r.e.dm[i]});
 }
})()`,ctx).catch(e=>{console.error(e);process.exitCode=1});
