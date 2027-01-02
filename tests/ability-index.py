import os,threading,http.server,json,pathlib
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public'))
data={}
for p in pathlib.Path('assets/abilities-zh').glob('*.json'):
 d=json.loads(p.read_text())
 for i,(rows,soul) in d['forms'].items():
  assert i not in data and rows and all(0<=x<len(d['rows']) for x in rows)
  data[i]=[d['rows'][x] for x in rows]
  assert all(len(x)==6 for x in data[i])
  assert 0<=soul<len(d['souls'])
assert not any(r[5]=='待翻譯' for rows in data.values() for r in rows)
assert all(r[2] and r[3] and r[2]!=r[3] for rows in data.values() for r in rows if r[5]=='人工參考譯文')
assert len(data)>3200 and all(i in data for i in ['5409','5985','6000','4714'])
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 t=b.new_page(viewport={'width':390,'height':844})
 t.route('https://**',lambda r:r.abort())
 errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto('http://127.0.0.1:%s/'%srv.server_port)
 t.wait_for_function('typeof loadAbilityPage==="function"')
 t.evaluate("""()=>{const node=document.createElement('div');node.id='abilitytest';node.innerHTML=wikiDescription(CM['5409']);document.body.append(node)}""")
 t.wait_for_function("document.querySelector('#abilitytest elest-abilities .wiki-spec')")
 assert t.locator('#abilitytest elest-abilities .sk').count()==len(data['5409'])
 assert t.locator('#abilitytest elest-abilities').get_by_text('日文原文').count()==len(data['5409'])
 assert t.locator('#abilitytest elest-abilities').inner_text().find('SOUL')!=-1
 t.evaluate("""async()=>{await ensureSkills('額外報酬')}""")
 assert t.evaluate('indexedPages.size')==13
 assert t.evaluate("""()=>[...skillIndex.values()].some(a=>a.some(x=>x.text.startsWith('能力')&&x.key.includes(nz('額外報酬'))))""")
 assert t.evaluate("""()=>!!skillHit(CM['5409'],nz('開場'))""")
 assert not errors,errors
 print('ability index coverage',len(data),sum(map(len,data.values())),'search pages',t.evaluate('indexedPages.size'))
 b.close()
