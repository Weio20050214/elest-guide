"""Rebuild from elementalstory.com monster_ID and weapon_ID pages cached under mpraw/mID,wID."""
import html,json,re,unicodedata
from pathlib import Path
root=Path('public/assets')
D=json.JSONDecoder().raw_decode((root/'db.v9.js').read_text()[9:])[0]
def read(s,t):
 return [unicodedata.normalize('NFKC',html.unescape(re.sub('<[^>]*>','',x))).strip() for x in re.findall('<'+t+'[^>]*>(.*?)</'+t.split()[0]+'>',s,re.S)]
def pve(t):
 t=re.sub(r'\(アリーナ[^)]*\)','',t)
 return '、'.join(x for x in t.split('、') if not re.search('アリーナ(時|では|でのみ|中|の場合|限定)',x))
def support(s):
 out=0
 for x in re.split('[、。]',pve(s)):
  if re.search('自身|自分|敵のHP|敵全体のHP|回復しな|回復できな|回復不可|回復効果|回復量|回復を無効',x):continue
  if re.search('HP.{0,18}回復|味方.{0,10}を回復|リジェネ',x):out|=256
  if re.search('受けるダメージ.{0,18}(軽減|減少|低下|カット|減ら|無効|半減)|ダメージ軽減|被ダメージ.{0,10}(軽減|減少)|ダメージを軽減|敵.{0,7}与えるダメージ.{0,12}(低下|減少|半減)',x) and '属性の敵' not in x and '敵全体の受ける' not in x:out|=128
  if re.search('味方.{0,35}(耐える|気絶しない|踏みとどま)',x):out|=64
 return out
def mask(c,t):
 return ((c & ~448)|(c&support(t))) if t else (c&~448)
def only(t):return bool(re.match('^アリーナ(時|で|中|限定)',t) and not re.search('クエスト|通常時|それ以外|ピース操作終了後',t))
def build():
 m={};w={};ns=nw=na=0;missing=[]
 for i in D['NM']:
  file=Path('mpraw/m'+i)
  if not file.exists():missing.append(i);continue
  sk,_,ab=file.read_text().split('class="monsterDetail_skill"',1)[1].partition('class="monsterDetail_ability"')
  ab=ab.split('</section>')[0];sk=sk.split('</section>')[0]
  names=read(sk,'dt');ss=read(sk,'dd');ns+=len(ss)
  a=read(ab,'p class="m0"');na+=len(a)
  labels=read(ab,'a href="/ability_')
  body='、'.join(x for k,x in enumerate(a) if k<len(labels) and not re.match('アシスト|リンク|カスタム',labels[k]))
  c=D['AU'].get(i,{'c':[0]*4,'t':[0]*3});r={};cc=[mask(b,x) for b,x in zip(c['c'],[body]+ss)]
  if len(cc)==4 and cc!=c['c']:r['c']=cc
  for j,(n,x) in enumerate(zip(names[:3],ss)):
   if only(x):r.setdefault('ban',[]).append(j);continue
   if j>2:continue
   ref=r'(?:スキル'+str(j+1)+r'|(?:「[^」]+」)*「'+re.escape(n)+r'」(?:「[^」]+」)*)を発動'
   for trigger,key in [('ピース操作開始時|敵出現時とピース操作開始時','tap'),('敵出現時|バトル開始時','open')]:
    hit=re.search('(?:^|、)(?:'+trigger+r')(?:と(?:ターン終了時|ピース操作開始時|ダメージを受けた時|ダメージを受けたとき))?に?、?'+ref,body)
    if hit and not re.search('アリーナ時、?$',body[:hit.start()]):
     r.setdefault(key,[]).append(j)
     if '貫通' in pve(x).split('ピース操作終了')[0] and re.search('貫通効果を(持|も)つ|貫通効果を持った|貫通攻撃',pve(x)):r.setdefault('pierce',[]).append(j)
     for l,desc in zip(labels,a):
      if re.search(ref,desc) and l.startswith(('覚醒','EX')):r[key+'Unlock']=1 if l.startswith('覚醒') else 2
   if re.search('敵全体に[^、]{0,32}攻撃|敵全体を[^。]*にし、.属性の[0-9]+連続攻撃',pve(x)) and c['t'][j]:r.setdefault('aoe',[]).append(j)
  nxt=re.search('敵出現時[^。]{0,35}次の攻撃を([0-9,]+)%強化',body)
  if nxt:r['next']=int(nxt[1].replace(',',''))/100
  if re.search('先頭の味方の属性のピースが盤面にあれば',body):r['board']=1
  if i not in D['AU']:
   if 'tap' in r or 'open' in r:m[i]=r
   continue
  if 'アリーナ' in body+''.join(ss):r['arena']=1
  for color in re.findall('([火水木光闇])属性の敵の与えるダメージ.{0,9}(?:低下|減少)',pve(body)):r['vs']=' 火水木光闇'.index(color)
  if r:m[i]=r
 for i,c in D['AW'].items():
  sk,_,ab=Path('mpraw/w'+i).read_text().split('class="monsterDetail_skill"',1)[1].partition('class="monsterDetail_ability"')
  ss=read(sk,'p class="m0"');pa=ab.split('</section>')[0].split('<div class="WeaponDetail_base">')[1:];nw+=len(ss)
  assert len(ss)==len(pa)==5,i
  ranks=[]
  for j,x in enumerate(ss):
   y=' '.join(read(pa[j],'p class="m0"'));a,b=c['c'][j]
   u,v=0 if only(x) else mask(a,x),0 if only(y) else mask(b,y)
   f=int(only(x))+2*int(only(y))+4*int('ピース操作終了' in x)+8*int('チャージ済み' in x)
   weather=re.search('バトル開始時、天候が([火水木光闇])になる',y)
   if weather:f|=' 火水木光闇'.index(weather[1])<<4
   mm=re.fullmatch(r'([火水木光闇])属性の味方全員の(?:与える)?ダメージが(\d+)%アップ(?:\(重複あり\))?',y.strip())
   ranks.append([u,v,f]+([' 火水木光闇'.index(mm[1]),int(mm[2])] if mm else []))
  w[i]=ranks
 print('read',len(D['NM'])-len(missing),ns,na,nw,'missing',len(missing),'masked',sum('c'in x for x in m.values()),'tap',sum('tap'in x for x in m.values()),'open',sum('open'in x for x in m.values()),'auras',sum(len(x[4])>3 for x in w.values()))
 Path('missing-forms.txt').write_text(' '.join(missing))
 assert m['4021']['pierce']==[0] and m['4021']['open']==[0] and 'tap' not in m['4021']
 assert not any(x[2]>>4 for x in w['537'][:4]) and w['537'][4][2]>>4==3
 assert not set(missing).intersection(D['AU'])
 print({i:m.get(i) for i in ('5832','5987','5988','5919','5522')})
 assert m['5832']['tap']==[2] and not m['5832']['c'][0]&256
 out={'m':m,'w':w}
 (root/'combat-rules.v3.js').write_text('const CombatRules='+json.dumps(out,separators=(',',':'))+';\n')
if __name__=='__main__':build()
