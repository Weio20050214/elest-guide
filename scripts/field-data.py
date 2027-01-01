"""Generate the non-DB combat supplement from cached public monster_ID pages."""
import sys,re,json,glob,unicodedata,html
from pathlib import Path
root=Path('public/assets')
db=json.loads((root/'db.v9.js').read_text()[9:].strip().rstrip(';'))
pages={i:s for f in glob.glob(str(root/'skills-zh/20270101-*.json')) for i,s in json.load(open(f)).items()}
def clean(x):return unicodedata.normalize('NFKC',html.unescape(re.sub('<[^>]*>','',x))).strip()
def getnum(pattern):
 m=re.search(pattern,h)
 return int(m[1]) if m else 0
audit=json.JSONDecoder().raw_decode((root/'skill-audit.v1.js').read_text().split('EL_AUDIT=')[1])[0]
# Reuse an exact same skill only if all known per-hit rates agree.
references={}
for form,e in audit['f'].items():
 for k,(sid,r) in enumerate(zip(*e[:2])):
  if not sid or not isinstance(r,list) or r[2]<=0:continue
  references.setdefault(sid,[]).append((form,k,r))
out={}
shared={}

for i,skills in sorted(pages.items(),key=lambda x:int(x[0])):
 if i in db['AU']:continue
 h=(Path(sys.argv[1])/i).read_text()
 a=getnum('MonsterAttribute_(\\d+)')
 p=getnum('MonsterSpecies_(\\d+)')
 q=getnum('MAX ATK</span>\\s*<span>([0-9]+)')
 section=h.partition('class="monsterDetail_skill"')[2].split('</section>')[0]
 blocks=re.findall(r'<a href="/actionskill_(\d+)/"(.*?)</a>',section,re.S)
 assert len(blocks)==len(skills)
 shapes=['']*3;flags=[0]*3;attack=0;aoe=0
 for (slot,sid,n,z,j),(num,block) in zip(skills,blocks):
  k=slot-1
  assert int(num)==sid and j==clean(re.search(r'<dd>(.*?)</dd>',block,re.S)[1])
  grid=[[int(v) for v in re.findall(r'skill_puzzle_param_(\d+).png',row)]for row in re.findall(r'<tr.*?>(.*?)</tr>',block,re.S)]
  pts=[(x,y)for y,row in enumerate(grid)for x,v in enumerate(row)if v]
  if pts and len(grid)==5 and all(len(row)==6 for row in grid):
   x0=min(x for x,y in pts);y0=min(y for x,y in pts)
   shapes[k]=''.join(f'{x-x0}{y-y0}'for x,y in pts)
   if any(grid[y][x]!=a for x,y in pts):continue
  else:continue
  if a not in range(1,6) or not p or not q or re.search('アリーナ|発動スキル効果なし|発動できない|気絶するまで|次のターン|ターン後|代わりに|によって変化|条件を満た|ランダム|チャージ|消費して|以下の時|以上の時|に変化する|以降に|を満たすと',j):continue
  if re.search('岩を[0-9]+つ破壊|盤面にある全ての岩を破壊|盤面の岩を全て破壊',j):flags[k]|=16
  if re.search('味方全(員|体)の受けるダメージを(少し|大きく|かなり|大幅に)?軽減',j):flags[k]|=128
  if re.search('盤面の(全ての|すべての)?異常ピースを(全て|すべて)?(消し去|元に戻|正常に)',j):flags[k]|=32
  if re.search('味方(全員|全体)のHPを(少し|大きく|わずかに|かなり|大幅に)?回復',j):flags[k]|=256
  if re.search('敵全体の(ほぼ全ての|ほぼすべての|全ての)?補助効果を解除',j):flags[k]|=4
  if re.search('盤面の(全ての|すべての)?コアに[0-9]+ダメージ',j):flags[k]|=16
  if re.search('敵(単体|全体)に[^、]{0,25}'+(' 火水木光闇'[a])+'属性の?(?:[0-9]+連続)?攻撃',j):
   attack|=1<<k
   if j.startswith('敵全体に'):aoe|=1<<k
   if re.search('貫通効果を(持|も)った',j):flags[k]|=1
   rates=references.get(sid,[])
   if i not in audit['f'] or audit['f'][i][1][k]!=0 or len({tuple(r[:2]) for _,_,r in rates})!=1:continue
   if not re.fullmatch('敵(単体|全体)に(超強力な|強力な)?[火水木光闇]属性の?([0-9]+連続)?攻撃',j):continue
   for form,slot,r in rates:
    if (form,slot) in [('558',2),('570',2)] or r[0]<=0:continue
    if not any(row[0]==slot+1 and row[1]==sid and row[2]==n and row[4]==j for row in pages.get(form,[])):continue
    ref=(Path(sys.argv[1])/form).read_text()
    effect=re.search(r'<a href="/actionskill_'+num+r'/"(.*?)</a>',ref,re.S)
    if effect and re.findall(r'skill_puzzle_param_(\d+)',effect[1])==re.findall(r'skill_puzzle_param_(\d+)',block):
     shared[i+':'+str(k)]=[int(form),slot,sid]
     break
 out[i]=[a,p,q,shapes,flags,attack,aoe]
(root/'field-data.v1.js').write_text('globalThis.elestFields='+json.dumps(out,separators=(',',':'))+';\nglobalThis.elestShared='+json.dumps(shared,separators=(',',':'))+';\n')
print(len(out),sum(bool(x)for v in out.values() for x in v[3]),sum(not v[2] for v in out.values()))

print("shared",len(shared))
