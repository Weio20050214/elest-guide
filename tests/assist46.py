import os;os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public'))
from playwright.sync_api import sync_playwright
import json,threading,http.server
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=srv.serve_forever,daemon=True).start()
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox'])
t=b.new_page(viewport=dict(width=390,height=844))
t.set_default_timeout(45000)
t.on('pageerror',lambda e:print('ERROR',e))
t.on('dialog',lambda d:(print(d.message),d.dismiss()))
t.route('https://**',lambda r:r.abort())
t.set_default_timeout(25000)
t.set_default_timeout(60000)
errs=[]
t.on('pageerror',lambda e:errs.append(str(e)))
t.goto('http://127.0.0.1:%s/'%srv.server_port)
print(t.evaluate("""async()=>{
 const ok=(v,m)=>{if(!v)throw Error(m)},a=Aid46,all=asl(),ids=Object.keys(a.rules);
 ok(ids.length===46&&ids.every(j=>all.includes(j)),'roster');
 const get=(j,opts={},el=3,p=6)=>a.get(String(j),{p,a:el},el,opts);
 const strict={sfMode:0,strict:true},tap={sfMode:0,strict:false};
 for(const id of ids)for(const mode of [strict,tap,{sfMode:1},{mp:1},{mp:2}]){
  for(const el of [1,2,3,4,5,9])for(const p of [1,4,5,6,7]){
   const x=get(id,mode,el,p);if(x)ok(Number.isFinite(x.u)&&Array.isArray(x.ops),id)
  }
 }
 for(const j of [5838,4908,5386,5456,5917,5894,5703])ok(!get(j,tap,4,4),j);
 for(const j of [5761,5385,5987,4911,5988,5985,5919,5593,5697])ok(!get(j,strict),j);
 ok(get(5988,tap).u===5&&get(5988,tap,1,1).u===3,'heal');
 ok(!get(5559,{},1,7)&&get(5559).ops[0][3]===3&&!get(5793)&&get(5793,{},1,7).ops[0][3]===1,'EX hosts');
 ok(get(5109,{bsp:4},3,5).ops[0][2]===100&&get(5109,{bsp:4}).ops[0][2]===75&&!get(5109).ops.length,'killer');
 ok(!get(5672)&&get(4838,{},2).ops.length&&!get(4838,strict,5).w,'weather');
 ok(a.combo([get(5987).ops,get(5761).ops,get(5385).ops])===15&&get(5987,{},4).ops[0][1]===3,'combos');
 ok(get(5626,{turn:10})&&!get(5626,{turn:11}),'expiry');
 ok(!get('k5081',{mp:2})&&get('k5081',{mp:1})&&!get('k5081',{mp:0}),'MP');
 const roster=new Map(pool(0).map(c=>[c.id,c]));
 const T=['2862','1830','767','1800'].map(id=>roster.get(id)),O={boss:2,combo:85,bc:[],V:AVO};
 ok(T.every(Boolean),'wood stacking fixture');
 const P=tops(T).filter(p=>tev(T,p,O).tot>0&&!tev(T,p,O).best.capped).sort((a,b)=>tev(T,b,O).tot-tev(T,a,O).tot)[0];
 const ratios=[[],['5626'],['4910'],['5626','4910']].map(list=>tev(T,P,O,list.map((j,i)=>sfAssistOps(j,T[i],3))).tot);
 ok(ratios[3]>Math.max(...ratios.slice(0,3))&&Math.abs(ratios[3]/ratios[2]-2)<1e-6,'stack');
 const sample=[2884,5768,3374,6751],wood={...T[0],a:3,b:[],o:[],f:0,v:0,l:null,k:[[],[],[]],h:['00102030','0010203040','001020304050'],t:[[1,1,0,0,0,9.99,0],null,null]};
 for(const [i,list] of [[],['5626'],['4910'],['5626','4910']].entries()){
  const estimate=tev([wood],wood.h[0],{...O,boss:0},[list.flatMap(j=>sfAssistOps(j,wood,3))]);
  const base=tev([wood],wood.h[0],{...O,boss:0});
  ok(Math.abs(estimate.tot/base.tot*sample[0]-sample[i])<3,'measured damage '+i)
 }
 const duo=['2901','4030'].map(id=>pool(0).find(c=>c.id===id));
 const line='00102030',baseHit=tev([duo[1]],line,O).tot;
 for(const [pumpkin,observed] of [[false,[4382,4384,4384]],[true,[7268,7270]]]){
  const hit=tev(duo,line,O,pumpkin?[sfAssistOps('5626',duo[0],3)]:[]);
  ok(hit.fd.every(f=>f.join()==='0')&&baseHit>0,'harvest and single attack');
  const estimate=2884*hit.dm[1]/baseHit;
  ok(observed.every(v=>Math.abs(v-estimate)<4),'harvest calibration '+estimate)
 }
 const pick=equip(T,P,{...O,mp:2,xa:new Set(['5626'])});ok(!pick.as.includes('5626')&&!pick.as.includes('k5081'),'exclusions');
 await Battle.load();
 const selections=[];
 for(const mp of [1,2]){
  const team=['5522','5919','5988','5987'].map(id=>pool(0).find(c=>c.id===id));
  const pattern=tops(team).sort((a,b)=>tev(team,b,O).tot-tev(team,a,O).tot)[0];
  const r=equip(team,pattern,{...O,mp,mpReady:true});
  ok(new Set(r.as.filter(Boolean)).size===r.as.filter(Boolean).length&&!r.as.some(j=>team.some(c=>c.id===j)),'duplicate');
  if(mp===2)ok(!r.as.includes('k5081'),'MP leak');
  selections.push(r.as)
 }
 Object.assign(AQ,{a:3,boss:2,sfMode:0,sfPen:0,all:0,pin:['5987','5832']});
 const r=sfBuild().teams[0],damage=as=>sfDmg({...r,as}).cells[1].total;
 ok(damage(r.as)>damage([]),'optimized speed');
 const run=(ids,as=[],opt={})=>{
  const T=ids.map(id=>pool(0).find(c=>c.id===id)),O={boss:2,sfMode:0,...opt};
  const x={T,O,as,ws:T.map(()=>[])};
  const cell=sfDmg(x).cells[1];
  return {x,cell,v:cell.total};
 };
 const duoTap=['5988','5832'],tri=['5988','5919','5832'],twins=['5987',...duoTap],four=['5987',...tri];
 const samples=[
  [duoTap,[],4508672],[duoTap,['5626'],9017344],
  [tri,[],40256000],[tri,['5626'],80512000],
  [twins,[],259413],[twins,['5626'],264500],[twins,['4910'],267431],[twins,['5626','4910'],272675],
  [four,[],1860340],[four,[null,null,null,'4912'],1918974],[four,[null,null,null,'4910'],1869931],
  [four,[null,null,null,'5559'],2074995],[four,[null,null,null,'5626'],1875765],
  [four,['5626',null,null,'4910'],1885338],[four,['5626',null,null,'5559'],2092199],
  [four,['5626'],1875765],[four,['5559',null,null,'5626'],1875765]
 ];
 for(const [ids,as,total] of samples){
  const {x,cell,v}=run(ids,as);
  ok(total>=4000000?Math.abs(v-total)<1:Math.abs(v/1e4-total)<(total===1885338?100:1),ids+' '+as+' '+v);
  ok(!cell.capped&&cell.parts[0].calibrated,'projection');
  const ops=as.map((j,i)=>j?sfAssistOps(j,x.T[i],3):null);
  for(const mp of [1,2]){
   const y=tev(x.T,'',{...O,mp},ops);
   ok(Math.abs(y.tapDamage-v)<1,'normal vs tap '+mp);
  }
 }
 ok(run(four,['4912']).v===run(four).v,'cat is local');
 ok(run(four,[null,null,null,'5559']).v>run(four,[null,null,null,'4912']).v,'EX beats flat ATK');
 ok(r.as[r.T.findIndex(c=>c.id==='5832')]==='5559','speed EX host');
 ok(run(four,[],{strict:true}).v===0,'no preemptive tap');
 ok(!run(four).cell.parts[0].hits[0].hc,'no false cap');
 ok(run(four,['5626'],{turn:11}).v===run(four,[],{turn:11}).v,'expired pumpkin');
 ok(run(four).cell.parts[0].ex===6.5,'13 direct equivalents');
 ok(run(four,[null,null,null,'5559']).cell.parts[0].ex===7.25,'14.5 direct equivalents');
 const burst=run(four,[null,null,null,'5559'],{sfMode:1});
 ok(burst.cell.total>=run(four,[null,null,null,'5559']).v,'include tap before puzzle');
 ok(exWeight([[5,1],[5,1],[1,1],[.75,3]],2,2)===2.75,'only one 75% left');
 const capped=tev([{...wood,q:1e10}],wood.h[0],{...O,cp:true},[get(5559).ops]);
 ok(capped.best.capped&&capped.tot===17500000,'explicit cap before EX');
 for(const mp of [1,2]){
  const {x}=run(four),P=tops(x.T)[0],team=equip(x.T,P,{...O,mp,mpReady:true});
  ok(team.e.tapDamage>0,'rank tap with MP mode '+mp);
  if(team.as.includes('5559'))ok(team.T[team.as.indexOf('5559')].p===6,'human host');
  ok(mp===1||!team.as.includes('k5081'),'no MP only');
 }

 ok(a.guide().includes('皐月れもん')&&a.info(['5626']).includes('10 回合'),'notes');
 return [ids.length,ratios,selections,r.as,damage([]),damage(r.as)]
}"""))
assert not errs,errs
b.close()
