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
t.evaluate("Object.assign(AQ,{sfHP:1000000,boss:0,a:0})")
t.locator('[data-coach]').first.click()
t.locator('#mentor [data-m=team]').click()
t.locator('#mentor [data-m=myfarm]').click()
t.wait_for_function('!AQ.run && AQ.res?.teams?.length>0')
print(t.locator('#ar').inner_text()[:200])
assert t.evaluate("""()=>{
 const r=AQ.res.teams[0];
 return AQ.sfPref===2&&r.hpMet&&r.rewards.lines.length>=3&&r.rd===Math.min(...sfDmg(r).cells.map(x=>x.total))&&AQ.res.teams.every(x=>x.rd>0)
}""")
assert t.evaluate("""()=>{
 const check=(ids,stage,sfStage=0)=>rewardList({T:ids.map(id=>({id})),ws:[[['656',stage]]],O:{sfStage},as:[]});
 return check(['2755'],1).lines.length===0 && check(['2755'],1).boost.length===0 &&
  check(['2755','1119'],1).boost.length===1 && check(['2755','1119'],1).lines.length===1 &&
  check(['4317'],3).lines.length===2 && check(['4317'],3).boost.length===1 &&
  check(['4317'],3,1).lines.length===0 &&
  AQ.res.teams.every(r=>r.rd>=AQ.sfHP && r.rewards.lines.length<=AQ.res.teams[0].rewards.lines.length);
}""")
assert '不裝武器估傷' in t.locator('#ar').inner_text()
assert t.evaluate('document.documentElement.scrollWidth')<=390
# Changing only a positive target must preserve all loadout constraints.
t.locator('[data-farm-limits] summary').click()
print(t.locator('[data-farm-limits]').inner_text())
assert t.evaluate("document.documentElement.scrollWidth<=390")
t.evaluate("window.prevPool=AQ.res.rewardPool")
t.locator('[data-farm-hp]').first.click()
t.wait_for_function('!AQ.run && AQ.res?.teams?.length>0')
assert t.evaluate("""()=>{
 const r=AQ.res.teams[0];
 return AQ.res.rewardPool===prevPool && AQ.sfHP===AQ.res.limits[0].max &&
   r.rewards.lines.length===AQ.res.limits[0].count&&r.rd>=AQ.sfHP&&r.O.sfHP===AQ.sfHP;
}""")
print(t.evaluate("""async()=>{
 const start=performance.now(); AQ.sfHP=300000;await aRun();
 return [performance.now()-start,AQ.msg,AQ.res.teams[0].rewards.lines.length];
}"""))
assert t.evaluate("AQ.res.rewardPool===prevPool&&AQ.res.teams[0].rewards.lines.length>=6")
assert t.evaluate("""async()=>{
 const key=searchKey(true);
 AQ.sfHP=0;const separate=searchKey(true)!==key;
 AQ.sfHP=1000000;await aRun();
 AQ.out.push(AQ.res.teams[0].M.id);
 const changed=searchKey(true)!==key;AQ.out.pop();
 return separate&&changed&&AQ.res.teams[0].O.sfHP===1000000&&AQ.res.teams[0].rd>=1000000;
}""")
t.evaluate("Object.assign(AQ,{sfPref:3});aRun()")
t.wait_for_function('!AQ.run && AQ.res?.teams?.length>0')
assert t.evaluate("AQ.res.teams[0].timing.open>=AQ.sfHP")
t.evaluate("Object.assign(AQ,{a:2,boss:1,sfMode:2,sfHP:0});aRun()")
t.wait_for_function('!AQ.run')
t.locator('[data-farm-retry]').click()
t.wait_for_function('!AQ.run && AQ.res?.teams?.length>0')
assert t.evaluate("AQ.a===2&&AQ.boss===1&&AQ.sfMode===1&&AQ.res.teams.every(r=>r.rd>0&&r.M.a===2)")
assert not errs,errs
print('farm mobile passed')
b.close()
srv.shutdown()
