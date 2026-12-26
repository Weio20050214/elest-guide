from pathlib import Path
p=Path('public/index.html')
s=p.read_text()
button='<button type="button" data-coach>✧　我現在該做什麼？　›</button>'
for old,new in [
 ('<h3>常用功能</h3>',button+'<h3>常用功能</h3>'),
 ('<h2>自動配隊</h2>${guideChoice()}','<h2>自動配隊</h2>'+button+'${guideChoice()}'),
 ('<script type="module" src="/assets/firebase-sync.v2.js"></script>','<script defer src="/assets/advisor-preview.js"></script>'),
 ('function uxHead(c){',"""function uxHead(c){
 const now=c.f.find(x=>x[0]===c.o)"""),
 ("""(val==='—'?'未評分':(c.f.length>1?'最高':'')+(f[4]?'評分':'推估'))""","""(now&&now[2]&&now[2]<val?'目前 '+uxGrade(now[2])+' '+now[2]+(now[4]?'':' 估')+' → '+(f[3]===4?'真究極':f[3]===3?'究極':'最高')+' '+val+(f[4]?'':' 估'):val==='—'?'未評分':(c.f.length>1?'最高':'')+(f[4]?'評分':'推估'))"""),
 ('我的攻略首頁</h2>','我的攻略首頁</h2><small>操作預覽 · 站內預設持有 · 不同步</small>')]:
 assert s.count(old)==1, old
 s=s.replace(old,new)
p.write_text(s)
