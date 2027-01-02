/* Interpret official Ability descriptions, not guessed multipliers. Each source row remains traceable. */
(()=>{'use strict';
const uniq=a=>[...new Set(a)], normalized=s=>String(s||'').normalize('NFKC');
const element=['','火','水','木','光','闇'],race=['','ビースト','スピリット','ドラゴン','デビル','ゴッド','ヒューマン','マシン','','巨人'];
const effects={
 damage:/敵(?:全体|単体|ランダム|[にを]).{0,18}(?:攻撃する|ダメージを与え|攻撃を行)|(?:通常攻撃で)?不意打ち|攻撃を行う|追撃する|追加攻撃する/,
 boost:/(?:攻撃力|スキル(?:の)?威力|スキル攻撃力|与える(?:スキル)?ダメージ|スキルのダメージ|攻撃の威力|会心ダメージ).{0,24}(?:アップ|上昇|増加|倍|強化)|次の攻撃を.{0,15}強化|ダメージが[0-9.]+倍|攻撃やスキルの効果が強化|ブースト/,
 amp:/敵.{0,35}(?:受けるダメージ|被ダメージ).{0,20}(?:アップ|増加|倍)|敵.{0,15}増幅/,
 cap:/(?:ダメージ|攻撃).{0,8}上限.{0,25}(?:アップ|上昇|増加|引き上げ|倍|超え)|上限解放/,
 multi:/連続攻撃|連撃|[0-9]+回攻撃|再攻撃|追加攻撃|再度攻撃|追撃/,
 combo:/コンボ(?:数)?.{0,18}(?:増加|加算|プラス|アップ|[+＋][0-9])|再コンボ|再連鎖/,
 mpGain:/(?:マルチピース|MP)(?!最大数|上限).{0,18}(?:貯まりやす|増加|回復|獲得|増やす|供給)/,
 mpCap:/(?:マルチピース|MP).{0,10}(?:上限|最大数).{0,25}(?:増加|アップ|引き上げ)/,
 mpUse:/(?:マルチピース|MP).{0,22}(?:消費|威力|ダメージ|多い|数に応じ)/,
 board:/ピース.{0,25}(?:変換|変化|生成|供給|増やす|再配置|消し去|出現率|出現しやす|出現しにく)|再コンボ|再連鎖/,
 heal:/HP.{0,20}(?:回復|吸収)|回復(?:する|させ)|味方.{0,15}回復|回復スキルの効果がアップ/,
 guard:/(?:受けるダメージ|被ダメージ|ダメージを).{0,20}(?:軽減|無効|減少|減らす|減る|半減|カット)|バリア|敵.{0,20}与えるダメージ.{0,12}低下/,
 guts:/根性|HPが0になる.{0,30}1残る|気絶.{0,20}(?:耐|防|復活)|復活|HP1で/,
 dispel:/敵.{0,30}(?:補助効果|強化効果|バフ).{0,15}(?:解除|消去|取り除)/,
 core:/(?:コア|岩|ヒビ|クラックロック).{0,20}(?:破壊|ダメージ|ブレイカー|耐久度を.{0,15}減ら)|コアブレイカー/,
 abnormal:/(?:毒|麻痺|混乱|凍結|異常|旋風|燃焼|蓄積毒|火傷).{0,28}(?:耐性|無効|解除|防|正常|半減|0にする)/,
 bind:/(?:バインド|束縛|呪縛).{0,25}(?:耐性|無効|解除|防)/,
 silence:/(?:封印|沈黙|サイレント).{0,25}(?:耐性|無効|解除|防)/,
 crit:/会心率.{0,20}(?:アップ|増加|上昇|%|加算)|必ず会心/,
 pen:/貫通|防御力を無視|ガードを無視/,
 keep:/(?:補助効果|強化効果).{0,20}(?:解除されない|維持|解除を防)/,
 rewardChance:/(?:幸運|略奪).{0,35}報酬.{0,25}確率.{0,15}(?:アップ|増加)/,
 reward:/報酬.{0,30}(?:増える|増加|追加)|追加報酬|ドロップ率/,
 allSkills:/スキル形状を揃えたスキルをすべて発動/,
 open:/(?:敵出現時|バトル開始時|戦闘開始時|クエスト開始時|先制).{0,45}(?:攻撃|スキル|ダメージ)/,
 tap:/タップ.{0,35}(?:攻撃|スキル|ダメージ)/,
 weather:/天候.{0,25}(?:変更|変化|変える|になる|強化)/,
 stats:/(?:HP|攻撃力|ステータス).{0,15}(?:アップ|増加|上昇|[+＋][0-9])/,
 normalArea:/通常攻撃が全体攻撃/,
 crossAttack:/自属性でないピースを消した時も攻撃|ピースでも攻撃|ピースを消さなくても毎ターン必ず攻撃/,
 coreMove:/コア.{0,24}(?:移動|動かせ)/,
 cover:/味方.{0,20}攻撃を代わりに受ける|かばう/,
 evade:/狙われにく|回避する|攻撃を避ける/,
 resource:/毎ターン.{0,12}(?:貯まる|獲得)|(?:魔力|心の力|カウント|ゲージ).{0,15}(?:貯まる|増加|回復|消費)/,
 antiBoard:/オーラ系アビリティ.{0,30}入れ替|操作時間.{0,15}短縮/,
 counter:/反撃|受けたダメージを敵にも与える/,
 skillTrigger:/スキル(?:[123]|を).{0,12}発動|[123]番目のスキル.{0,12}(?:発動|反撃)|コンボ以上.{0,20}スキル/,
 time:/操作時間.{0,16}(?:延長|増加)/,
 xp:/経験値.{0,20}(?:増加|アップ)|マナ.{0,20}(?:増加|アップ)/,
 enemyDelay:/敵.{0,25}ターンを.{0,6}延長/,
 resist:/耐性|状態異常.{0,20}(?:無効|解除)/,
 none:/^効果なし$|^効果はなく/,
 equip:/武器.{0,30}(?:装備|発動)/,
 linkSupport:/リンクアビリティ.{0,20}(?:強化|段階|発動)/
};
function classify(row){
 const [id,name,zh,jp,unlock,status]=row, kind=String(name).split(':')[0], raw=normalized(jp);
 const clauses=raw.split(/[、。]|\s+\/\s+/).filter(Boolean);let inherited='';
 const parts=clauses.map(s=>{
  // A comma may separate trigger and effect (敵出現時、スキル1...). Do not carry it into unrelated clauses.
  const prefix=inherited; inherited='';
  if(/(?:時|後|際)$/.test(s)){inherited=s+'、';return null}
  const z=prefix+s;
  const t=Object.keys(effects).filter(k=>effects[k].test(z));
  if(t.includes('rewardChance')&&t.includes('reward'))t.splice(t.indexOf('reward'),1);
  if(t.includes('mpCap')&&t.includes('mpGain')&&!/貯まりやす|追加で/.test(z))t.splice(t.indexOf('mpGain'),1);
  if(/敵(?:全体|単体)?の与えるダメージ/.test(z)){const i=t.indexOf('boost');if(i>=0)t.splice(i,1)}
  if(/自身.{0,18}受けるダメージ.{0,15}(?:増加|アップ)/.test(z))t.push('risk');
  const scope=/味方(?:全員|全体|の|に|を)|属性の味方|種族の味方|パーティ/.test(z)?'team':/敵.{0,25}(?:受けるダメージ|被ダメージ)/.test(z)?'enemy':'self';
  const enemySex=/男性の敵/.test(z)?1:/女性の敵/.test(z)?2:0;
  const enemyAttr=element.findIndex(e=>e&&new RegExp(e+'属性の敵').test(z)),enemyRace=race.findIndex(e=>e&&new RegExp(e+'の敵').test(z));
  const attr=element.findIndex(e=>e&&new RegExp(e+'属性(?:・[^、 ]+)?の味方|味方の'+e+'属性|'+e+'マルチピース').test(z));
  const species=race.findIndex(e=>e&&new RegExp(e+'の味方|味方の'+e+'|味方の[^、:]+・'+e+'に').test(z));
  const timing=/敵出現時|バトル開始時|戦闘開始時|クエスト開始時|先制/.test(z)?'open':/ターン終了時/.test(z)?'end':/タップ/.test(z)?'tap':/ピース(?:操作|コンボ)終了/.test(z)?'puzzle':'always';
  const slot=+(z.match(/スキル\s*([123])(?:を|が|も|の)?(?:発動|同時)/)?.[1]||0);
  if(/男性の味方|女性の味方|男性キャラ|女性キャラ/.test(z))t.push('genderRestriction');
  if(/高確率でクエスト終了時|超高確率でクエスト終了時/.test(z)&&t.includes('reward'))t.push('rewardHigh');
  if(timing==='open'&&t.includes('damage'))t.push('open');
  if(slot&&timing==='open')t.push('open');if(slot&&timing==='tap')t.push('tap');
  if(!/重複(?:なし|しない|不可|せず)/.test(z)&&/重複(?:あり|する|可能)|累積(?:する|可能)|重ねがけ可能/.test(z))t.push('stack');
  const conditional=t.includes('skillTrigger')&&timing==='always'||enemySex>0||enemyAttr>0||enemyRace>0||/(?:以上|以下|場合|時のみ|毎に|ごとに|応じ|消費|確率|ターン目|した時|した際|時に|時、)/.test(s)&&!t.includes('reward')&&!t.includes('rewardChance');
  return {t:uniq(t),scope,attr,species,enemySex,enemyAttr,enemyRace,timing,slot,conditional,arena:/アリーナ(?:時|でのみ|のみ|での)/.test(z)&&!/クエスト|グランバトル|アリーナ以外/.test(z),mp:/グランバトル|マルチピース|\bMP\b/.test(z),text:z};
 }).filter(Boolean);
 return {row,kind,parts,unknown:!raw||!parts.some(p=>p.t.length||p.slot),unlock:unlock!=='最初から'&&unlock!=='進化1から'};
}
function evaluate(records,O,host,assist=false,linkLevel=0){
 const out=[];
 for(const r of records){
  if(assist!==(r.kind==='アシスト')){if(!assist)out.push({...r,state:r.kind==='アシスト'?'輔助專用':'待確認',active:[]});continue}
  if(r.kind==='リンク'&&(!linkLevel||O.m===2&&O.sfMode!==1)){out.push({...r,state:'Link 階段待確認',active:[]});continue}
  if(r.unknown){out.push({...r,state:r.row[3]?'尚未分類':'官方未列效果',active:[]});continue}
  let parts=r.parts;
  if(r.kind==='リンク'){
   const stage=normalized(r.row[3]).split(/\s*\/\s*/).find(s=>s.startsWith('リンク'+linkLevel+':'));
   if(!stage){out.push({...r,state:'Link '+linkLevel+' 效果未確認',active:[]});continue}
   parts=classify([r.row[0],r.row[1],r.row[2],stage,r.row[4]]).parts;
  }
  // Official support branch syntax: use only matching host branch, even if the other branch is stronger.
  if(assist&&/\s+\/\s+/.test(r.row[3])){
   const branches=normalized(r.row[3]).split(/\s+\/\s+/), match=branches.find(s=>s.startsWith(element[host.a]+'属性:')||s.startsWith(race[host.p]+':'))||branches.find(s=>/^[^:]+以外:/.test(s));
   if(match)parts=classify([r.row[0],r.row[1],r.row[2],match,r.row[4]]).parts;
   else {out.push({...r,state:'宿主條件待確認',active:[]});continue}
  }
  const active=parts.filter(p=>!p.arena&&(!p.enemySex||+O.enemySex===p.enemySex)&&(p.enemyAttr<1||+O.boss===p.enemyAttr)&&(p.enemyRace<1||+O.bsp===p.enemyRace)&&(!/グランバトル(?:時|でのみ|のみ|開始時)/.test(p.text)||O.mp===1)&&!(O.m===2&&O.sfMode!==1&&(p.timing==='end'||p.timing==='puzzle'||(p.timing==='tap'&&O.sfMode!==0))));
  const filtered=active.map(p=>({...p,t:p.t.filter(k=>(O.mp===1||!['mpGain','mpCap','mpUse'].includes(k))&&(O.sfStage!==1||!['reward','rewardChance','rewardHigh'].includes(k)))}));
  out.push({...r,state:!filtered.some(p=>p.t.length||p.slot)?r.parts.some(p=>p.enemySex>0||p.enemyAttr>0||p.enemyRace>0)?'敵方條件未確認／不符合':'本模式不適用':r.kind==='リンク'?'Link '+linkLevel+'（盤面推理）':r.unlock||filtered.some(p=>p.conditional)?'條件式／養成待確認':'描述已確認',active:filtered});
 }
 return out;
}
const tagged=rows=>uniq(rows.flatMap(r=>r.active.flatMap(p=>p.t)));
globalThis.ElestAbilityEngine={classify,evaluate,tagged};
})();
