import os,threading,http.server
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public'))
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 t=b.new_page(viewport=dict(width=390,height=844))
 errs=[]
 t.on('pageerror',lambda e:errs.append(str(e)))
 t.on('console',lambda m:print(m.text) if m.type=='error' and 'Mechanism' in m.text else None)
 t.route('https://**',lambda r:r.abort())
 t.goto('http://127.0.0.1:%s/'%srv.server_port)
 t.wait_for_function('!!window.ElestMechanism')
 assert t.evaluate("""()=>{const a={a:3,links:[[],[],[],[]],shapes:[{slot:1,h:'000102'},{slot:3,h:'001011'}]},b={a:3,shapes:[{slot:1,h:'001011'}]},c={a:2,shapes:[{slot:1,h:'001011'}]},d={a:3,shapes:[{slot:3,h:'001011'}]};return ElestMechanism.linkLevel([a,b,c,d],0,[[3],[1],[1],[3]])===2&&ElestMechanism.linkLevel([a,b,c,d],0,[[1],[1],[1],[3]])===0}""")

 for m,mp,bc in [(0,1,[]),(0,2,['co','cb']),(2,2,[])]:
  r=t.evaluate("""async ([m,mp,bc])=>{
  Object.assign(AQ,freshBattle(),{m,mp,a:3,mix:1,bc:new Set(bc),pin:[],out:[],aid:null,sfMode:1,sfStage:0,sfPref:2});
  const start=performance.now(); const r=await ElestMechanism.run({stop:0},()=>{});
  return {ms:Math.round(performance.now()-start),n:r.L,count:r.examined,results:r.results.map(q=>({ids:q.T.map(c=>c.id),owners:q.T.every(c=>CM[c.id]?.o===c.id),as:q.as,unique:new Set([...q.T.map(c=>c.row),...q.as.filter(Boolean).map(id=>CM[id]?.b||id)]).size===4+q.as.filter(Boolean).length,orders:q.exams,style:q.style,mpTags:q.active.flat().filter(k=>['mpGain','mpUse','mpCap'].includes(k))})),coverage:r.coverage,html:ElestMechanism.panel().length};
  }""",[m,mp,bc])
  print(r,flush=True)
  assert r['coverage']['loaded']==r['coverage']['total'] and r['coverage']['rows']>0 and r['coverage']['forms']>0
  if mp!=1: assert all(not x['mpTags'] for x in r['results'])
  assert r['results'] and all(x['owners'] and x['unique'] and x['orders']==24 for x in r['results'])
 t.evaluate("""()=>{const m=document.querySelector('#m');m.innerHTML=ElestMechanism.panel()}""")
 assert t.locator('#mechanism-results').count()==1
 assert t.evaluate('document.documentElement.scrollWidth')<=390
 t.locator('[data-mech-note]').first.fill('測試：技能機制互補')
 t.locator('[data-mech-save]').first.click()
 assert t.evaluate("JSON.parse(localStorage.getItem('elest_mechanism_success_v1'))[0].note")=='測試：技能機制互補'
 t.get_by_text('完整技能連動、輔助、武器與實戰佐證').first.click()
 t.get_by_text('Ability 判讀',exact=False).first.click()
 assert t.get_by_text('描述已確認',exact=False).count()>0
 t.locator('details[data-mech-skill] summary').first.click()
 t.wait_for_selector('elest-skills .wiki-spec')
 assert t.evaluate("""async()=>{AQ.pin=['5987','5988','5919'];AQ.out=['5990'];AQ.m=0;AQ.mp=1;const r=await ElestMechanism.run({stop:0},()=>{});return r.results.length&&r.results.every(x=>AQ.pin.every(id=>x.T.some(c=>c.id===id))&&!x.T.some(c=>c.id==='5990'))}""")
 assert t.evaluate("""async()=>{AQ.pin=[];AQ.a=1;AQ.m=2;const task={stop:false};await ElestMechanism.run(task,()=>task.stop=true);return task.stop}""")
 assert not errs,errs
 print('mechanism integration passed')
