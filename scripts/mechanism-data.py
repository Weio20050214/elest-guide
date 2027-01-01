"""Build compact factual skill/ability tags, from already downloaded official pages.
Usage: python scripts/mechanism-data.py RAW_DIR TEAM_ZIP
No raw internal rows are published; community estimates remain attributed separately.
"""
import csv, io, json, re, sys, zipfile
from pathlib import Path
from html import unescape
root=Path(__file__).resolve().parents[1]
raw=Path(sys.argv[1]); z=zipfile.ZipFile(sys.argv[2])
rules={
'damage':r'(?:敵|全体|単体|ランダム).{0,24}(?:攻撃|ダメージ)|連続攻撃|攻撃を行う',
'boost':r'(?:攻撃力|攻撃の威力|与えるダメージ|スキル威力|スキル攻撃力).{0,30}(?:アップ|上昇|倍|増加)|ブースト',
'amp':r'(?:受けるダメージ|被ダメージ).{0,20}(?:増加|アップ|倍)|増幅',
'cap':r'(?:ダメージ|攻撃).{0,8}上限.{0,20}(?:アップ|増加|引き上げ|超え|倍)|上限解放',
'multi':r'連続攻撃|連撃|[0-9０-９]+回攻撃|再攻撃|追加攻撃|再度攻撃',
'combo':r'コンボ数.{0,20}(?:増加|プラス|加算|アップ)|コンボ\+|再コンボ|再連鎖',
'mpGain':r'マルチピース.{0,30}(?:増や|増加|追加|獲得|供給)|MP.{0,15}(?:増加|回復|獲得)',
'mpUse':r'マルチピース.{0,25}(?:消費|威力|ダメージ|多い|数に応じ)|MP.{0,20}(?:消費|威力)',
'board':r'ピース.{0,28}(?:変換|生成|供給|増やす|再配置|消し去|出現率)|変換|再コンボ|再連鎖',
'heal':r'HP.{0,20}(?:回復|吸収)|回復する|回復させ',
'guard':r'(?:受けるダメージ|被ダメージ|ダメージを).{0,20}(?:軽減|無効|減少|カット)|バリア',
'guts':r'根性|気絶.{0,20}(?:耐|防|復活)|復活|HP1で',
'dispel':r'(?:補助効果|強化効果|バフ).{0,20}(?:解除|消去|取り除)|補助効果解除',
'core':r'(?:コア|岩|ヒビ).{0,20}(?:破壊|ダメージ|ブレイカー)|コアブレイカー',
'abnormal':r'(?:毒|麻痺|混乱|凍結|異常|旋風|燃焼).{0,20}(?:耐性|無効|解除|防|正常)',
'bind':r'(?:バインド|束縛|呪縛).{0,20}(?:耐性|無効|解除|防)',
'silence':r'(?:封印|沈黙|サイレント).{0,20}(?:耐性|無効|解除|防)',
'crit':r'会心率.{0,20}(?:アップ|増加|上昇|%|％)|必ず会心',
'pen':r'貫通|防御力を無視|ガードを無視',
'keep':r'(?:補助効果|強化効果).{0,20}(?:解除されない|維持|解除を防)',
'reward':r'追加報酬|報酬.{0,20}(?:増加|追加|獲得|確率)|ドロップ率|ダンジョン攻略者|略奪|幸運',
'open':r'(?:敵出現時|バトル開始時|戦闘開始時|クエスト開始時|先制).{0,40}(?:攻撃|スキル|ダメージ)',
'tap':r'タップ.{0,35}(?:攻撃|スキル|ダメージ)',
'end':r'ターン終了時',
'weather':r'天候.{0,25}(?:変更|変化|変える|強化)',
'stack':r'重複する|重複可能|重ねがけ可能|累積する|累積可能',
'conditional':r'場合|時のみ|時には|以上|以下|毎に|ごとに|応じ|消費|条件|ターン目|確率',
'self':r'自身の|自身が|自分の',
'team':r'味方全員|味方全体|味方の|味方に|全員の|味方を|パーティ',
'area':r'敵全体',
'next':r'次の攻撃|次に行う攻撃|次のターン',
'limitmp':r'グランバトル(?:時|のみ)|グランバトルでのみ',
'limitArena':r'アリーナ(?:時|のみ)|アリーナでのみ',
}
def tags(s):
    t=[k for k,v in rules.items() if re.search(v,s)]
    # Explicit denial is not positive stacking evidence; ordinary damage text is not support.
    if re.search(r'重複しない|重複不可|重複することはない|重複せず',s) and 'stack' in t:t.remove('stack')
    return t
