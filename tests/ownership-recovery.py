import os,threading,http.server
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public'))
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 t=b.new_page(viewport={'width':390,'height':844})
 t.route('https://**',lambda r:r.abort())
 errs=[];t.on('pageerror',lambda e:errs.append(str(e)))
 t.goto('http://127.0.0.1:%s/'%srv.server_port)
 t.wait_for_function('typeof ownToggle==="function"')
 t.evaluate("""()=>{cur=4;Object.assign(OF,{k:'c',a:2,r:6,m:1,n:60});render()}""")
 id=t.locator('[data-own]').first.get_attribute('data-own')
 old=t.evaluate('(id)=>CB[id].o',id)
 t.once('dialog',lambda d:d.dismiss())
 t.locator('[data-own="'+id+'"]').click()
 assert t.evaluate('(id)=>CB[id].o',id)==old
 assert t.evaluate('ownUndoRead().length')==0
 t.once('dialog',lambda d:d.accept())
 t.locator('[data-own="'+id+'"]').click()
 assert t.evaluate('(id)=>!CB[id].o',id)
 assert t.evaluate('ownUndoRead().length')==1
 t.reload()
 t.evaluate("""()=>{cur=4;Object.assign(OF,{k:'c',a:2,r:6,m:1,n:60});render()}""")
 t.locator('#ownRecovery summary').click()
 t.locator('[data-own-undo="c,'+id+'"]').click()
 assert t.evaluate('(id)=>CB[id].o',id)==old
 assert t.evaluate('ownUndoRead().length')==0
 # Legacy explicit cancellation, no recent entry. Candidate, not auto-restored.
 t.evaluate('(id)=>{oSet("c",id,0);oRe()}',id)
 assert t.locator('[data-own-recover="'+id+'"]').count()==1
 t.once('dialog',lambda d:d.dismiss())
 t.locator('[data-own-recover="'+id+'"]').click()
 assert t.evaluate('(id)=>!CB[id].o',id)
 t.once('dialog',lambda d:d.accept())
 t.locator('[data-own-recover="'+id+'"]').click()
 assert t.evaluate('(id)=>CB[id].o',id)==old
 assert t.evaluate('document.documentElement.scrollWidth')<=390
 assert not errs,errs
 print('ownership recovery passed',id,old)
