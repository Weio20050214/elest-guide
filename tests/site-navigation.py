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
assert t.evaluate("""()=>DB.SG.every((x,i)=>stageHits(x.s).some(y=>y.index===i))""")
assert t.evaluate("""()=>stageHits('普羅基翁 113').some(x=>x.s.includes('113Very Hard'))""")
t.evaluate("setTab(13,'');window.previousNode=document.querySelector('#m > :first-child')")
t.locator('#q').fill('普羅基翁')
t.locator('#q').press('Enter')
assert t.evaluate("previousNode.isConnected && !!document.querySelector('#pageMatches [data-stage-hit]')")
t.locator('#q').fill('')
t.wait_for_function("!document.querySelector('#pageMatches')")
assert t.evaluate("previousNode.isConnected")
t.evaluate("setTab(0,'アリババ')")
t.locator('header [data-route=home]').click()
t.go_back()
t.wait_for_function("cur===0 && document.querySelector('#q').value==='アリババ'")
t.locator('#q').fill('普羅基翁 113')
t.locator('#q').press('Enter')
t.wait_for_timeout(320)
assert not t.locator('#gsd.on').count()
t.locator('#m details:has([data-stage-hit]) summary').first.click()
t.locator('#m [data-stage-hit]').first.click()
assert '113Very Hard' in t.locator('#m details[data-stage][open] summary').first.inner_text()
assert t.locator('#m [data-stage][open] [data-sg]').count()
assert t.evaluate("""()=>[...document.querySelectorAll('#m [data-uxguide]')].every(d=>{
 if(d.querySelector('.bd'))return false;
 uxGuideOpen(d);return d.outerHTML.includes('class="bd"')&&d.innerHTML.includes('summary')
})""")
assert t.evaluate("""async()=>{
 const pages=Object.assign({},...await Promise.all(Array.from({length:13},(_,i)=>fetch('/assets/skills-zh/20270101-'+i+'.json').then(r=>r.json()))))
 return DB.CH.every(c=>c.i.every(raw=>{
  const id=raw==='c1'?'5996':String(raw)
  const sk=c.sk?.find(r=>String(r[0])===String(raw))?.[1];
  return sk?.length&&sk.every(x=>x[1]&&x[1]!==x[2])||pages[id]?.length&&pages[id].every(x=>x[3]&&x[3]!==x[4])
 }))
}""")
t.wait_for_function("searchGroups&&indexedPages.size===searchGroups.size")
assert t.evaluate("""()=>skillIndex.size>=3209 && DB.CH.every(c=>c.i.every(i=>skillIndex.has(i==='c1'?'5996':String(i))))""")
for query in ['額外報酬','開場攻擊','貫通','戰鬥開始','水天候等級']:
 t.evaluate("setTab(0,'')")
 t.locator('#q').fill(query)
 t.locator('#q').press('Enter')
 print(query,t.evaluate("list.length"))
 assert t.evaluate("list.length>0")
 assert t.evaluate("document.documentElement.scrollWidth<=390")
assert t.evaluate("""()=>Object.entries(fieldData).every(([id,[a,p,q,h]])=>!!q&&h.every((shape,k)=>!!shape===!!audit.f[id][0][k]))""")
print(t.evaluate("""()=>[Object.keys(DB.AU).length,Object.values(DB.AU).filter(u=>u.fieldOnly).length,Object.values(DB.AU).filter(u=>u.fieldOnly&&u.t.some(Boolean)).length,teamCoverage(false).missing.length]"""))
assert t.evaluate("""()=>!DB.AU[558].t[2]&&!DB.AU[570].t[2]&&DB.AU[966].t[2][0]===6&&fieldInfo('3322').includes('技能形狀')""")
t.evaluate("setTab(13,'')")
print('db elements',t.locator('#m *').count())
assert t.locator('#db-forms tr').count()>0
while t.locator('[data-db-more]').count():
 t.locator('[data-db-more]').click()
assert t.evaluate("document.querySelectorAll('#db-forms tr').length===dbGroups.reduce((a,g)=>a+g.forms.length,0)")
assert t.evaluate("""async()=>{for(const [prefix,dict] of [['M',DB.ZM],['W',DB.ZW],['B',DB.BN]]){
 const div=document.createElement('div');div.innerHTML=zpage(prefix+':'+Object.keys(dict)[0]);
 const img=div.querySelector('img');await img.decode();if(!img.naturalWidth)return false;
}return true}""")

assert not errs,errs
print('Navigation, stage search, guides and Chinese skill coverage passed')
b.close()
srv.shutdown()
