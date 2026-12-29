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
t.evaluate("setTab(TABS.findIndex(tab=>tab.page===auto))")
def click(key):
 t.locator('[data-aq="'+key+'"]').first.click()
click('mp,1')
t.locator('summary').filter(has_text='MP 回合試算').first.click()
t.locator('#mpRound').fill('5')
t.locator('#mpRound').press('Tab')
assert t.evaluate('Battle.config().turn')==5
run=t.locator('[data-as]').first
run.click()
t.wait_for_function('AQ.run===1')
run.click()
t.wait_for_function("!AQ.run && AQ.msg==='已停止'")
click('mp,2')
assert t.locator('#mpRound').count()==0 and t.evaluate('Battle.config().turn')==1
t.evaluate('Object.assign(AQ,{a:3,boss:2,pin:["5987","5988","5919","5832"],mix:1});aRe()')
for key in ['mp,2','mp,1']:
 click(key)
 run.click()
 t.wait_for_function('!AQ.run && AQ.res?.length>0')
 assert t.locator('summary').filter(has_text='逐回合傷害比較').count()>0
 print(key,t.evaluate('AQ.msg'))
run.click()
t.wait_for_function("AQ.msg.includes('已取回配隊')")
t.locator('summary').filter(has_text='養成與技能資料來源').first.click()
field=t.locator('[data-form-atk]').first
unit=field.get_attribute('data-form-atk')
field.fill('1397')
t.get_by_text('儲存攻擊力並重新配隊').first.click()
t.wait_for_function('!AQ.run && AQ.res?.length>0')
assert t.evaluate('id=>AQ.res[0].T.some(c=>c.id===id&&c.q===1397)',unit)
click('m,2')
t.wait_for_function('!AQ.run')
click('sfMode,1')
t.locator('#sfHP').fill('1000')
t.locator('#sfHP').press('Tab')
run.click()
t.wait_for_function('AQ.res?.teams?.length>0')
# A custom ATK disables the measured opener. Unverified skills cannot satisfy the target.
assert not t.evaluate("AQ.res.teams[0].hpMet") and '資料不全，無法判定' in t.locator('#ar').inner_text()
run.click()
t.wait_for_function("AQ.msg.includes('已取回速刷')")
t.evaluate("Object.assign(AQ,{a:0,pin:[],sfMode:1,sfHP:0});aRe()")
run.click()
t.wait_for_function('AQ.run===1')
run.click()
t.wait_for_function("!AQ.run && AQ.msg==='已停止'")
assert not errs,errs
print('mobile passed')
b.close()
