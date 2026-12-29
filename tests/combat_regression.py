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
  ok(tev(mixed,'',{...O,mp}).tapDamage===0&&tev(mixed,'',{...O,mp,strict:true}).tapDamage===0,'generic opener');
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
   const options={mp,boss:0,bc:[],V:AVO,bindCleared:1};
   const patterns=tops([unit],options);
   const passiveOnly=unit.normalAura||unit.c[0]||unit.mpGather||unit.appearanceEnemy||unit.appearanceConvert||unit.poisonResist||combatOps(unit,[unit],options).some(op=>(op[0]==='x'||op[0]==='s')&&op[3]);
   ok(patterns.length>0||passiveOnly,'reviewed form has a usable skill or team passive '+unit.id);
   for(const pattern of patterns){
    const normal=tev([unit],pattern,options);
    ok(normal.fd[0].length>0&&Number.isFinite(normal.tot)&&normal.tot>=0,'quest estimate '+unit.id+' '+mp);
   }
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
print(t.evaluate("""async()=>{
 const ok=(value,message)=>{if(!value)throw Error(message)};
 const near=(a,b)=>Math.abs(a-b)<1e-7*Math.max(1,Math.abs(a),Math.abs(b));
 const byId=new Map(pool(false).map(unit=>[unit.id,unit]));
 const pick=id=>byId.get(id);
 const beastBoost=pick('385'),seer=pick('871'),wu=pick('3887'),doctor=pick('3035'),summer=pick('4428');
 const guard=pick('373'),heal=pick('202'),converter=pick('136'),suzerain=pick('1809');
 const O={boss:1,bc:[],V:AVO};
 const speed=(T,pattern,options)=>sfDmg({T,pattern,probe:true,ws:T.map(()=>[]),as:T.map(()=>null),
  O:{...O,...options,sfMode:1}}).cells.find(cell=>cell.boss===1);
 const target=(host,opts)=>({...pick('106'),a:host.a,b:[],h:[host.h[0],'',''],...opts});
 const neutralBuff={...beastBoost,k:[[],[],[]]};
 ok(chBody(CM['202']).includes('20%')&&chBody(CM['373']).includes('33%'),'support values appear in character cards');
 ok(!converter.t.some(Boolean)&&converter.h.filter(Boolean).length===1,'converter retains the single official non-damaging shape');
 for(const mp of [1,2]){
  const settings={...O,mp};
  ok(Boolean(tev([guard],guard.h[0],settings).bits&128),'guard skill covers team mitigation');
  ok(Boolean(tev([heal],heal.h[0],settings).bits&256),'heal skill covers recovery');
  ok(tev([converter],converter.h[0],settings).tot===0&&speed([converter],converter.h[0],settings).total===0,'converter never invents attack damage');
  ok(tev([seer],seer.h[0],{...settings,combo:2}).hitCount===2,'Seere scales with the actual combo count');
  ok(tev([seer],seer.h[0],{...settings,combo:14}).hitCount===5&&speed([seer],seer.h[0],settings).parts[0].h===5,'Seere caps at five attacks');
  const hit=(units,P)=>tev(units,P,settings).dm.at(-1);
  for(const [p,expected] of [[1,1.75],[5,1]]){
   const ally=target(beastBoost,{p});
   const withBoost=[beastBoost,ally],baseline=[neutralBuff,ally];
   ok(near(hit(withBoost,beastBoost.h[0])/hit(baseline,beastBoost.h[0]),expected),'S1 boost matches the ally species');
   ok(near(speed(withBoost,beastBoost.h[0],settings).total/speed(baseline,beastBoost.h[0],settings).total,expected),'speed boost uses the same targeting');
  }
  const male=target(suzerain,{gx:1});
  const noSupport={...suzerain,k:[[],[],[]],b:[]};
  const withSupport=tev([suzerain,male],suzerain.h[0],settings);
  const without=tev([noSupport,male],suzerain.h[0],settings);
  ok(withSupport.dm[1]>without.dm[1],'Suserihime applies male support after her skill');
  for(const unit of [doctor,summer]){
   ok(!tev([unit],unit.h[1],settings).fd[0].includes(1),'requires the door to open');
   ok(tev([unit],unit.h[1],{...settings,openDoor:1}).fd[0].includes(1),'open door enables the second skill');
   ok(speed([unit],unit.h[1],{...settings,openDoor:1}).total>speed([unit],unit.h[1],settings).total,'speed honors unlocked door skills');
  }
  const required=wu.h[2].length/2;
  for(const total of [11,12,19,20]){
   const extraPieces=total-required;
   const values={...settings,extraPieces,multiPieces:4};
   const expected=(6.25+2*extraPieces+(mp===1?26:0))*(total>=20?3:total>=12?2:1);
   ok(near(skillPower(wu,2,values),expected),'Wu Zetian has exclusive 12/20 piece tiers');
   ok(near(speed([wu],wu.h[2],values).parts[0].mult,expected),'speed uses the same MP and tier coefficients');
  }
  for(const id of ['1660','1996','2400','3961']){
   const unit=pick(id);
   ok(!tev([unit],unit.h[2],settings).fd[0].includes(2),'held skills never contribute to quest ranking');
   ok(!speed([unit],unit.h[2],settings).parts.some(part=>part.k===2),'held skills never contribute to speed ranking');
  }
 }
 const pins=['1660','1779','4248','645'];
 const hasPins=teams=>Array.isArray(teams)&&teams.some(r=>r.T.length===4&&r.T.every(c=>pins.includes(c.id)));
 for(const mp of [1,2]){
  Object.assign(AQ,{a:1,boss:3,mp,pin:pins,m:0,openDoor:0,enemySex:0,extraPieces:0,multiPieces:0});
  await aRun();
  ok(AQ.O.mp===mp&&hasPins(AQ.res),'fifth batch in quest mode '+mp+' '+AQ.msg);
 }
 for(const sfStage of [0,1]){
  Object.assign(AQ,{m:2,sfMode:1,sfStage});
  await aRun();
  ok(hasPins(AQ.res.teams)&&AQ.res.teams[0].O.mp===(sfStage?1:2),'fifth batch in one-turn speed '+sfStage+' '+AQ.msg);
 }
 return {fifthBatchTeamModes:3, coverage:byId.size};
}"""))
print(t.evaluate("""async()=>{
 const ok=(value,message)=>{if(!value)throw Error(message)};
 const near=(a,b)=>Math.abs(a-b)<1e-7*Math.max(1,Math.abs(a),Math.abs(b));
 const roster=new Map(pool(false).map(c=>[c.id,c]));
 const pick=id=>roster.get(id);
 const O={boss:2,bc:[],V:AVO};
 const speed=(T,pattern,options)=>sfDmg({T,pattern,probe:true,ws:T.map(()=>[]),as:T.map(()=>null),
  O:{...O,...options,sfMode:options.sfMode??1}}).cells.find(cell=>cell.boss===O.boss);
 const steel=pick('4377'),aqua=pick('3655'),wheel=pick('3519'),blade=pick('1009');
 const marks=pick('4206'),arkhe=pick('3980'),oath=pick('3005'),zhang=pick('3007'),fixed=pick('5971');
 const steelHit={...pick('106'),p:7,a:5,b:[],h:[steel.h[2],'','']};
 const blank={...steel,k:[[],[],[]]};
 const byOath=pick('2997');
 const nonMember={...pick('106'),a:3,b:[],h:[oath.h[0],'','']};
 const oneShape=(c,h)=>({...c,b:[],h:[h,'','']});
 for(const mp of [1,2]){
  const opts={...O,mp};
  for(const size of [9,10]){
   const scale=mp===1&&size===10?4:1;
   const input={...opts,multiPieces:size};
   ok(near(skillPower(aqua,2,input),5.85*scale),'Kishar threshold only uses MP');
   ok(near(speed([aqua],aqua.h[2],input).parts[0].mult,5.85*scale),'Kishar speed estimate uses MP threshold');
  }
  const wheelOptions={...opts,extraPieces:4,multiPieces:5};
  const expected=3.25+.6*4+(mp===1?.5*5:0);
  ok(near(skillPower(wheel,1,wheelOptions),expected),'Arianrhod models extra fire pieces and MP independently');
  ok(near(speed([wheel],wheel.h[1],wheelOptions).parts[0].mult,expected),'Arianrhod speed estimate uses current coefficients');
  const multiplierOptions={...opts,extraPieces:5};
  const base=tev([blank,steelHit],steel.h[2],multiplierOptions).dm[1];
  ok(near(tev([steel,steelHit],steel.h[2],multiplierOptions).dm[1]/base,3.1),'Archimedes scales the machine ally next attack');
  ok(near(speed([steel,steelHit],steel.h[2],multiplierOptions).total/speed([blank,steelHit],steel.h[2],multiplierOptions).total,3.1),'machine boost in speed mode');
  const fixedStart=tev([fixed],'',opts);
  ok(fixedStart.tot===4861&&fixedStart.hitCount===1,'fixed damage appears without a puzzle');
  ok(speed([fixed],null,{...opts,sfMode:0,strict:true}).total===4861,'strict speed uses true 0-turn fixed attack');
  ok(speed([fixed],fixed.h[0],opts).total===9722,'fixed opening and matching puzzle each count once');
  ok(tev([fixed],fixed.h[0],{...opts,opened:true}).tot===4861,'later puzzle round excludes the opening');
  ok(near(tev([blade],blade.h[0],{...opts,combo:10}).tot/tev([blade],blade.h[0],{...opts,combo:3}).tot,4.66/2.56),'Reinhard scales with actual combos');
  ok(tev([arkhe],arkhe.h[2],{...opts,combo:18}).hitCount===9,'Arkhe caps the third skill at nine hits');
  ok(speed([arkhe],arkhe.h[2],opts).parts[0].h===9,'speed shares the combo hit cap');
  const darkTarget=oneShape({...pick('106'),a:5},marks.h[0]);
  const reference=tev([darkTarget],marks.h[0],opts).tot;
  ok(near(tev([marks,darkTarget],marks.h[0],opts).dm[1]/reference,1.1),'opening and matching curse marks add two layers');
  ok(near(speed([marks,darkTarget],marks.h[0],opts).total/reference,1.1),'speed models curse layers without double counting');
  const oathOp=oath.b.find(op=>op[2]===250);
  ok(hit(oathOp[3],0,1,[oath,zhang],[3,3])&&!hit(oathOp[3],0,1,[oath,nonMember],[3,3]),'oath reaches only members');
  const sameClan={...byOath,h:['','',''],b:[byOath.b[0]]};
  const plain={...sameClan,b:[]};
  ok(near(tev([oath,sameClan],oath.h[0],opts).dm[0]/tev([oath,plain],oath.h[0],opts).dm[0],(oath.q+500)/(oath.q+250)),'Liu Bei and Guan Yu oath bonuses stack');
 }
 const piercePanel=sfDmg({T:[pick('3380')],as:[null],ws:[[]],O:{...O,sfMode:0,sfStage:0}});
 ok(piercePanel.cells[3].chips.includes('20%')&&piercePanel.cells[0].chips.includes('10%'),'Charlotte percent chip is shown separately');
 const pins=['4999','3519','2370','4134'];
 const hasPins=teams=>Array.isArray(teams)&&teams.some(r=>r.T.length===4&&r.T.every(c=>pins.includes(c.id)));
 for(const mp of [1,2]){
  Object.assign(AQ,{a:1,boss:3,mp,pin:pins,m:0,openDoor:0,enemySex:0,extraPieces:3,multiPieces:5});
  await aRun();
  ok(AQ.O.mp===mp&&hasPins(AQ.res),'sixth batch in quest mode '+mp+' '+AQ.msg);
 }
 for(const sfStage of [0,1]){
  Object.assign(AQ,{m:2,sfMode:1,sfStage});
  await aRun();
  ok(hasPins(AQ.res.teams)&&AQ.res.teams[0].O.mp===(sfStage?1:2),'sixth batch in one-turn speed '+sfStage+' '+AQ.msg);
 }
 Object.assign(AQ,{a:4,boss:5,m:2,sfMode:2,sfStage:0,pin:['5971','160','1352','985']});
 await aRun();
 const openingTeam=AQ.res.teams.find(team=>team.M.id==='5971');
 ok(openingTeam&&sfDmg(openingTeam).cells.find(cell=>cell.boss===5).total===4861,'strict speed finds the verified fixed opener in a normal four-person team');
 return {sixthBatchTeamModes:3, coverage:roster.size};
}"""))
print(t.evaluate("""async()=>{
 const ok=(value,message)=>{if(!value)throw Error(message)};
 const near=(a,b)=>Math.abs(a-b)<1e-7*Math.max(1,Math.abs(a),Math.abs(b));
 const roster=new Map(pool(false).map(unit=>[unit.id,unit]));
 const get=id=>roster.get(id);
 const spirit=get('4264'),marduk=get('2498'),marie=get('4250'),summer=get('4454');
 const seb=get('3034'),milia=get('3032'),perun=get('2310'),hound=get('4998');
 const O={V:AVO,bc:[]};
 const speed=(T,pattern,options)=>sfDmg({T,pattern,probe:true,ws:T.map(()=>[]),as:T.map(()=>null),
  O:{...O,...options,sfMode:1}}).cells.find(cell=>cell.boss===options.boss);
 const solo=(c,k,options)=>tev([c],c.h[k],{...O,...options});
 for(const mp of [1,2]){
  const opts={...O,boss:3,mp};
  for(const k of [1,2]){
   const direct=solo(spirit,k,opts),neutral=solo(spirit,k,{...opts,boss:0});
   const fast=speed([spirit],spirit.h[k],opts),hit=fast.parts[0];
   ok(direct.hitCount===k+4&&hit.hits.length===k+4,'mixed skills keep exactly five or six hits');
   ok(near(direct.tot/neutral.tot,k===1?5.5/5:12.875/12.25),'each elemental hit has its own matchup');
   ok(near(direct.tot,fast.total)&&near(fast.total,hit.hits.reduce((sum,h)=>sum+h.d,0)),'speed and quest use the same element components');
   ok(hit.hits.map(h=>h.el).join()=== (k===1?'1,2,3,4,5':'1,2,3,4,5,9'),'panel gives separate elements');
  }
  const open=speed([spirit],null,{...opts,strict:true});
  ok(open.total>0&&open.parts.length===1,'single-turn search can select damaging mixed-element skills');
  const without={...marduk,skillPower:[{}, {attackElement:1},{}]};
  for(const boss of [1,3]){
   const input={...opts,boss};
   ok(near(solo(marduk,1,input).tot-solo(without,1,input).tot,boss===3?30000:0),'Marduk only adds 30,000 versus wood');
   ok(near(speed([marduk],marduk.h[1],input).total,solo(marduk,1,input).tot),'Marduk fire strike and fixed damage agree in speed');
  }
  ok(solo(marduk,2,{...opts,firePieces:6}).fd[0].join()==='2'&&solo(marduk,2,{...opts,firePieces:7}).fd[0].join()==='1,2','Marduk chain at seven fire pieces');
  const base=solo(marie,2,{...opts,firePieces:4}).tot;
  ok(near(solo(marie,2,{...opts,firePieces:5}).tot/base,3),'Marie chains and consumes her own boost once at five fire pieces');
  ok(near(speed([marie],marie.h[2],{...opts,firePieces:5}).total/base,3),'Marie chain propagates to one-turn speed');
  ok(near(solo(marie,2,{...opts,enemyCount:2}).tot/base,1/3),'Marie triple bonus applies only to a single enemy');
  const calm=solo(summer,0,opts).tot;
  ok(near(solo(summer,0,{...opts,burnOrBind:1}).tot/calm,2.5),'summer attacker takes the confirmed fire/bind bonus');
  ok(near(speed([summer],summer.h[0],{...opts,burnOrBind:1}).total/calm,2.5),'speed uses the same enemy status');
  const partner={...milia,h:['','',''],b:[]};
  const pair=tev([seb,partner],seb.h[2],opts).dm[0];
  const plain=tev([seb,{...partner,id:'0000'}],seb.h[2],opts).dm[0];
  const soul=seb.b.filter(op=>op[0]==='s'&&op[1]===9&&op[3]===0).reduce((sum,op)=>sum+op[2],0);
  ok(near(pair/plain,(seb.q+soul+500)/(seb.q+soul)),'Sebas receives his attack bonus only with Milia');
  const woodStrike={...hound,a:3};
  const aura={...perun,h:['','','']};
  const strike=tev([woodStrike],woodStrike.h[2],opts).tot;
  ok(near(tev([aura,woodStrike],woodStrike.h[2],opts).dm[1]/strike,2),'Perun boosts teams’ wood normal-attack skills');
  ok(near(tev([aura,hound],hound.h[2],opts).dm[1],tev([hound],hound.h[2],opts).tot),'Perun leaves fire normal attacks at their base');
 }
 const pins=['3153','2207','4998','4454'];
 const hasPins=teams=>Array.isArray(teams)&&teams.some(r=>r.T.length===4&&r.T.every(c=>pins.includes(c.id)));
 for(const mp of [1,2]){
  Object.assign(AQ,{a:1,boss:3,mp,pin:pins,m:0,extraPieces:0,firePieces:7,burnOrBind:1});
  await aRun();
  ok(AQ.O.mp===mp&&AQ.O.firePieces===7&&AQ.O.burnOrBind===1&&hasPins(AQ.res),'current batch in quest mode '+mp+' '+AQ.msg);
 }
 for(const sfStage of [0,1]){
  Object.assign(AQ,{m:2,sfMode:1,sfStage});
  await aRun();
  ok(hasPins(AQ.res.teams)&&AQ.res.teams[0].O.mp===(sfStage?1:2),'current batch in speed mode '+sfStage+' '+AQ.msg);
 }
 return {seventhBatchTeamModes:3,coverage:roster.size};
}"""))
print(t.evaluate("""async()=>{
 const ok=(value,message)=>{if(!value)throw Error(message)};
 const byId=new Map(pool(false).map(unit=>[unit.id,unit]));
 const [masamune,justice,sedna,terra,estela,rira,athena]=['3051','3328','1515','2165','2171','1298','4025'].map(id=>byId.get(id));
 const basic={boss:3,bc:[],V:AVO,combo:85};
 for(const mp of [1,2]){
  const opts={...basic,mp};
  const solo=(c,k)=>tev([c],c.h[k],opts);
  ok(solo(masamune,1).tot===86*200&&solo(masamune,2).tot===86*300,'fixed damage uses actual combo');
  ok(justice.t[2][0]===6&&solo(justice,2).tot===5000+solo({...justice,skillPower:[{},{},{}]},2).tot,'Justice sourced attack plus fixed component');
  ok(solo(sedna,2).hitCount===2&&sedna.t[2][0]===5,'Sedna exact base and hit count');
  const withOne=tev([estela,sedna],sedna.h[2],opts).dm[1];
  const second={...terra,h:['','','']};
  ok(Math.abs(withOne/solo(sedna,2).tot-1.3)<1e-9,'known passive supports the actual attacker');
  ok(tev([estela,sedna,second],sedna.h[2],opts).dm[1]===withOne,'shared passive counted once');
  ok(tev([{...athena,h:['','','']},sedna,second],sedna.h[2],opts).dm[1]===withOne,'previously modeled Hard Mode uses the shared rule');
  const speed=sfDmg({T:[masamune],pattern:masamune.h[2],probe:true,ws:[[]],as:[null],O:{...opts,sfMode:1}});
  ok(speed.cells[0].total===86*300&&speed.cells[0].parts[0].flat===86*300,'speed uses the same combo fixed damage');
 }
 ok(rira.k[0][0].join()==='nb,0.5,s2','same official boost stays restricted to spirits');
 const pins=['3051','1515','3402'];
 const form=inventory.find(c=>c.inventoryOnly&&!c.o&&c.a===2&&canDraftForm(c,c.b));
 ok(form&&!pool(false,[form.b]).some(c=>c.id===form.b),'unowned form cannot enter the owned pool');
 oSet('c',form.b,1);
 ok(!pool(false).some(c=>c.id===form.b)&&teamCoverage(false).missing.includes(form.b),'new owned form waits for a model');
 Object.assign(AQ,{m:0,mp:1,all:0,a:2,boss:3,pin:pins.slice(),out:[],mix:1,bc:new Set(),rc:new Set(),rx:new Set(),res:null});
 setTab(TABS.findIndex(tab=>tab.page===auto));
 return {newlyOwned:form.b,coverage:byId.size};
}"""))
new_id=t.evaluate("() => inventory.find(c=>c.inventoryOnly&&c.o&&c.b in OD.c&&c.a===2).b")
if not t.locator('#teamSearch').is_visible():t.locator('#teamCoverage > summary').click()
t.locator('#teamSearch').fill('#1515')
assert t.locator('[data-team-pin="1515"]').is_disabled()
t.locator('#teamSearch').fill('#'+new_id)
t.locator('[data-team-pin="'+new_id+'"]').click()
t.wait_for_function("!AQ.run && Array.isArray(AQ.res)")
print(t.evaluate("""async id=>{
 const ok=(value,message)=>{if(!value)throw Error(message)};
 const valid=r=>{
  const i=r.T.findIndex(c=>c.id===id&&c.draft);
  return i>=0&&r.T.length===4&&!r.ws[i].length&&!r.as[i];
 };
 ok(AQ.res.some(valid)&&document.querySelector('#ar').textContent.includes('這格未計分'),'real search and pin in MP mode '+AQ.msg);
 Object.assign(AQ,{mp:2});
 await aRun();
 ok(AQ.res.some(valid),'new form in no-MP team '+AQ.msg);
 Object.assign(AQ,{m:2,sfMode:1,sfStage:0});
 await aRun();
 ok(AQ.res.teams.some(valid),'new form in speed team '+AQ.msg);
 const draft=pool(false,[id]).find(c=>c.id===id);
 ok(!draft.t.some(Boolean)&&!draft.k.some(ops=>ops.length),'draft form has no fabricated skill effects');
 DB.AU[id]=DB.AU['1515'];
 ok(pool(false).some(c=>c.id===id&&!c.draft)&&!teamCoverage(false).missing.includes(id),'published model takes over automatically');
 delete DB.AU[id];
 oSet('c',id,0);
 return {eighthBatchTeamModes:3,newFormModes:3};
}""",new_id))
print(t.evaluate("""async()=>{
 const ok=(value,message)=>{if(!value)throw Error(message)};
 const byId=new Map(pool(false).map(c=>[c.id,c]));
 const [aira,eliphas,hezu,silky,aurora,hem,nyudo,ea,chicken]=['5774','2023','3285','1123','1286','3513','4081','3209','2712'].map(id=>byId.get(id));
 const opts={boss:3,bc:[],V:AVO};
 const fast=(c,k,O)=>sfDmg({T:[c],pattern:c.h[k],probe:true,as:[null],ws:[[]],O:{...opts,...O,sfMode:1}}).cells[0];
 for(const mp of [1,2]){
  const O={...opts,mp};
  ok(aira.t.map(a=>a[1]).join()==='1,2,3'&&aira.t.every(a=>a[5]===10),'Aira exact hit count and cap');
  ok(Math.abs(skillPower(aira,2,{...O,extraPieces:5})-12.3)<1e-9,'Aira extra fire multiplier');
  ok(!puzzleSkills(aira,aira.h[2],85,{...O,firePieces:9}).includes(0)&&puzzleSkills(aira,aira.h[2],85,{...O,firePieces:10}).includes(0),'Aira chain threshold');
  ok(eliphas.t.map(a=>a[1]).join()==='5,7,7'&&eliphas.t.map(a=>a[0]).join()==='1.2,1.2,2','Eliphas split multipliers');
  const requirement=7-hezu.h[0].length/2;
  ok(skillPower(hezu,0,{...O,extraPieces:requirement-1,multiPieces:99})===1.8&&Math.abs(skillPower(hezu,0,{...O,extraPieces:requirement})-5.4)<1e-9,'Hezu counts removed pieces, not MP');
  ok(puzzleSkills(nyudo,nyudo.h[1],85,{...O,extraPieces:5}).includes(1)&&puzzleSkills(nyudo,nyudo.h[1],85,{...O,extraPieces:6}).join()==='2','Nyudo upgrades at fifteen wood pieces');
  ok(!skillShape(hem,1,O)&&skillShape(hem,1,{...O,fullHP:true})&&skillPower(hem,1,O)===6.5,'Hemera applies measured skill when HP is full');
  ok(skillPower(ea,1,O,3,9)===4.75&&skillPower(ea,1,O,3,10)===9.5,'Tennis Ea same-round boost at ten combos');
  ok(chicken.t[1][0]===12&&!skillShape(chicken,2,O),'suicidal recovery is excluded from normal damage trials');
  ok(tev([silky],silky.h[0],O).tot===0,'Silky uses no invented base multiplier');
  const board={...O,waterBoard:8};
  const quest=tev([silky],silky.h[0],board);
  ok(quest.tot>0&&Math.abs(fast(silky,0,board).total-quest.tot)<1e-6,'Silky remaining water pieces in quest and speed');
  ok(!skillShape(aurora,0,O)&&skillShape(aurora,0,{...O,bindCleared:1}),'Aurora opening bind gates casts');
 }
 const pins=['5774','2712','3153','2207'];
 const uses=teams=>teams.some(r=>r.T.length===4&&pins.every(id=>r.T.some(c=>c.id===id)));
 for(const mp of [1,2]){
  Object.assign(AQ,{a:1,boss:3,mp,pin:pins,m:0,firePieces:10,extraPieces:4});
  await aRun();
  ok(AQ.O.mp===mp&&uses(AQ.res),'R9 quest team '+mp+' '+AQ.msg);
 }
 for(const sfStage of [0,1]){
  Object.assign(AQ,{m:2,sfMode:1,sfStage});
  await aRun();
  ok(uses(AQ.res.teams),'R9 speed team '+sfStage+' '+AQ.msg);
 }
 return {ninthBatchTeamModes:3,coverage:byId.size};
}"""))
print(t.evaluate("""async()=>{
 const ok=(value,message)=>{if(!value)throw Error(message)};
 const byId=new Map(pool(false).map(c=>[c.id,c]));
 const [fran,silky,paris,oswald,poppa,pumpkin,khnum,amphi,zhang,ashura]=['3238','2106','946','3239','2555','5626','3077','5128','3003','1826'].map(id=>byId.get(id));
 const base={bc:[],V:AVO};
 const speed=(T,P,O)=>sfDmg({T,pattern:P,probe:!!P,as:T.map(()=>null),ws:T.map(()=>[]),O:{...O,sfMode:1}});
 const near=(a,b)=>Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b));
 for(const mp of [1,2]){
  const O={...base,mp,boss:3};
  ok(fran.t.map(a=>a[0]).join()==='2.75,2,6.25','Fran published quest multipliers');
  const board={...O,fireBoard:8,lightBoard:5};
  ok(skillPower(silky,0,board)===8&&skillPower(silky,1,board)===6,'Silky uses separate remaining colours');
  ok(puzzleSkills(silky,silky.h[2],85,board).length===0,'unmodeled third skill cannot become a substitute cast');
  for(const k of [0,1]){
   const q=tev([silky],silky.h[k],board);
   const s=speed([silky],silky.h[k],board).cells[0];
   ok(q.tot>0&&near(q.tot,s.total),'Silky board math same across quest and speed '+k);
  }
  ok(speed([silky],null,board).P===silky.h[0],'speed keeps the shorter fire shape when fire pieces give it more damage');
  ok(speed([silky],null,{...board,fireBoard:2,lightBoard:12}).P===silky.h[1],'speed switches to the light-piece skill on a matching board');
  const parisEval=tev([paris],paris.h[0],O);
  ok(parisEval.hitCount===3&&paris.t[0][0]===1,'Paris shares ID 538 and exactly three hits');
  ok(tev([paris],paris.h[0],{...O,bsp:5}).tot>parisEval.tot,'Paris God killer gated');
  for(const [k,element,advantage] of [[0,1,3],[1,3,2],[2,2,1]]){
   const fast=speed([oswald],oswald.h[k],{...O,boss:advantage}).cells[0];
   const hit=fast.parts.find(x=>x.k===k)?.hits[0];
   ok(hit?.el===element&&hit.em===2&&oswald.t[k][0]===4,'Oswald matchup follows actual attack element '+k);
  }
  const human={...O,bsp:6}, other={...O,bsp:5};
  const first=tev([poppa],poppa.h[0],human);
  ok(!first.tot&&first.appearance[0]?.enemy.nextAttack===20&&has(first.bits,['red']),'Poppa mitigates only the first human enemy attack');
  ok(!tev([poppa],poppa.h[0],other).appearance.length&&!tev([poppa],poppa.h[0],{...human,opened:true}).appearance.length,'Poppa respects enemy race and timing');
  ok(speed([poppa],null,{...human,sfStage:0}).cells[0].chips.join()==='20%'&&!speed([poppa],null,{...human,sfStage:1}).cells[0].chips.length,'human HP chip excluded in Grand Battle');
  ok(speed([poppa],null,{...human,sfStage:1}).appearance[0]?.enemy.nextAttack===20,'Grand Battle still reports outgoing-attack reduction');
  const pure=sfDmg({T:[poppa,pumpkin],as:[null,null],ws:[[],[]],O:{...human,sfMode:0,sfStage:0,strict:true}});
  ok(pure.cells[0].total===0&&pure.cells[0].chips.join()==='20%'&&pure.appearance.some(x=>x.convert?.count===2),'pure opener shows chip and conversion without invented direct damage');
  ok(tev([pumpkin],pumpkin.h[0],O).appearance[0]?.convert.count===2,'Pumpkin main slot conversion uses soul 99');
  ok(!tev([pumpkin],pumpkin.h[0],{...O,opened:true}).appearance.length,'Pumpkin conversion is an appearance effect');
  ok(!tev([amphi],amphi.h[0],O).tot&&has(amphi.c[0],['guts']),'Amphitrite contributes only the verified passive in this model');
  ok(has(zhang.c[0],['heal'])&&has(ashura.c[0],['core'])&&has(ashura.c[2],['red']),'verified recovery, core, and reduction roles');
  const khnumEval=tev([khnum],khnum.h[0],O);
  ok(!khnumEval.tot&&Battle.profile([khnum],khnumEval,3).supply===1,'Khnum contributes wood MP support without an assumed HP curve');
 }
 const pins=['2106','946','1826','5774'];
 const uses=teams=>teams.some(r=>r.T.length===4&&pins.every(id=>r.T.some(c=>c.id===id)));
 for(const mp of [1,2]){
  Object.assign(AQ,{a:1,boss:3,bsp:0,mp,pin:pins,m:0,fireBoard:8,lightBoard:5,waterBoard:0,woodBoard:0});
  await aRun();
  ok(AQ.O.mp===mp&&uses(AQ.res),'R10 quest team '+mp+' '+AQ.msg);
 }
 for(const sfStage of [0,1]){
  Object.assign(AQ,{m:2,sfMode:1,sfStage});
  await aRun();
  ok(uses(AQ.res.teams),'R10 speed team '+sfStage+' '+AQ.msg);
 }
 return {tenthBatchTeamModes:3,coverage:byId.size};
}"""))
print(t.evaluate("""async()=>{
 const ok=(condition,label)=>{if(!condition)throw Error(label)};
 const byId=new Map(pool(false).map(c=>[c.id,c]));
 const [jester,magami,mars,mushu,rakham]=['2154','3945','1796','537','3382'].map(id=>byId.get(id));
 const preview=(c,k,O)=>sfDmg({T:[c],pattern:c.h[k],probe:true,as:[null],ws:[[]],O:{...O,sfMode:1}});
 for(const mp of [1,2]){
  const O={mp,boss:3,bc:[],V:AVO};
  const roll=tev([jester],jester.h[2],O);
  ok(roll.tot===7&&roll.hitCount===1&&preview(jester,2,O).cells[0].total===7,'Jester single cast uses the documented lower bound');
  ok(!skillShape(jester,0,O)&&!skillShape(jester,1,O),'unknown random hit counts are excluded from ranking');
  ok(verifiedEffectsNote([jester],roll.fd).includes('77,777'),'Jester preview explains the published range');
  const armed=tev([magami],magami.h[2],O);
  ok(magami.w===2&&magami.y===1&&armed.fd[0].includes(2)&&!armed.tot,'Magami unlocks weapon slots without assuming Beast scaling');
  const bypass=tev([mars],mars.h[1],O);
  ok(has(bypass.bits,['ignoreDefUp'])&&!has(bypass.bits,['pen'])&&!bypass.tot,'Mars only bypasses defence-up');
  ok(!has(tev([mars],mars.h[2],O).bits,['ignoreDefUp']),'unknown higher skill cannot become a lower known counter');
  ok(verifiedEffectsNote([mars],bypass.fd).includes('無視敵人的防禦提升'),'Mars preview shows actual counter');
  const poison=tev([mushu],mushu.h[0],O);
  ok(!poison.tot&&!has(poison.bits,['abn'])&&verifiedEffectsNote([mushu],poison.fd).includes('25%'),'Mushussu has only the sourced poison resistance');
  const burn=tev([rakham],rakham.h[0],O);
  ok(!burn.tot&&burn.appearance[0]?.sneak&&verifiedEffectsNote([rakham],burn.fd).includes('火傷'),'Rakham timing and verified skill effect');
  const opening=sfDmg({T:[rakham],as:[null],ws:[[]],O:{...O,sfMode:0,strict:true}});
  ok(opening.cells[0].total===0&&appearanceNote(opening.appearance,false).includes('單體先制，傷害待查'),'pure opening shows verified timing and excludes unknown damage');
  ok(!tev([rakham],rakham.h[0],{...O,opened:true}).appearance.length,'Rakham first-strike does not repeat on an already open wave');
 }
 const pins=['2154','3945','537','3929'];
 const uses=teams=>teams.some(r=>r.T.length===4&&pins.every(id=>r.T.some(c=>c.id===id)));
 for(const mp of [1,2]){
  Object.assign(AQ,{a:5,boss:4,bsp:0,mp,pin:pins,m:0,bc:new Set(),out:[],mix:1});
  await aRun();
  ok(AQ.O.mp===mp&&uses(AQ.res),'R11 quest team '+mp+' '+AQ.msg);
 }
 for(const sfStage of [0,1]){
  Object.assign(AQ,{m:2,sfMode:1,sfStage});
  await aRun();
  ok(uses(AQ.res.teams),'R11 speed team '+sfStage+' '+AQ.msg);
 }
 const changed={T:[rakham],as:[null],ws:[[]],O:{sfMode:0,strict:true}};
 recalcSfTeam(changed);
 ok(changed.warns.some(message=>message.includes('有單體先制，傷害待查')),'form switching preserves the known opening attack warning');
 const specific=bcs(new Set(['defup','np','nd']));
 ok(specific.length===1&&specific[0][2].join()==='ignoreDefUp','defence-up filter survives distinct pierce and dispel restrictions');
 return {eleventhBatchTeamModes:3,coverage:byId.size};
}"""))
print(t.evaluate("""async()=>{
 const ok=(condition,label)=>{if(!condition)throw Error(label)};
 const ids=['3322','3323'];
 const missing=teamCoverage(false).missing;
 const draftPool=pool(false,ids),regular=pool(false);
 const profiles=DB.verifiedPreviews;
 for(const id of ids){
  const c=draftPool.find(c=>c.id===id),profile=profiles[id];
  ok(missing.includes(id)&&!regular.some(c=>c.id===id),'still requires a base multiplier: '+id);
  ok(c?.draft&&!c.t.some(Boolean)&&!c.h.some(Boolean),'pins wait for a damage model: '+id);
  ok(teamMatches(missing,id).includes('傷害待查'),'profile can be found in the live team search: '+id);
  const details=rosterSkillDetails(c);
  ok(details.includes(profile.passive)&&profile.skills.every(skill=>details.includes(skill.source)),'verified effects have official links: '+id);
  const skill=profile.skills.at(-1),pattern=skill.shape;
  ok(verifiedRosterNotes([c],pattern).includes(skill.effect),'preview recognizes the shown shape: '+id);
  ok(!verifiedRosterNotes([c],'00').includes(skill.name),'preview ignores unrelated shapes: '+id);
  for(const mp of [1,2]){
   const O={mp,boss:1,V:AVO};
   const quest=tev([c],pattern,O);
   const speed={T:[c],as:[null],ws:[[]],pattern,probe:true,O:{...O,sfMode:1}};
   ok(quest.tot===0&&quest.hitCount===0&&sfDmg(speed).cells.every(cell=>cell.total===0),'no unverified attack or hit count: '+id);
   ok(aDmgBar({T:[c],P:pattern,e:quest}).includes(skill.effect)&&sfDmgHtml(speed).includes(skill.effect),'round result explains confirmed skill: '+id);
   ok(!sfDmgHtml({...speed,O:{...speed.O,sfMode:0,strict:true}}).includes(skill.effect),'pure opening leaves puzzle skill out: '+id);
  }
 }
 const packs=[
  {a:5,boss:4,pin:['3322','1932','2794','2154']},
  {a:4,boss:5,pin:['3323','160','1352','985']},
 ];
 for(const pack of packs){
  const found=teams=>teams.some(r=>r.T.length===4&&pack.pin.every(id=>r.T.some(c=>c.id===id)));
  for(const mp of [1,2]){
   Object.assign(AQ,{...pack,m:0,mp,all:0,bc:new Set(),out:[],mix:1});
   await aRun();
   ok(AQ.O.mp===mp&&found(AQ.res)&&$('#ar').textContent.includes('已查證的技能'),'R12 quest '+mp+' / '+pack.a+' '+AQ.msg);
  }
  Object.assign(AQ,{m:2,sfMode:1,sfStage:0});
  await aRun();
  ok(found(AQ.res.teams)&&$('#ar').textContent.includes('已查證的技能'),'R12 speed '+pack.a+' '+AQ.msg);
 }
 const detail=[...$('#ar').querySelectorAll('details')].find(node=>node.querySelector('summary')?.textContent==='已查證的技能 · 傷害未計分');
 detail.open=true;
 ok(detail.querySelector('a[href*="actionskill_"]')&&document.documentElement.scrollWidth<=innerWidth,'verified effect panel fits mobile and links to source');
 return {twelfthBatchPreviews:ids.length,teamModes:3,coverage:regular.length};
}"""))
print(t.evaluate("""async()=>{
 const ok=(condition,label)=>{if(!condition)throw Error(label)};
 const c=pool(false).find(member=>member.id==='1932'),profile=DB.verifiedPreviews['1932'];
 ok(c&&!c.draft&&c.t[2][0]===8.5&&!teamCoverage(false).missing.includes(c.id),'Balin has the checked ordinary-form rate');
 ok(rosterSkillDetails(c).includes(profile.rateSource),'result links the public measurement');
 const pattern=c.h[2],pin=['1932','2154','3945','537'];
 for(const mp of [1,2]){
  const O={mp,boss:4,bsp:3,V:AVO};
  const measured=tev([c],pattern,O),human=tev([c],pattern,{...O,bsp:6});
  ok(measured.tot>0&&measured.best.k===2&&measured.hitCount===1,'base rate is used for the third skill');
  ok(human.tot===measured.tot,'about 17x remains a reference, leaving 8.5x as the conservative estimate');
  ok(c.t[0][0]===4&&!c.t[1]&&tev([c],c.h[0],O).tot>0&&!tev([c],c.h[1],O).tot,'measured first skill is active and unknown second skill is held');
  ok(aDmgBar({T:[c],P:pattern,e:measured}).includes(profile.turnEnd),'quest warns about curse after the turn');
  const speed={T:[c],pattern,as:[null],ws:[[]],probe:true,O:{...O,sfMode:1}};
  ok(sfDmg(speed).cells.find(cell=>cell.boss===O.boss)?.total===measured.tot&&sfDmgHtml(speed).includes(profile.turnEnd),'speed uses the same multiplier and shows the curse');
  const opening={...speed,O:{...speed.O,sfMode:0,strict:true}};
  ok(sfDmg(opening).cells.every(cell=>!cell.total)&&!sfDmgHtml(opening).includes(profile.turnEnd),'pure opening neither casts nor reaches turn end');
  Object.assign(AQ,{m:0,a:5,boss:4,bsp:3,mp,pin,out:[],bc:new Set(),mix:1});
  await aRun();
  ok(AQ.res.some(r=>r.T.some((member,i)=>member.id===c.id&&r.e.dm[i]>0)),'Balin is scored through the normal team search '+mp);
 }
 Object.assign(AQ,{m:2,sfMode:1,sfStage:0});
 await aRun();
 ok(AQ.res.teams.some(r=>r.T.some(member=>member.id===c.id))&&$('#ar').textContent.includes(profile.turnEnd),'Balin is ranked with a visible speed warning');
 return {balinBaseRate:8.5,teamModes:3,coverage:pool(false).length};
}"""))
print(t.evaluate("""async()=>{
 const ok=(condition,label)=>{if(!condition)throw Error(label)};
 const byId=new Map(pool(false).map(c=>[c.id,c]));
 const track=byId.get('2794'),empusa=byId.get('868'),balin=byId.get('1932'),vlad=byId.get('1720');
 const first=poolEntry(CM['1930'],'1930',true);
 ok(first.t[0][0]===4&&first.t.slice(1).every(x=>!x)&&first.row===balin.row,'Balin first evolution can be selected inside the existing roster entry');
 ok(rosterSkillDetails(first).includes('720')&&rosterSkillDetails(empusa).includes('186'),'measured damage is available in the result');
 for(const [id,count] of [['1718',1],['1719',2],['1720',3]]){
  const form=poolEntry(CM[id],id,true);
  ok(form.row===vlad.row&&form.h.filter(Boolean).length===count&&form.t[0][0]===4&&form.t.slice(1).every(x=>!x),'Vlad shares only the measured rate across forms: '+id);
 }
 for(const mp of [1,2]){
  const O={boss:5,mp,V:AVO};
  const cast=tev([track],track.h[1],{...O,enemyCount:1}),multi=tev([track],track.h[1],{...O,enemyCount:2});
  ok(skillPower(track,1,{...O,enemyCount:1})===10.5&&skillPower(track,1,{...O,enemyCount:2})===3.5&&Math.abs(cast.tot/multi.tot-3)<1e-9,'Track skill two only triples against the sole target');
  ok(!tev([track],track.h[2],O).tot,'unknown splash skill is held');
  ok(skillPower(empusa,0,O)===3,'Empusa tested base is used');
  for(const [c,k] of [[track,1],[empusa,0],[balin,0],[vlad,0]]){
   const real=tev([c],c.h[k],O).tot;
   const fast=sfDmg({T:[c],pattern:c.h[k],probe:true,as:[null],ws:[[]],O:{...O,sfMode:1}});
   ok(real>0&&fast.cells[0].total===real,'each measured skill works in speed '+c.id);
  }
 }
 const pin=['1720','868','3153','2207'];
 for(const mp of [1,2]){
  Object.assign(AQ,{a:1,boss:3,mp,pin,m:0,all:0,bc:new Set(),out:[],mix:1});
  await aRun();
  ok(AQ.res.some(team=>team.T.length===4&&pin.every(id=>team.T.some(member=>member.id===id))),'Vlad and Empusa enter actual quest team search '+mp);
 }
 Object.assign(AQ,{m:2,sfMode:1,sfStage:0});
 await aRun();
 ok(AQ.res.teams.some(team=>team.T.length===4&&pin.every(id=>team.T.some(member=>member.id===id))),'Vlad and Empusa enter actual speed team search');
 return {liveMeasuredSkills:4,coverage:byId.size};
}"""))
assert not errs,errs
b.close()
