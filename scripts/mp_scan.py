"""Compile numeric MP hints from official skill and ability pages; never execute remote markup."""
import concurrent.futures as cf, json, html, re, time, urllib.request, unicodedata
from pathlib import Path

def texts(s,tag):
 return [unicodedata.normalize('NFKC',html.unescape(re.sub('<[^>]*>','',t))).strip() for t in re.findall('<'+tag+'[^>]*>(.*?)</'+tag.split()[0]+'>',s,re.S)]
def parse(s,w):
 if 'class="monsterDetail_skill"' not in s:return
 skill,_,ability=s.split('class="monsterDetail_skill"',1)[1].partition('class="monsterDetail_ability"')
 ab=ability.split('</section>')[0]
 skills=texts(skill,'p class="m0"' if w else 'dd')
 if not skills:return
 def flag(t):
  r=0
  if 'マルチピース' in t:
   if re.search('マルチピース.{0,18}(多く|多いほど|多い程|数に応じ|数が多|につき|比例)',t):r|=1
   if re.search('マルチピース.{0,18}(増や|増加|増え|貯め|加算|上げ)',t):r|=2
   if re.search('マルチピース.{0,16}(消費|減ら|消去)',t):r|=4
   if re.search('マルチピース.{0,14}(以上|以下|未満)',t):r|=8
   if re.search(r'マルチピース.{0,6}(?:を|が)\d+(?:\.\d+)?倍に',t):r|=2
   if re.search(r'マルチピース.{0,8}コンボ数に上乗せ',t):r|=256
   if re.search(r'マルチピース.{0,10}(?:ごとに|毎に|数だけ追加発動)',t):r|=512
   if re.search(r'マルチピース.{0,12}(?:×|量に応じて)',t):r|=1
   if 'マルチピースに変換' in t:r|=2048
   if not r:r|=1024
  if '再コンボ' in t:r|=16
  if '重複あり' in t:r|=32
  if '次に受ける' in t:r|=64
  if 'ターンの間' in t:r|=128
  return r
 def hints(t):
  a=[]
  for m in re.finditer(r'(全属性の?|[火水木光闇の])?マルチピース(最大数増加量|最大数の上限|上限数)(?:が|を)?(\d+)',t):
   k=m[2]; a.append([max(0,' 火水木光闇'.find(m[1] or ' ')),0 if k=='上限数' else 1 if '上限' in k else 2,int(m[3])])
  return a
 if w:
  ranks=ab.split('<div class="WeaponDetail_base">')[1:]
  return [[flag(t) for t in skills],[hints(''.join(texts(t,'p class="m0"'))) for t in ranks]]
 return [[flag(t) for t in skills],hints(''.join(texts(ab,'p class="m0"')))]
def main():
 root=Path('public/assets')
 db=json.JSONDecoder().raw_decode((root/'db.v9.js').read_text()[9:])[0]
 path=root/'battle-engine.v2.json'
 out=json.loads(path.read_text()) if path.exists() else {}
 keys=['m'+str(c['o']) for c in db['CH'] if c.get('o')]+['w'+str(c['i']) for c in db['WE'] if c.get('o')]+['m'+i for i in db['AU']]+['w'+i for i in db['AW']]
 def read(k):
  w=k.startswith('w')
  url='https://elementalstory.com/'+('weapon' if w else 'monster')+'_'+k[1:]+'/'
  try:
   with urllib.request.urlopen(url,timeout=12) as response:
    v=parse(response.read(500000).decode(),w)
    if v:out[k]=v
  except (OSError,ValueError):pass
  finally:time.sleep(.35)
 pending=[k for k in dict.fromkeys(keys) if k not in out]
 with cf.ThreadPoolExecutor(6) as ex:list(ex.map(read,pending))
 print('Indexed',len(out),'of',len(set(keys)))
 if not out:raise RuntimeError('empty index')
 path.write_text(json.dumps(out,sort_keys=True,separators=(',',':')))
if __name__=='__main__':main()
