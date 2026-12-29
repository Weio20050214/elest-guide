const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const noop=()=>{}, node={addEventListener:noop,querySelector:()=>node,querySelectorAll:()=>[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},value:'',setAttribute:noop,appendChild:noop,replaceChildren:noop};
const ctx=vm.createContext({console,performance,setTimeout,clearTimeout,URL,AbortController,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/assets/battle-engine.v2.json','utf8'))}),localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>node,querySelectorAll:()=>[],getElementById:()=>node,addEventListener:noop,body:node,createElement:()=>node,documentElement:node},addEventListener:noop,history:{replaceState:noop,pushState:noop},location:{hash:'',search:'',href:'http://localhost'},scrollTo:noop,requestAnimationFrame:noop,window:null});
ctx.window=ctx;
for(const f of ['db.v9.js','roster.v1.js','assist-unlock.v1.js','combat-rules.v3.js','skill-audit.v1.js'])vm.runInContext(fs.readFileSync(root+'/assets/'+f,'utf8'),ctx,{filename:f});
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
 ok(Battle.config().turn===1&&scenarioFields().includes('noMpRound')&&!scenarioFields().includes('mpOpeningCap'),'no MP mode');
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
vm.runInContext(`(()=>{
 const ok=(v,m)=>{if(!v)throw Error(m)};
 const timeline=mpHistory({multiPieces:20,mpOpeningCap:5,mpGrowth:3,mpCeil:10,mpNet:1},4);
 ok(timeline.map(s=>s.value).join()==='5,6,7,8'&&timeline[0].lost===15&&timeline[3].cap===10,'no phantom MP carry');
 const c=pool(true).find(c=>c.id==='5847');
 ok(combatOps(c,[c],{leaderCount:4}).at(-1)[2]===80&&combatOps(c,[c],{}).length===0,'Colapser board count');
 const own=pool()[0],key=searchKey();
 atkProfile[atkKey(own.id,false)]=1234;
 ok(withStats(own,false).q===1234&&withStats(own,true)===own&&searchKey()!==key,'isolate ATK');
 delete atkProfile[atkKey(own.id,false)];
 AQ.mp=2;AQ.noMpRound=4;
 ok(Battle.config().turn===4&&Battle.config().opened,'no MP later round');
 AQ.noMpRound=1;
 const base=searchKey();AQ.bc.add('cp');ok(searchKey()!==base,'mechanic cache');
 AQ.bc.delete('cp');ok(searchKey()===base,'restored key');
 for(let i=0;i<7;i++){AQ.extraPieces=i;rememberSearch(searchKey(),[i])}
 ok(searchMemo.size===4,'cache bounded');
})()`,ctx);
vm.runInContext(`(()=>{
 const ok=(v,m)=>{if(!v)throw Error(m)};
 const c=pool(true).find(c=>c.id==='5672');
 for(const [mp,multiPieces,expected] of [[1,30,75],[1,29,50],[2,40,50]]){
  const ops=castEffects(c,2,{mp,multiPieces});
  ok(ops.length===3&&ops.every(op=>op[2]===expected),'dark MP threshold');
 }
 ok(knownStageBoss('プロキオンの試練レベルオーダー113Very Hard')===2&&!knownStageBoss('プロキオンの試練レベルオーダー110'),'boss check');
 ok(!freshBattle().multiPieces&&freshBattle().mpRound===1&&!freshBattle().sfHP,'stage reset');
 ok(DB.MYT.every(t=>savedTeamCheck(t).includes('data-sg')),'rerun saved example');
 const r={T:pool().filter(c=>c.a===3&&!c.v&&c.id!=='5832').slice(0,4),e:{dom:3},O:[],miss:[]};
 const before=r.T.map(c=>c.q),cards=projectedCards(r);
 ok(cards&&cards.T.some((c,i)=>c.q>before[i])&&r.T.every((c,i)=>c.q===before[i]),'ability card preview leaves original intact');
})()`,ctx);
