"""One-pass official Wiki audit. Reads public catalogue and evolution entries only."""
import re,html,json,time,threading,datetime,io,sys,random
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import requests
root=Path('public/assets')
cache=Path('.forms-cache')
cache.mkdir(exist_ok=True)
db=json.loads((root/'db.v9.js').read_text().split('=',1)[1].strip().rstrip(';'))
parents={str(i):str(c['b']) for c in db['CH'] for i in c['i'] if str(i).isdigit()}
known=set(db['mp'])
sessions=threading.local()
lock=threading.Lock()
gate=0
def get(path):
    global gate
    key=cache/path.strip('/').replace('/','_')
    if key.exists():return key.read_bytes()
    if not hasattr(sessions,'s'):
        sessions.s=requests.Session()
        sessions.s.headers['User-Agent']='ElestGuide portrait catalogue sync/1.0'
    for attempt in range(4):
        with lock:
            time.sleep(max(0,gate-time.monotonic()))
            gate=time.monotonic()+.18
        try:
            r=sessions.s.get('https://elementalstory.com/'+path.lstrip('/'),timeout=(8,22))
            if r.status_code==404:return b''
            if r.status_code==429:
                with lock:gate=max(gate,time.monotonic()+max(10,int(r.headers.get('Retry-After','30'))))
            r.raise_for_status()
            if not r.content or len(r.content)>4000000:raise ValueError('response')
            key.write_bytes(r.content)
            return r.content
        except Exception:
            time.sleep(2**attempt+random.random())
    return b''
def page(path):return get(path).decode('utf-8','replace')
def catalogue(star):
    rows={}
    for n in range(1,51):
        p=f'category/monster-rare-{star}/'+(f'page/{n}/' if n>1 else '')
        body=page(p)
        items=re.findall(r'<a href="/monster_(\d+)/" class="link">(.*?)</a>',body,re.S)
        if not items:
            print('Missing category page',star,n,flush=True)
            break
        for k,block in items:
            name=re.search(r'<dt class="name">\s*(.*?)\s*</dt>',block,re.S)
            a=re.search(r'MonsterAttribute_(\d+)',block);sp=re.search(r'MonsterSpecies_(\d+)',block)
            icon=re.search(r'MonsterIcon_(\d+)\.png',block)
            if name and a and sp and icon and int(k)==int(icon[1]):
                rows[k]=[html.unescape(name[1]),star,int(a[1]),int(sp[1]),icon[1]]
        if 'next page-numbers' not in body:break
    return rows
def audit(k):
    body=page('monster_'+k+'/')
    if 'monsterDetail' not in body or not re.search(r'QuestMonster/monster_0*'+k+r'(?:_|\.)',body):return None
    section=body.partition('<section class="monsterDetail_evolution">')[2].partition('</article>')[0]
    if not section:return []
    icons={str(int(x)):x for x in re.findall(r'MonsterIcon_(\d+)\.png',section)}
    chain=re.findall(r'<p class="monster_list_name">\s*<a href="/monster_(\d+)/">([^<]+)</a>\s*</p>\s*<div class="star">(.*?)</div>',section,re.S)
    if not chain or not any(x[0]==k for x in chain):return None
    a=re.search(r'MonsterAttribute_(\d+)',body);sp=re.search(r'MonsterSpecies_(\d+)',body)
    if not a or not sp:return None
    return [[i,html.unescape(name).strip(),len(re.findall(r'icon_star\d*\.png',z)),int(a[1]),int(sp[1]),icons.get(i,i.zfill(4))] for i,name,z in chain]
def image(item):
    i,row=item
    try:
        im=Image.open(io.BytesIO(get('resource/wiki_res/images/MonsterIcons/MonsterIcon_'+row[4]+'.png')))
        if im.width!=im.height or not 48<=im.width<=512:return None
        return im.convert('RGBA').resize((56,56),Image.Resampling.LANCZOS)
    except Exception:return None
def run():
    with ThreadPoolExecutor(max_workers=5) as pool:
        catalog={}
        for entries in pool.map(catalogue,range(1,8)):catalog.update(entries)
        print('catalogue',len(catalog),flush=True)
        keys=sorted(set(parents)|set(catalog),key=int)
        chains={};miss=[]
        for j,(i,chain) in enumerate(zip(keys,pool.map(audit,keys))):
            if chain is None:miss.append(i)
            else:chains[i]=chain
            if j%200==0:print('checked',j,'missing',len(miss),flush=True)
            if j==49 and len(miss)>44:raise RuntimeError('Wiki unavailable')
        if miss:
            for i,c in zip(miss,pool.map(audit,miss)):
                if c is not None:chains[i]=c
        rows={};ambiguous=set()
        for k,chain in chains.items():
            for pos,(i,*data) in enumerate(chain):
                if i in known:continue
                target=next((x[0] for x in chain[pos:] if x[0] in parents),None)
                if i in rows and rows[i][5] and target and parents[rows[i][5]]!=parents[target]:ambiguous.add(i)
                if i not in rows or target:rows[i]=[*data,target]
        for i in ambiguous:rows[i][5]=None
        for i,row in catalog.items():
            if i not in known and i not in rows:rows[i]=[*row,i if i in parents else None]
        print('portrait requests',len(rows),flush=True)
        pics={}
        for i,pic in zip(rows,pool.map(image,rows.items())):
            if pic is not None:pics[i]=pic
        failed=[i for i in rows if i not in pics]
        for i,pic in zip(failed,pool.map(image,[(i,rows[i]) for i in failed])):
            if pic is not None:pics[i]=pic
    if len(chains)<len(parents)*.85 or not pics:raise RuntimeError('incomplete audit')
    result={'date':datetime.datetime.now(datetime.timezone.utc).isoformat(),'checked':sorted(chains,key=int),'missing':sorted(set(keys)-chains.keys(),key=int),'catalogue':len(catalog),'failed':sorted(rows.keys()-pics.keys(),key=int),'forms':{}}
    order=sorted(pics,key=int)
    for offset in range(0,len(order),784):
        ids=order[offset:offset+784]
        sheet=Image.new('RGBA',(56*28,56*((len(ids)+27)//28)))
        for j,i in enumerate(ids):
            sheet.paste(pics[i],(56*(j%28),56*(j//28)))
            result['forms'][i]=rows[i]+[offset+j]
        sheet.save(root/f'wiki-forms-{offset//784}.webp',quality=91,method=5)
    (root/'wiki-forms.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
    print('RESULT',len(chains),len(order),'missing',result['missing'][:80],'failed',result['failed'][:80],flush=True)
if __name__=='__main__':run()
