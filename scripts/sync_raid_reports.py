"""Collect public clear reports, independently verified against X. Keep the previous snapshot on failure."""
import concurrent.futures,html,io,json,re,subprocess,hashlib,time,os
from pathlib import Path
from urllib.parse import quote
from PIL import Image
root=Path('public/assets')
out=root/'clear'
out.mkdir(exist_ok=True)
feed=root/'raid-feed.json'
archive=json.loads(feed.read_text()) if feed.exists() else {}
known=archive.get('posts',{})
needs=re.compile('RECHALLENGE|Very[ _]?Hard|チャレンジ|蜃気楼の塔|災厄|次元|深淵|試練.*(Extra|Hard)|グランバトル.*EX|ダメージランキング|スコアアタック',re.I)
def get(url,size=5000000):
 return subprocess.check_output(['curl','-fsS','--max-time','18','--max-filesize',str(size),'-A','Mozilla/5.0',url],stderr=subprocess.DEVNULL)
def save(k,data):
 if len(data)>5000000:raise ValueError('image size')
 im=Image.open(io.BytesIO(data))
 if im.width*4!=im.height*3 or im.width<450 or im.width>2000:raise ValueError('unexpected result layout')
 im=im.convert('RGB')
 im.thumbnail((900,1200))
 im.save(out/(k+'.jpg'),quality=90)
 im.thumbnail((480,640))
 im.save(out/(k+'.webp'),quality=83)
def photo(url):
 if not re.fullmatch(r'https://(?:rts-pctr\.c\.yimg\.jp|pbs\.twimg\.com)/[a-zA-Z0-9_./%?=+&:-]+',url):raise ValueError('image host')
 return get(url)
def process(row):
 k,url,tag,src=row
 try:
  r=json.loads(get('https://publish.x.com/oembed?url='+quote(url,safe=''),250000))
  body=html.unescape(re.sub('<.*?>','',r['html']))
  if r['url']!=url or r['author_url'].lower().split('/')[-1]!=url.split('/')[3].lower() or not all(t in body for t in ['このパーティでクリアしました','#エレスト編成投稿','#'+tag]):return None
  save(k,photo(src))
  return (k,{'url':url,'tag':tag})
 except Exception:return None
def discover():
 rows={};total=0;cursor=''
 query=quote('#エレスト編成投稿')
 for i in range(3):
  try:
   base='https://search.yahoo.co.jp/realtime/'
   data=get(base+('search?p='+query if not i else f'api/v1/pagination?p={query}&rkf=3&b={total}&oldestTweetId={cursor}')).decode()
   timeline=json.loads(data) if i else json.loads(re.search(r'<script[^>]*id="__NEXT_DATA__"[^>]*>(.*?)</script>',data,re.S)[1])['props']['pageProps']['pageData']
   entries=timeline['timeline']['entry']
   if not entries:break
   for x in entries:
    try:
     url=x['url'].split('?')[0]
     if not re.fullmatch(r'https://x.com/[A-Za-z0-9_]{1,15}/status/[0-9]{18,20}',url):continue
     k=url.split('/')[-1]
     if k in known or k in seeds or k in rows:continue
     tag=next(z['text'] for z in x['hashtags'] if '_' in z['text'] and needs.search(z['text']) and len(z['text'])<=140)
     rows[k]=(k,url,tag,x['media'][0]['item']['mediaUrl'])
    except (StopIteration,IndexError,TypeError,KeyError):continue
   total+=len(entries)
   nxt=str(entries[-1]['id'])
   if not re.fullmatch('[0-9]{18,20}',nxt) or nxt==cursor:break
   cursor=nxt
  except Exception:break
 return total,list(rows.values())[:48]
