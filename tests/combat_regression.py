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
print(t.evaluate("""()=>{
 const ok=(x,m)=>{if(!x)throw Error(m)},near=(x,y)=>Math.abs(x-y)<1e-6;
 const roster=pool(),team=ids=>ids.map(j=>roster.find(c=>c.id===j));
 const T=team(['5987','5988','5919','5832']), D=team(['5917','5920','5986','4022']);
 const coverage=teamCoverage(false);
 ok(coverage.forms.length===inventory.filter(c=>c.o).length&&coverage.forms.length-coverage.missing.length===roster.length,"coverage");
 ok(teamCoverageHtml().includes("主隊可試算 "+roster.length),"coverage UI");
 const O={boss:2,mp:2,bc:[],V:AVO,combo:85};
 const fast=(T,opt,as=[],ws=T.map(()=>[]))=>sfDmg({T,as,ws,O:{...O,sfMode:0,...opt}}).cells[1].total;
 for(const [id,expected] of [['5522',11],['5572',13.5],['5987',11],['5988',11]]){
  const e=[exPack(DB.AU[id].b.find(x=>x[0]==='e'))];
  ok(near(exWeight(e,0,6),expected)&&exWeight(e,5,1)===1,'EX '+id)
 }
 const ex=[exPack(['e',50,2,10]),exPack(['e',100,5,1])];
 ok(exWeight(ex,0,6,true)===21&&exWeight(ex,4,2)===3,'independent budgets');
 for(const mp of [1,2]){
  const v=(pieces)=>tev(D,D[3].h[0],{...O,mp,pieces}).tot;
  ok(v(8)>v(5)&&v(5)>v(0),'leader board');
  const y=tev(T,'',{...O,mp,bsp:6});
  ok(y.tapDamage===18603408512&&y.hitCount===18,'calibrated opener');
  const mixed=team(['5987','5988','5522','5832']);
  ok(tev(mixed,'',{...O,mp}).tapDamage>0&&tev(mixed,'',{...O,mp,strict:true}).tapDamage===0,'generic opener');
  const m=pt545=>weaponEffect('545',1,D[3],true,0,true,{...O,mp,pt545}).m;
  ok(m(0)===1&&m(1)===(mp===2?1.5:1),'PT gate')
 }
 ok(fast(D,{pieces:9})>fast(D,{pieces:2}),'speed board');
 const reordered=[T[0],T[1],T[3],T[2]];
 ok(fast(T,{},[null,null,null,'4912'])===fast(reordered,{},[null,null,'4912']),'cat follows attacker');
 ok(fast(T,{},[],[[['480',1]],[],[],[]])===fast(T,{})*1.02||Math.abs(fast(T,{},[],[[['480',1]],[],[],[]])-fast(T,{})*1.02)<.001,'aura');
 ok(weaponEffect('472',3,D[3],true,0,false,O).m===1.5&&weaponEffect('472',2,D[3],true,0,false,O).m===1,'stage');
 ok(weaponEffect('375',5,D[3],false,0,false,O).flat===0,'local only');
 ok(!combatOps(T[1],T.slice(1),O).some(x=>x[2]===1000),'incomplete party');
 let checked=0;
 for(const j of asl())for(const c of roster)for(const opt of [{mp:1},{mp:2},{sfMode:0,strict:true},{sfMode:0},{sfMode:1}]){
  const x=Aid46.get(j,c,c.a,opt);
  ok(!x||Array.isArray(x.ops)&&Number.isFinite(x.u),j);checked++
 }
 return {checked}
}"""))
assert not errs,errs
print(t.evaluate("""async()=>{
 const ok=(value,message)=>{if(!value)throw Error(message)};
 const checked=pool(false).filter(c=>c.checkedSkills);
 ok(checked.some(c=>c.id==='327'),'reviewed current form is in the roster');
 ok(teamCoverage(false).missing.includes('744'),'unconfirmed current form remains excluded');
 for(const unit of checked){
  ok(unit.checkedSkills.sources.length>0&&unit.h.length===3,'source and shape '+unit.id);
  for(const mp of [1,2]){
   const options={mp,boss:0,bc:[],V:AVO};
   const normal=tev([unit],unit.h[2],options);
   ok(Number.isFinite(normal.tot)&&normal.tot>=0,'quest estimate '+unit.id+' '+mp);
   const speed=sfDmg({T:[unit],as:[null],ws:[[]],O:{...options,sfMode:1}});
   ok(speed.cells.length===5&&speed.cells.every(c=>Number.isFinite(c.total)&&c.total>=0),'speed estimate '+unit.id+' '+mp);
  }
 }
 const surt=checked.find(c=>c.id==='327'), bismarck=checked.find(c=>c.id==='1131');
 const damage=fullHP=>tev([surt],surt.h[2],{fullHP}).tot;
 ok(damage(1)>0&&Math.abs(damage(1)/damage(0)-1.3)<1e-9,'Surt attack at full HP');
 ok(tev([bismarck],bismarck.h[2],{combo:3}).hitCount===3,'Bismarck uses actual combo count');
 ok(tev([bismarck],bismarck.h[2],{combo:20}).hitCount===8,'Bismarck stops at 8 hits');
 ok(chBody(CM['327']).includes('16 倍'),'reviewed skill in the character guide');
 const pins=['327','1182','1615','2379'];
 const hasPins=teams=>teams.some(r=>r.T.every(c=>pins.includes(c.id)));
 for(const mp of [1,2]){
  Object.assign(AQ,{a:1,boss:3,mp,pin:pins,m:0});
  await aRun();
  ok(AQ.O.mp===mp&&hasPins(AQ.res||[]),'quest team uses four reviewed forms, MP mode '+mp+' '+AQ.msg);
 }
 Object.assign(AQ,{m:2,sfMode:1});
 await aRun();
 ok(hasPins(AQ.res.teams),'one-turn speed team uses four reviewed forms '+AQ.msg);
 Object.assign(AQ,{sfMode:2});
 await aRun();
 ok(!AQ.res.teams.length,'no invented opening attacks for these reviewed forms');
 return {reviewedForms:checked.length, reviewedTeamModes:3};
}"""))
assert not errs,errs
b.close()
