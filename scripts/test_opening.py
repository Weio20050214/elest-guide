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
 check("AQ.res[0].T.map(c=>c.id).sort().join()==='5522,5919,5987,5988'")
 check("!AQ.pure&&AQ.O.race&&surv(0,AQ.O)===0&&surv(0,{hard:true})<surv(0,{mp:2})")
 check("!has(pool(0).find(c=>c.id==='5832').c[0],['heal','guts'])")
 check("weatherAt('537',4)===0&&weatherAt('537',5)===3")
 t.click('[data-aq="m,2"]')
 check("AQ.res.teams.length>0&&document.documentElement.scrollWidth<=innerWidth")
 check("document.body.innerText.includes('出手順序')")
 check("""(()=>{const r=AQ.res.teams[0], dmg=sfDmg(r),hit=dmg.cells[1].parts.find(x=>x.name===N('5832'));
 return r.M.id==='5832'&&!r.penSrc&&r.T.some(c=>c.id==='5987')&&!dmg.P&&hit.h===2&&hit.boost>=51&&hit.amp===8&&dmg.cells[2].parts.at(-1).amp===1&&hit.src==='操作開始自動技'&&hit.d===dmg.cells[1].total&&hit.calibrated&&!hit.hits[0].hc&&hit.d>18603408512&&sfDmg({...r,as:[],ws:r.T.map(()=>[])}).cells[1].total===18603408512
 })()""")
 t.click('[data-aq="a,0"]')
 t.click('[data-aq="sfMode,3"]')
 t.click('[data-as]')
 check("AQ.res.teams.length&&AQ.res.teams.every(r=>r.M.id==='4022'&&r.penSrc&&sfDmg(r).cells.every(x=>x.parts.every(p=>!p.src.includes('操作'))))")
 check("document.body.innerText.includes('敵方效果前')&&document.documentElement.scrollWidth<=innerWidth")
 results=t.evaluate("""()=>{const log=[];
 for(const [a,sfMode,sfPen,all] of [[0,0,0,0],[3,0,0,0],[3,2,0,0],[0,0,1,0],[3,0,1,0],[0,3,1,0],[3,1,0,0],[0,2,0,1],[0,0,0,1]]){
 Object.assign(AQ,{a,boss:2,sfMode,sfPen,all});const r=sfBuild();
 for(const x of r.teams){
  if(!Number.isFinite(x.rd)||x.rd<=0||sfPen&&!x.penSrc||x.T.length!==4)throw Error('bad team '+JSON.stringify([a,sfMode,sfPen,x.M.id,x.rd]))
  if(!x.ws.every((arr,i)=>arr.every(([w,s])=>canW(x.T[i],DB.AW[w])&&(all||W[w].o===s))))throw Error('weapon')
  if(sfMode>=2&&sfDmg(x).cells.some(c=>c.parts.some(p=>p.src.includes('操作'))))throw Error('timing')
  if(!sfMode&&sfDmg(x).cells.some(c=>c.parts.some(p=>p.src.includes('轉珠'))))throw Error('late skill')
 }
 log.push([a,sfMode,sfPen,all,r.teams.length,r.teams[0]?.M.id])
 }
 Object.assign(AQ,{a:3,sfMode:0,sfPen:0,all:0,pin:['5987','5832'],out:['5988']});
 const q=sfBuild();if(!q.teams.length||q.teams.some(x=>x.T.some(c=>c.id==='5988')||!AQ.pin.every(id=>x.T.some(c=>c.id===id))))throw Error('pin')
 return log}""")
 print(results)
 assert not errors,errors
 b.close()
