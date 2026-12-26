"""Run with Python Playwright, chromium and a local checkout."""
import os, threading, http.server
from playwright.sync_api import sync_playwright
os.chdir('public')
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 t=b.new_page(viewport=dict(width=390,height=844))
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.route('https://**',lambda r:r.abort())
 t.goto('http://127.0.0.1:%s/?coach=1&raid=score'%server.server_port)
 t.click('[data-m=build]')
 t.wait_for_function('!AQ.run')
 def check(js):
  assert t.evaluate('()=>'+js),js
 check('AQ.O.mp===1 && AQ.O.score && AQ.res.length>0')
 check('document.documentElement.scrollWidth<=innerWidth')
 check("Battle.infer('unknown')===0 && Battle.infer('試練のクエスト')===2 && Battle.infer('ゲリラグランバトル')===1")
 check("canW(DB.AU['5988'],DB.AW['857'])&&!canW(DB.AU['5990'],DB.AW['857'])")
 check("AQ.res.every(r=>r.ws.every((a,i)=>a.every(([w])=>canW(r.T[i],DB.AW[w]))))")
 t.click('[data-aq="mp,2"]')
 check("!AQ.res&&Battle.mode()===2")
 t.click('[data-as]')
 t.wait_for_function('!AQ.run')
 check("!AQ.O.score&&AQ.O.mp===2&&AQ.res.length>0&&!AQ.res.some(r=>r.observed)")
 t.click('[data-aq="mp,0"]')
 for j,k,count in [('5919','5988',5),('5990','5988',1),('5989','5988',1),('5919','5990',1)]:
  t.evaluate("""async ([j,k])=>{AQ.pin=['5522',j,k,'5987'];await aRun()}""",[j,k])
  check("AQ.res.length===1&&AQ.res[0].observed.length==="+str(count)+"&&AQ.pin.every(i=>AQ.res[0].T.some(c=>c.id===i))")
  check("AQ.res.every(r=>r.ws.every((a,i)=>a.every(([w])=>canW(r.T[i],DB.AW[w]))))")
 t.evaluate("""async()=>{AQ.pin=['5522','5988','5987'];AQ.out=['5919'];await aRun()}""")
 check("AQ.res.length&&AQ.res.every(r=>!r.T.some(c=>c.id==='5919'))")
 t.click('[data-clear-stage]')
 check("!AQ.scoreTrial&&Battle.mode()===0&&!AQ.res&&!AQ.stageLabel")
 assert not errors,errors
 b.close()
 print('MP regression passed')
