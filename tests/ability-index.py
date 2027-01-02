import os,threading,http.server,json,pathlib
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public'))
data={}
folder=pathlib.Path('assets/abilities-zh')
manifest=json.loads((folder/'manifest.json').read_text())
for p in [folder/name for parts in manifest['groups'].values() for name in parts]:
 d=json.loads(p.read_text())
 for i,(rows,soul) in d['forms'].items():
  assert i not in data and rows and all(0<=x<len(d['rows']) for x in rows)
  data[i]=[d['rows'][x] for x in rows]
  assert all(len(x)==6 for x in data[i])
  assert 0<=soul<len(d['souls'])
assert len(data)==manifest['forms'] and sum(map(len,data.values()))==manifest['rows']
assert len(data)>3200 and all(i in data for i in ['5409','5985','6000','4714'])
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox'])
 t=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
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
 assert t.evaluate('indexedPages.size===searchGroups.size')
 assert t.evaluate("""()=>[...skillIndex.values()].some(a=>a.some(x=>x.text.startsWith('能力')&&x.key.includes(nz('額外報酬'))))""")
 assert t.evaluate("""()=>!!skillHit(CM['5409'],nz('開場'))""")
 # Actual mobile search field and rendered results, not just calling index functions.
 t.locator('#abilitytest').evaluate('(node)=>node.remove()')
 t.evaluate("setTab(0,'')")
 for q in ['額外報酬','傷害上限','開場','マルチピース']:
  t.locator('#q').fill(q)
  t.locator('#q').press('Enter')
  t.wait_for_function("list.length>0")
  assert t.evaluate("document.documentElement.scrollWidth<=390")
  print('mobile search',q,t.evaluate('list.length'))
 # Newly imported support: Chinese ability search + actual detail component.
 t.evaluate("setTab(1,'')")
 t.locator('#q').fill('消珠連擊結束時全屬性')
 t.locator('#q').press('Enter')
 t.wait_for_function("list.some(s=>String(s.i)==='6019')")
 t.evaluate("""()=>{const node=document.createElement('div');node.id='supporttest';node.innerHTML=sup(DB.SUP.find(s=>String(s.i)==='6019'))[1]();document.body.append(node)}""")
 t.wait_for_function("document.querySelector('#supporttest elest-abilities .wiki-spec')")
 assert t.locator('#supporttest elest-abilities .sk').count()==len(data['6019'])
 assert not errors,errors

 # Manifest version adds a new 6500+ group; simulate a network failure, then
 # retry via the actual mobile search status button without reloading the app.
 t2=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 t2.route('https://**',lambda r:r.abort())
 errors2=[];t2.on('pageerror',lambda e:errors2.append(str(e)))
 newgroup=max(13,max(map(int,manifest['groups']))+1)
 newid=str(newgroup*500+1)
 extra=f'g{newgroup}-0123456789abcdef.json'
 future={**manifest,'version':'0123456789abcdef','groups':{**manifest['groups'],str(newgroup):[extra]}}
 expected_groups=len(set(range(13))|set(map(int,future['groups'])))
 attempts=[0]
 def route_manifest(r):
  attempts[0]+=1
  if attempts[0]==1:r.fulfill(status=503,body='temporary failure')
  else:r.fulfill(json=future)
 t2.route('**/assets/abilities-zh/manifest.json',route_manifest)
 t2.route('**/assets/abilities-zh/'+extra,lambda r:r.fulfill(json={'forms':{newid:[[0],0]},'rows':[['1','進化:テスト','動態分片測試詞','動的索引','最初から','人工參考譯文']],'souls':[[]]}))
 t2.goto('http://127.0.0.1:%s/'%srv.server_port)
 t2.wait_for_function('typeof loadAbilityPage==="function"')
 t2.evaluate("(id)=>{CM['5409'].i.push(id);setTab(0,'')}",newid)
 t2.locator('#q').fill('動態分片測試詞')
 t2.locator('#q').press('Enter')
 t2.wait_for_function('indexFailed')
 t2.locator('#m [data-skill-retry]').click()
 t2.wait_for_function(f'indexedPages.size==={expected_groups} && !indexFailed')
 t2.wait_for_function("(id)=>list.some(c=>c.i.includes(id))",arg=newid)
 assert t2.evaluate("(id)=>skillIndex.get(id).some(x=>x.key.includes(nz('動態分片測試詞')))",newid)
 assert t2.evaluate("document.documentElement.scrollWidth<=390")
 assert not errors2,errors2
 print('future group, mobile failure/retry, support search/detail passed')
 print('ability index coverage' ,len(data),sum(map(len,data.values())),'search pages',t.evaluate('indexedPages.size'))
 b.close()