seeds={'2136709248113672376': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-DlbtN_9pgWtiJAzC0IOaDm4YlZXbaKqjMcyWix3S7y4KGEw-Y6RrwgDfM8LKPQ8-yMkr335s9_tWEHk39_sF4Axo4Q8H-SuDSg2NGbQM0kZl6Uq4Ute82I3wqXJzfabeWG3JnWrsCZaScgm9NFs2_g==', 'b48d9924ce1c41c160c7797de0cb7db8df8308c16632fa895414d18cdb3ac753'], '2136708242382475771': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-qapwDg45b8oUYR4RriB1GS9QQzrFfzI1bWPZ3g77yLramdDTZ9NF8c2PkcmP5ye9lTz9PYnpKZnPIZihQ-q62fcLUzfYRdhWYk-3RQZsSTkL7oDscdtcRYPor4jGZJPiFoVKpTY8WSf_cLdL4wQDRQ==', 'b637a526353d083807ab655d914c20384108f4df3e63851344af8afd5670b911'], '2136678330338574780': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-dNk_mr5mYgYC9SRIg3JzylC5poCc5cGqgPs_8lKFW3mcCqnlqzYJglqotbH62dkoXVRT_u7QYZWGMMxfIVlOoYzB2Vp4YLju-sa9bo_YuzAdtcU2yQ9ZFdJjUhOMjBocXWTEVOBNpxyFog7ENAcwOw==', 'b061c5324dbff4ad6926dd44948e2182962ee43688b007c8e55bdfc87f261774'], '2136673919990149469': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-tuwAV5Rxq_8m91F1_YNs2Y7wSj3QsT-zBpekd_KsKyuvLJO9mX3mQpRKMD6Amse6LB17lYB3DQhJMjF3Utb3emp1lpI41aCum5bfOkXXZiQNkxrqMOEcYkrweNlpT4fXyTVdp9k15DqqgtYOotDbCQ==', '5e7410952ab6b7e8a275812f4b9b00c7a05347056adfb947d5048870bb3f9948'], '2136654088372978146': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-oOgPlCLMWNOGU_KU6Iiu4yc1X8DmOWTQzn_Koy0BUMo0LhCGSNHH8WQiALLxDG3eECnI180qBYAwPP8U0eFtV9XK5ZOx4tJCoUh2VjlVOgajRHPNdwYiKoHwIw6Z3bBFtHA35_hxTwJ9zTX6qBo48A==', 'a886b8c2e9c8d00e0ac32e916744a9ea7f989b4273b846aacc71fabf5de4ce51'], '2136652550980108408': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-kTwYO36mLl4s5aTwInrIuV-7qeQAjfAyfQ3UXFotuBKvVIce6Wd0Xx-wbdPcsDsSanfd7uSm6q0VDatkzyTgeqorEwqTyJGrSUGyD32tI_TjsxxAyxkDxh9wWhMSwriW2frHywRDxX1jHRWtiDmmWw==', '93983737330b4b5defeeabd59d380762e7a7daf2f05ad30528f9635e9a2e487f'], '2136532073372590568': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-1DwdHmrFDviahn_wFR1kwH4-P3HaoLzosgC9g1vvGnraGhkXfkE5v2bddyfkqp8lA1N5WnGD-WRGE-841fQUcycEYvZQOmwGZ54zW7L8a0HGLes1lnYZ_L-ExhEXdQSYevJixyX6jzyDCQluCCdVZA==', '0c7c90219f12b3debb6acfefca4d98543a81f609d5e4189dec35a13c289b93f8'], '2136521573674991880': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-nILO743f7UE2xRv8-O3zVaC_UZt4q4aN9i_JB3r6PwJVfRZOSpLO__gpiVbvSd98tSwJpslKPRrkL7NdYofueQuHbLOtf0I6SFbCBPXYvOQaKEFqO-J90n72hLMtjWf_YNoaOktObSec7tYQkG8Lqw==', '95723b9672848018eb7180fe6cd23b206e3dcd02f42785a1ac5a97915e4ed84c'], '2136502256312979595': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-pjFJu1f3EDdOB1r1f4RUlHOcbVZpOmswWPmg01ySQUdWiqBn4JUbLIBVxnOkq3jl3yS95Vo8_bk_zumlxVC1t_iFFqkFvez5tduPvyAgiS188zNDSGuzy20cCLvgXVpHx7pag6Ud2xBNbQCYToEkNg==', 'bfed7a158230c40e1b9fce5bbff70c82d278c3378ea72da1f3c4e04be5f43177'], '2136491072364953795': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-oRCNmSVf9qbH02DaxTaHGpf4M0Ongi81jeP8DvF6UC5k4GuHpnUlhLOnVzPAOQkA74DZ1Me8ejY0Xau_iZl8QDcdR2QcuEsvVbSsAQ-L-FHTecQMtVWiR7g-s9QVj-J37Jm2KIlPx0LYUOKmypZkJQ==', '9cc5d12f29a9032e349e4680fa5a5df80d6d77a94ee334762d565ab89b3a881d'], '2136470434107511073': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-s-RvvQT-lu61fWc1AG7-2IBxXwZxNGIjSTyeHi9E12NPks8JYvrZYCp2N-ByRP8ajwhn30iASJfo8rVWvyc63Tnnzd-5owzqgQtO83Gk0jH9iUwykSo8IT-Nt8419FV0NMZK_4ke6bGh9--5JnEAbw==', 'ef3a6c4753ed9adf0395af5019a58983b02ba95e8547fe538b1c2f02e0718cf0'], '2136646384275312916': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-2hfpkGFpJi1YqteHL0PvlqqDLsuSW3PMtS4c7vlGsAfdtyubp-RgV4Ryx7dAI6WoMbCVdU_-YUXfZFNDP0Q4G0exUey_t8RbWqruYPC51EG2gzreQX4MdWWul3ankcwBLGACN5WGTWvdWQvulQGG7A==', '5d8dd741c7bd009329e715c963981e58d82681d49d504b20494f6fdc46c2f484'], '2136495316086235451': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-O1V_T-wpVgKIvaBuf_4hlqbFdS6uPq2oOmDRizVCoJKqqH_uU9XfwsuoQHszgKeqAE6Ajuhpo7FO3_Ft2N5fFC50waT2EZGHhEmkjvhiNyJb4AKRtV1PWz5lQC8CUNbjZIBNAnBWOjyh-yimPI12uQ==', '55b4f22503597026f55ee3122b917a5f009d0cc74040f9009760d5f3c48e33a5'], '2136732445697523952': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-AAuOvujuS9VVB1FzwUqwUt6EmDEW94qFXGgmcTnfwQv4dPQcfpXOpehzd5122AzsX0dh7iJr9Le80bzfbbwbM4LM2CjgztoNnrSdfj345Px5EECZHtJte_3UdCsYe9GmKgbj14ZtwdZSW2v6i8IYkQ==', 'd08b165c883d8477dcaba3d5f9d6a9e21186e0ad34b7373f1e7eed3a40c3ad71'], '2136631002839777696': ['https://rts-pctr.c.yimg.jp/BgIFgYJGVIVv8u0nVJvw8B2FauAYMF4jOP5zFJAV4i6hjVpND1OjWZ7RVcmujne-_vldAseEW0NEaZYFJhgVE6UFjxRDfudsZHAK-vHIE8IKnXMbSb8nyNT4za9sPhYs4MVX8JZ1X7Lw0OKIz8qIzsv0-jffRVeN-Z3wG4wfBBNEQJZPnDg7JG5uGa8mz933KS02gUgG9tqumtcBSWLftw==', 'ee23b09185475f4dad127ffb4c5ed3bb2b72a89a4814cb766290b69b6a2fc70c']}
def bootstrap(k):
 if all((out/(k+ext)).exists() for ext in ['.jpg','.webp']):return True
 try:
  src,digest=seeds[k]
  raw=photo(src)
  if hashlib.sha256(raw).hexdigest()!=digest:return False
  save(k,raw)
  return True
 except Exception:return False
