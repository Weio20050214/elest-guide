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
 ok(teamCoverage(false).missing.includes('570'),'unconfirmed current form remains excluded');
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
print(t.evaluate("""async()=>{
 const ok=(value,message)=>{if(!value)throw Error(message)};
 const near=(a,b)=>Math.abs(a-b)<1e-7*Math.max(1,Math.abs(a),Math.abs(b));
 const byId=new Map(pool().map(unit=>[unit.id,unit]));
 const ignis=byId.get('744'),belial=byId.get('258'),alvida=byId.get('1116'),fafnir=byId.get('216');
 const susanoo=byId.get('300'),apollo=byId.get('1435'),horus=byId.get('808'),valkyrie=byId.get('175');
 const gawain=byId.get('1375'),iblis=byId.get('2837');
 const normal=(unit,O={},skill=2)=>tev([unit],unit.h[skill],{...O,V:AVO}).tot;
 const fast=(unit,O={},skill=2)=>sfDmg({T:[unit],as:[null],ws:[[]],probe:true,pattern:unit.h[skill],
  O:{boss:1,sfMode:1,...O}}).cells[0].total;
 for(const mp of [1,2])for(const damage of [normal,fast]){
  const ratio=(unit,x,y)=>damage(unit,{mp,...x})/damage(unit,{mp,...y});
  ok(near(ratio(ignis,{extraPieces:2},{}),8/5),'Ignis extra pieces');
  ok(near(ratio(belial,{lowHP:true},{}),3),'Belial low HP');
  ok(near(ratio(susanoo,{bsp:3},{bsp:2}),2),'Susanoo dragon bonus');
  const first=ratio(susanoo,{},{opened:true});
  ok(near(first,1.2),'Susanoo first attack only, '+damage.name+': '+first);
  ok(near(ratio(alvida,{lightBoard:7,woodBoard:3},{lightBoard:2,woodBoard:3}),2),'Alvida remaining light/wood');
  ok(damage(alvida,{mp})===0,'Alvida has no damage without remaining pieces');
  ok(near(damage(fafnir,{mp})-damage({...fafnir,skillPower:undefined},{mp}),10000),'Fafnir fixed damage');
  ok(near(damage(gawain,{mp,boss:3},1)/damage(gawain,{mp,boss:1},1),4),'Gawain wood weakness and skill bonus');
  ok(damage(valkyrie,{mp},0)>0&&damage(valkyrie,{mp})>=0,'one-skill catalogue form');
 }
 ok(tev([horus],horus.h[0],{combo:7}).fd[0][0]===0,'Horus below combo threshold');
 ok(tev([horus],horus.h[0],{combo:8}).fd[0][0]===1,'Horus upgrades one tier');
 ok(tev([horus],horus.h[2],{combo:8}).fd[0][0]===2,'Horus never exceeds skill 3');
 ok(valkyrie.h.slice(1).every(shape=>!shape)&&!teamCoverage(false).missing.includes('175'),'published early form uses exactly its own skill');
 ok(byId.get('327').b.some(o=>o[0]==='s'&&o[1]===9&&o[2]===300),'Surt uses the SOUL99 attack bonus');
 ok(byId.get('793').b.some(o=>o[0]==='k'&&o[1]===3&&o[2]===90),'Pharaoh uses the SOUL99 wood killer');
 const mixed=[iblis,{...gawain,h:[iblis.h[0],'','']}];
 const pattern=iblis.h[0], mixedOptions={boss:1,mp:2,V:AVO,bc:[],sfMode:1};
 ok(tev(mixed,pattern,mixedOptions).fd[1].length===0,'Iblis seals human puzzle skills');
 ok(!sfDmg({T:mixed,ws:[[],[]],as:[null,null],probe:true,pattern,O:mixedOptions}).cells[0].parts.some(p=>p.i===1),'speed also seals human puzzle skills');
 const demon={...belial,h:['','',''],b:[]};
 const iblisDamage=team=>tev(team,pattern,mixedOptions).dm[0];
 ok(near(iblisDamage([iblis,demon,demon,demon]),2*iblisDamage([iblis,demon,demon,{...demon,p:5}])),'Iblis doubles own damage only with four devils');
 const target={...belial,a:4,h:apollo.h.map(()=>apollo.h[2]),b:[],f:1};
 const noBoost={...apollo,k:[[],[],[]]};
 const without=[noBoost,target],withBoost=[apollo,target];
 const options={boss:1,mp:2,V:AVO,bc:[]};
 const q0=tev(without,apollo.h[2],options),q1=tev(withBoost,apollo.h[2],options);
 const initial=tev([{...target,f:0,h:[target.h[0],'','']}],target.h[0],options).tot;
 ok(near(q0.dm[0],q1.dm[0]),'Apollo never boosts the attack granting the bonus');
 ok(near(q1.dm[1]-q0.dm[1],initial*.75),'Apollo boosts the ally once');
 const speed=units=>sfDmg({T:units,ws:[[],[]],as:[null,null],probe:true,pattern:apollo.h[2],
  O:{...options,sfMode:1}}).cells[0].parts;
 const f0=speed(without),f1=speed(withBoost);
 ok(near(f0.find(p=>p.i===0).d,f1.find(p=>p.i===0).d),'speed boost starts after own cast');
 ok(f1.filter(p=>p.i===1&&near(p.boost,1.75)).length===1,'speed boost is consumed just once');
 const pins=['258','744','793','1404'];
 const hasPins=teams=>Array.isArray(teams)&&teams.some(r=>r.T.every(c=>pins.includes(c.id)));
 for(const mp of [1,2]){
  Object.assign(AQ,{a:1,boss:3,mp,pin:pins,m:0,extraPieces:2,fullHP:2});
  await aRun();
  ok(AQ.O.mp===mp&&AQ.O.lowHP&&!AQ.O.fullHP&&hasPins(AQ.res),'new forms in quest mode '+mp+' '+AQ.msg);
 }
 Object.assign(AQ,{m:2,sfMode:1});
 await aRun();
 ok(hasPins(AQ.res.teams),'new forms in one-turn speed mode '+AQ.msg);
 ok(AQ.res.teams[0].O.extraPieces===2&&AQ.res.teams[0].O.lowHP,'speed mode keeps the damage context');
 return {newTeamModes:3, mechanics:14};
}"""))
print(t.evaluate("""async()=>{
 const ok=(value,message)=>{if(!value)throw Error(message)};
 const near=(a,b)=>Math.abs(a-b)<1e-7*Math.max(1,Math.abs(a),Math.abs(b));
 const byId=new Map(pool(false).map(unit=>[unit.id,unit]));
 const storm=byId.get('1690'),prototype=byId.get('106'),mimir=byId.get('1970'), number=byId.get('2560');
 const arch=byId.get('2237'),itsumi=byId.get('5385'),sekhmet=byId.get('5729');
 const O={boss:1,bc:[],V:AVO};
 const speedSetup=(team,pattern,settings)=>({T:team,ws:team.map(()=>[]),as:team.map(()=>null),probe:true,pattern,
  O:{...O,sfMode:1,...settings}});
 const speed=(...args)=>sfDmg(speedSetup(...args)).cells.find(cell=>cell.boss===O.boss);
 ok(storm.t.map(attack=>attack[0]).join()=== '2.25,3.25,6','published fire storm coefficients');
 ok(prototype.h[0]&&!prototype.h[1]&&!prototype.h[2],'catalogue form keeps only its own skill');
 ok(chBody(CM['2560']).includes('6,666 固定傷害'),'fixed damage appears on the skill card');
 ok(sfDmgHtml(speedSetup([number],number.h[1],{})).includes('固定傷害 6666'),'fixed damage appears in speed details');
 ok(speed([number],null,{sfMode:0,strict:true}).total===0,'fixed attack requires a puzzle skill');
 const opener=byId.get('4022'),strict={sfMode:0,strict:true};
 const withOpener=speed([itsumi,opener],null,strict).total;
 const noOpenAmp=speed([{...itsumi,k:[[],[],[]]},opener],null,strict).total;
 ok(noOpenAmp>0&&near(withOpener/noOpenAmp,1.23),'Itsumi amplifies a genuine opening hit');
 for(const mp of [1,2]){
  const settings={...O,mp};
  const hit=tev([number],number.h[1],settings);
  ok(hit.tot===6666&&hit.hitCount===1,'fixed damage ignores element and MP');
  const fixed=speed([number],number.h[1],settings);
  ok(fixed.total===6666&&fixed.parts[0].flat===6666,'speed displays the fixed hit');
  ok(tev([mimir],mimir.h[0],settings).tot===1000,'Mimir uses its 1000 fixed damage');
  const ally={...prototype,p:7,a:arch.a,b:[],h:['','','']};
  const machine=[arch,ally],other=[arch,{...ally,p:1}];
  const power=team=>tev(team,arch.h[2],settings).tot;
  const fastPower=team=>speed(team,arch.h[2],settings).total;
  ok(near(power(machine)-power(other),1200),'Archimedes counts machine allies in quest mode');
  ok(near(fastPower(machine)-fastPower(other),1200),'Archimedes counts machine allies in speed mode');
  const target={...prototype,a:5,h:[itsumi.h[2],'',''],b:[]};
  const damp={...itsumi,k:[[],[],[]]};
  const withIt=tev([itsumi,target],itsumi.h[2],settings).dm[1];
  const baseIt=tev([damp,target],itsumi.h[2],settings).dm[1];
  ok(near(withIt/baseIt,1.23*1.75),'Itsumi enemy-appearance and puzzle amplifiers multiply');
  const fastIt=speed([itsumi,target],itsumi.h[2],settings).total;
  const fastBaseIt=speed([damp,target],itsumi.h[2],settings).total;
  ok(near(fastIt/fastBaseIt,1.23*1.75),'Itsumi amplifiers work in one-turn speed');
  const attacker={...prototype,a:3,h:[prototype.h[0],'',''],b:[]};
  const combo=(n)=>tev([sekhmet,attacker],attacker.h[0],{...settings,combo:n});
  const six=combo(6),ten=combo(10),base=combo(5).dm[1];
  ok(six.fd[0].includes(1)&&!six.fd[0].includes(2)&&near(six.dm[1]/base,2),'Sekhmet six-combo skill');
  ok(ten.fd[0].includes(2)&&near(ten.dm[1]/base,2.5),'Sekhmet ten-combo skill uses the stronger amplifier');
 }
 const pins=['1690','106','277','340'];
 const hasPins=teams=>Array.isArray(teams)&&teams.some(r=>r.T.length===4&&r.T.every(c=>pins.includes(c.id)));
 for(const mp of [1,2]){
  Object.assign(AQ,{a:1,boss:3,mp,pin:pins,m:0});
  await aRun();
  ok(AQ.O.mp===mp&&hasPins(AQ.res),'third batch in quest mode '+mp+' '+AQ.msg);
 }
 Object.assign(AQ,{m:2,sfMode:1});
 await aRun();
 ok(hasPins(AQ.res.teams),'third batch in one-turn speed '+AQ.msg);
 Object.assign(AQ,{sfMode:2});
 await aRun();
 ok(!AQ.res.teams.length,'ordinary attacks are not treated as openers');
 return {thirdBatchTeamModes:3, coverage:byId.size};
}"""))
print(t.evaluate("""async()=>{
 const ok=(value,message)=>{if(!value)throw Error(message)};
 const near=(a,b)=>Math.abs(a-b)<1e-7*Math.max(1,Math.abs(a),Math.abs(b));
 const byId=new Map(pool(false).map(unit=>[unit.id,unit]));
 const pick=id=>byId.get(id);
 const alibaba=pick('2642'),yog=pick('3463'),gigantos=pick('2903'),callisto=pick('1800');
 const set=pick('767'),tristan=pick('3819'),geb=pick('4306'),slave=pick('3037'),athena=pick('4025');
 const gemDragons=[pick('2870'),pick('2876')];
 const O={boss:1,bc:[],V:AVO};
 const fire=(unit,k,settings={})=>tev([unit],unit.h[k],{...O,...settings});
 const fastInput=(unit,k,settings={})=>({T:[unit],ws:[[]],as:[null],probe:true,pattern:unit.h[k],
  O:{...O,sfMode:1,...settings}});
 const fast=(unit,k,settings)=>sfDmg(fastInput(unit,k,settings)).cells.find(cell=>cell.boss===O.boss);
 for(const mp of [1,2]){
  const opts={...O,mp};
  ok(tops([alibaba],opts).includes(alibaba.h[0]),'closed door leaves only Alibaba skill 1 in candidate shapes');
  ok(fire(alibaba,0,opts).fd[0].join()==='0','Alibaba starts with the door closed');
  ok(!fire(alibaba,2,opts).fd[0].includes(2),'closed door cannot cast skill 3');
  ok(fire(alibaba,2,{...opts,openDoor:1}).fd[0].includes(2),'open door enables skill 3');
  ok(fast(alibaba,2,{...opts,openDoor:1}).total>fast(alibaba,2,opts).total,'speed uses entered door state');
  ok(!tops([yog],opts).includes(yog.h[2])&&!fire(yog,2,opts).fd[0].includes(2),'Yog arena skill excluded from quest');
  ok(!fast(yog,2,opts).parts.some(part=>part.k===2),'Yog arena skill excluded from speed');
  ok(fire(set,0,{...opts,combo:9}).hitCount===1&&fire(set,0,{...opts,combo:10}).hitCount===2,'Set recasts at ten combos');
  ok(fast(set,0,opts).parts.length===2,'Set recasts in the speed breakdown');
  const normal=(unit,k,settings)=>fire(unit,k,settings).tot;
  const speed=(unit,k,settings)=>fast(unit,k,settings).total;
  for(const damage of [normal,speed]){
   const ratio=(unit,k,x,y)=>damage(unit,k,{...opts,...x})/damage(unit,k,{...opts,...y});
   ok(near(ratio(gigantos,2,{extraPieces:4},{extraPieces:3}),4),'Gigantos fire piece threshold');
   ok(near(ratio(gigantos,2,{extraPieces:3,multiPieces:1},{extraPieces:3}),mp===1?4:1),'Gigantos counts MP only in MP mode');
   ok(near(ratio(tristan,2,{extraPieces:9},{extraPieces:8}),3),'Tristan counts removed pieces toward threshold');
   ok(near(ratio(tristan,2,{extraPieces:8,multiPieces:10},{extraPieces:8}),1),'Tristan ignores MP in the light piece threshold');
   ok(near(ratio(callisto,0,{enemySex:1,bsp:5},{enemySex:2,bsp:5}),1.5),'Callisto stacks male and god killers additively');
   ok(damage(geb,2,opts)===5000,'Geb skill 3 fixed damage');
   ok(near(damage(slave,1,opts)-damage({...slave,skillPower:undefined},1,opts),1000),'Slave Devil counts itself among devils');
   ok(near(ratio(pick('4202'),2,{lowHP:true},{lowHP:false}),2),'Freesia low HP ability');
   for(const dragon of gemDragons){
    ok(near(ratio(dragon,2,{extraPieces:2},{extraPieces:0}),9.7/7),'gem dragon extra gem scaling');
    ok(near(ratio(dragon,2,{extraPieces:2,multiPieces:5},{extraPieces:2}),mp===1?15.7/9.7:1),'gem dragon MP term');
   }
  }
  ok(fast(tristan,2,opts).parts.length===2,'Tristan repeats the matching skill only');
  const percent=fire(athena,2,opts);
  ok(aDmgBar({T:[athena],e:percent}).includes('最大 HP 30%'),'quest lists Athena Abyss percentage damage separately');
  ok(sfDmgHtml(fastInput(athena,2,opts)).includes('最大 HP 30%'),'speed lists Athena Abyss percentage damage separately');
 }
 const pins=['2903','1390','1690','106'];
 const hasPins=teams=>Array.isArray(teams)&&teams.some(r=>r.T.length===4&&r.T.every(c=>pins.includes(c.id)));
 for(const mp of [1,2]){
  Object.assign(AQ,{a:1,boss:3,mp,pin:pins,m:0,extraPieces:3,multiPieces:1});
  await aRun();
  ok(AQ.O.mp===mp&&AQ.O.multiPieces===1&&hasPins(AQ.res),'fourth batch in quest mode '+mp+' '+AQ.msg);
 }
 for(const sfStage of [0,1]){
  Object.assign(AQ,{m:2,sfMode:1,sfStage});
  await aRun();
  ok(hasPins(AQ.res.teams)&&AQ.res.teams[0].O.mp===(sfStage?1:2),'fourth batch in speed mode '+sfStage+' '+AQ.msg);
 }
 return {fourthBatchTeamModes:3, coverage:byId.size};
}"""))
assert not errs,errs
b.close()
