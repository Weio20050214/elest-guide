"""Incrementally import missing portraits from official evolution tables."""
from pathlib import Path
from PIL import Image
from urllib.request import Request,urlopen
import base64,io,re,json,time,sys,html,datetime
local='--local' in sys.argv
root=Path('assets' if local else 'public/assets')
target=root/'evolution-icons.json'
db=json.loads((root/'db.v9.js').read_text().split('=',1)[1].strip().rstrip(';'))
state=json.loads(target.read_text()) if target.exists() else {'checked':{},'forms':{}}
parents={str(i):str(c['b']) for c in db['CH'] for i in c['i'] if str(i).isdigit()}
known=set(db['mp'])|set(parents)
def get(url):
    time.sleep(.45)
    with urlopen(Request('https://elementalstory.com/'+url,headers={'User-Agent':'ElestGuide wiki sync'}),timeout=10) as r:
        return r.read(2000000)
def collect(key):
    page=(Path('wiki',key).read_bytes() if local else get(f'monster_{key}/')).decode()
    if 'monsterDetail' not in page or 'QuestMonster' not in page:raise ValueError('unexpected page')
    section=page.partition('<section class="monsterDetail_evolution">')[2].split('</article>')[0]
    chain=re.findall(r'<p class="monster_list_name">\s*<a href="/monster_(\d+)/">([^<]+)</a>\s*</p>\s*<div class="star">(.*?)</div>',section,re.S)
    if section and key not in [v[0] for v in chain]:raise ValueError('incomplete chain')
    for i,name,stars in chain:
        if i==key:break
        if i in known or i in state['forms'] or f'MonsterIcon_{i}.png' not in section:continue
        data=Path('icons',i+'.png').read_bytes() if local else get(f'resource/wiki_res/images/MonsterIcons/MonsterIcon_{i}.png')
        im=Image.open(io.BytesIO(data))
        if im.width!=im.height or not 48<=im.width<=512:raise ValueError('invalid icon')
        buf=io.BytesIO()
        im.convert('RGBA').resize((56,56),Image.Resampling.LANCZOS).save(buf,format='WEBP',quality=88)
        state['forms'][i]={'parent':key,'name':html.unescape(name).strip(),'stars':len(re.findall(r'icon_star\d*\.png',stars)),'icon':base64.b64encode(buf.getvalue()).decode()}
    state['checked'][key]=datetime.date.today().isoformat()
attempts=state.setdefault("attempts",{})
keys=[f.name for f in sorted(Path('wiki').iterdir()) if f.name in parents] if local else sorted(parents,key=lambda i:(max(state['checked'].get(i,''),attempts.get(i,'')),-int(i)))[:60]
errors=0
for key in keys:
    try:
        collect(key)
        attempts.pop(key,None)
    except Exception as e:
        attempts[key]=datetime.date.today().isoformat()
        print('Skipped',key,type(e).__name__)
        errors+=1
        if errors>=8:break
if state['checked']:
    target.write_text(json.dumps(state,ensure_ascii=False,separators=(',',':')))
print(len(state['checked']),'checked;',len(state['forms']),'extra portraits')
summary={'checkedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'forms':len(state['forms']),'checked':len(state['checked']),'total':len(parents),'failures':errors,'attempted':len(keys) if errors<8 else keys.index(key)+1,'missingSprites':sum(str(i) not in db['mp'] for i in parents),'missingSkills':sum(not any(str(i) in db['AU'] for i in c['i']) for c in db['CH']),'characters':len(db['CH'])}
(root/'guide-health.json').write_text(json.dumps(summary,ensure_ascii=False))
