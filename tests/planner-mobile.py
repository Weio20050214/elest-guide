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
t.evaluate("""()=>localStorage.setItem('elest_custom_cards',JSON.stringify({v:1,cards:['character','assist','weapon'].map((kind,i)=>({kind,id:String(97001+i),name:'sample'+i,element:3,species:1,atk:700,opening:true,owned:true,updatedAt:1,skills:[{shape:'001020',name:'test',mult:10}]}))}))""")
t.reload()
t.wait_for_function("!!window.__elestCustomCards && !!CM['97001']")
assert t.evaluate("""()=>searchableForms(false).includes('97001')&&asl().includes('97002')&&!!W['97003'].o&&SF_OPEN['97001'].k===0""")
assert t.evaluate("""()=>{
 window.__elestCustomCards.remerge();
 const s=DB.SG.find(x=>x.s.includes("プロキオン")&&x.s.includes("113Very Hard"));
 const el=document.createElement('div');el.innerHTML=uxStageBody(s);
 const b=el.querySelector('[data-sg]');
 Object.assign(AQ,{mpRound:7,noMpRound:4,multiPieces:81,fullHP:2,sfHP:9999});
 document.body.append(b);b.click();if(AQ.O)AQ.O.stop=1;
 return AQ.boss===2&&AQ.noMpRound===1&&AQ.mpRound===1&&!AQ.multiPieces&&!AQ.fullHP&&!AQ.sfHP&&AQ.mpStage===2&&inventory.filter(c=>c.b==='97001').length===1;
}""")
t.wait_for_function('!AQ.run')
for mode,mp in [(0,1),(0,2),(2,1),(2,2)]:
 print('test',mode,mp)
 print(t.evaluate("""async ([m,mp])=>{
 Object.assign(AQ,freshBattle(),{a:3,boss:2,m,mp,sfMode:1,sfStage:mp===1?1:0,stageLabel:'test',lv:110,mix:1,bc:new Set(),pin:['5987','5988','5919'],out:[],aid:null});
 await aRun();
 return [AQ.msg,primaryTeam()?.T.map(c=>c.id),upgradeRows(primaryTeam()).length]
 }""",[mode,mp]))
 key=t.evaluate('searchKey()')
 t.get_by_text('第 1 隊 · 養成與指定角色試算',exact=True).click()
 t.get_by_label('角色名稱或圖鑑 ID',exact=True).fill('5815')
 t.locator('[data-draw="5815"]').click()
 t.wait_for_function('!AQ.run')
 txt=t.locator('[data-draw="5815"]').evaluate('b=>b.parentElement.nextElementSibling.textContent')
 print(txt)
 assert '加入' in txt and t.evaluate('searchKey()')==key
 t.locator('#ld').fill('100')
 t.locator('#sameRound').check()
 t.locator('[data-la="1"]').click()
 assert t.evaluate('LG[0].estimate>0')
assert t.evaluate("""async()=>{
 Object.assign(AQ,{m:0,mp:2,pin:['5987','5988','5919','97001'],aid:'97002'});
 await aRun();
 return primaryTeam()?.as.includes('97002')&&primaryTeam()?.T.some(c=>c.id==='97001')
}""")
assert not errs,errs
print('planner mobile passed')
b.close()