with concurrent.futures.ThreadPoolExecutor(4) as pool:
 seeded=sum(pool.map(bootstrap,seeds))
 scanned,todo=discover()
 fresh=dict(r for r in pool.map(process,todo) if r)
known.update(fresh)
news=json.loads((root/'official-news.json').read_text())['items']
ann=[]
for p in news:
 if p.get('source')!='official-x' or p.get('verifiedBy')!='x-oembed' or not re.fullmatch('https://x.com/elementalstory/status/[0-9]+',p['url']):continue
 text=p['title']
 if re.search('高難易度向け|キャラクター|ボーナスモンスター効果追加',text):continue
 if not re.search('高難易度|Very Hard|深淵|災厄|蜃気楼の塔|超高難度|★7.*グランバトル|ダメージランキング',text,re.I):continue
 for title in re.findall('「([^」]{2,80})」',text)[:1]:
  if re.search('召喚|チケット|パック|記念祭',title):continue
  ann.append(dict(title=title,url=p['url'],date=p['date'][:10]))
keep=sorted(known,key=int,reverse=True)[:240]
for k in set(known)-set(keep):
 if re.fullmatch('[0-9]{18,20}',k):
  for ext in ['.jpg','.webp']:(out/(k+ext)).unlink(missing_ok=True)
data={'posts':{k:known[k] for k in keep},'announcements':ann[:30] or archive.get('announcements',[])}
feed.write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')
print(dict(seed=seeded,scanned=scanned,candidates=len(todo),added=len(fresh),retained=len(keep),announcements=len(ann)))
if not scanned or seeded<len(seeds) or (todo and not fresh):print('::warning::Partial retrieval. Previous images retained.')
if not scanned or (todo and not fresh and not keep):raise SystemExit(2)
