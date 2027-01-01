import os, threading, http.server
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
 t.wait_for_function('typeof ownApplySnapshot==="function"')
 data=t.evaluate("""()=>({badChars:Object.entries(roster.snapshot20270102.chars).filter(([b,f])=>CB[b]?.o!==f),badWeapons:Object.entries(roster.snapshot20270102.weapons).filter(([i,v])=>W[i]?.o!==v),chars:Object.keys(roster.snapshot20270102.chars).length,weapons:Object.keys(roster.snapshot20270102.weapons).length})""")
 print(data);assert not data['badChars'] and not data['badWeapons']
 t.evaluate("""()=>{const s=roster.snapshot20270102;const [c]=Object.keys(s.chars);const [w]=Object.keys(s.weapons);oSet('c',c,0);oSet('w',w,0);const other=inventory.find(x=>x.o&&!s.chars[x.b]);oSet('c',other.b,0);window.other=other.b;const higher=Object.keys(s.weapons).find(i=>s.weapons[i]<5&&i!==w);oSet('w',higher,5);window.higher=higher;cur=4;render()}""")
 assert t.locator('[data-own-snapshot]').count()==1
 t.locator('[data-own-snapshot]').click()
 assert t.evaluate('ownSnapshotPending().chars.length+ownSnapshotPending().weapons.length')==0
 assert t.evaluate('!CB[window.other].o&&W[window.higher].o===5')
 ids=t.evaluate('()=>[window.other,window.higher]')
 t.reload()
 assert t.evaluate('ownSnapshotPending().chars.length+ownSnapshotPending().weapons.length')==0
 assert t.evaluate('([c,w])=>!CB[c].o&&W[w].o===5',ids)
 assert not errs,errs
 print('snapshot ownership passed')
 b.close()