forms={}
rows={}
for p in sorted((root/'public/assets/skills-zh').glob('*.json')):
    for mid, skills in json.loads(p.read_text()).items():
        rows[mid]=skills
        forms[mid]=[[[slot,sid,tags(j)] for slot,sid,_,_,j in skills],[]]
for mid,v in forms.items():
    p=raw/mid
    if not p.is_file():continue
    html=p.read_text(errors='replace')
    start=html.find('<section class="monsterDetail_ability">')
    if start<0:continue
    end=html.find('</section>',start)
    for block in re.split(r'<div class="ability-detail">',html[start:end])[1:]:
        match=re.search(r'<a href="/ability_(\d+)/" class="name">(.*?)</a>\s*<p class="m0">(.*?)</p>',block,re.S)
        if not match:continue
        clean=lambda s:unescape(re.sub(r'<[^>]+>','',s)).strip()
        aid,name,desc=match.groups(); name=clean(name); desc=clean(desc); t=tags(name+' '+desc)
        if not t:continue
        role='assist' if 'アシスト' in name else 'link' if 'リンク' in name else 'passive'
        trigger=re.search(r'スキル\s*([123１-３])',desc)
        slot=int(trigger.group(1)) if trigger else 0
        unlock=re.search(r'<div class="open-condition[^"]*">(.*?)</div>',block,re.S)
        condition=clean(unlock.group(1)) if unlock else ''
        v[1].append([int(aid),role,t,slot,condition])
# Use v2 rows only when same official form, slot and skill ID. Store community estimates with their original URL.
est={}
with z.open('monster_skills_v2.csv') as f:
    for x in csv.DictReader(io.TextIOWrapper(f,encoding='utf-8-sig')):
        mid=x['monster_id_']; sid=x['monster_action_skill_id_']; slot=x['slot']
        if x['release_flg_']!='1' or mid not in forms or not sid.isdigit() or not slot.isdigit(): continue
        if not any(s[0]==int(slot) and str(s[1])==sid for s in forms[mid][0]):continue
        if x['estimate_found']!='1' or not x['est_source'].startswith('https://'):continue
        nums=[]
        for k in ['est_factor_x','est_hits','est_extra_piece_add_x','est_boost_x','est_amplify_x','est_next_attack_x']:
            try:nums.append(float(x[k]))
            except (ValueError,TypeError):nums.append(None)
        if any(n is not None for n in nums):
            est[sid]=[nums,x['est_source']]
# Compact single-character tags keep loading small; runtime decodes to the same semantic labels.
alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
tag_keys=list(rules)
code={k:alphabet[i] for i,k in enumerate(tag_keys)}
for v in forms.values():
    for row in (*v[0],*v[1]):row[2]=''.join(code[t] for t in row[2])
out={'version':'12.10.5','tagKeys':tag_keys,'forms':forms,'estimate':est,'sources':['https://altema.jp/elesto/partyhensei','https://elementalstory.com/']}
p=root/'public/assets/mechanism-data.v1.js';p.write_text('/* Official description tags; community estimates separately attributed. */\nglobalThis.ElestMechanismData='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(forms),sum(len(v[0]) for v in forms.values()),sum(len(v[1]) for v in forms.values()),len(est),p.stat().st_size)
