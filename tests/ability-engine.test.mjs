import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../public/assets/ability-engine.v1.js';
const {classify,evaluate,tagged}=ElestAbilityEngine;
const unit={a:2,p:5},base={m:0,mp:2,sfMode:1,sfStage:0,boss:0,bsp:0};
const row=(jp,name='進化:Test',unlock='最初から')=>classify(['1',name,'中文',jp,unlock,'既有譯文']);
const check=(jp,O=base,name,unlock,host=unit,assist=false)=>tagged(evaluate([row(jp,name,unlock)],O,host,assist));
assert(check('自身の攻撃力が300%アップ').includes('boost'));
assert(check('敵全体の受けるダメージが50%増加する').includes('amp'));
assert(!check('自身の受けるダメージが50%増加する').includes('amp'));
assert(check('自身の受けるダメージが50%増加する').includes('risk'));
assert(check('グランバトル開始時、水マルチピース上限数が20増加された状態でスタート',{...base,mp:1}).includes('mpCap'));
assert(!check('グランバトル開始時、水マルチピース上限数が20増加された状態でスタート',{...base,mp:1}).includes('mpGain'));
assert(!check('水マルチピースが貯まりやすくなる').includes('mpGain'));
assert(check('水マルチピースが貯まりやすくなる',{...base,mp:1}).includes('mpGain'));
assert(check('木属性の敵に与えるダメージが80%アップ',{...base,boss:3}).includes('boost'));
assert(!check('木属性の敵に与えるダメージが80%アップ',{...base,boss:1}).includes('boost'));
assert(check('確率でクエスト終了時に獲得できる報酬が増える',{...base,m:2}).includes('reward'));
assert(check('幸運や略奪などで報酬を獲得する確率をアップさせる',{...base,m:2}).includes('rewardChance'));
assert(!check('幸運や略奪などで報酬を獲得する確率をアップさせる',{...base,m:2}).includes('reward'));
assert(!check('確率でクエスト終了時に獲得できる報酬が増える',{...base,m:2,sfStage:1}).includes('reward'));
assert(check('敵出現時、スキル1を発動する',{...base,m:2,sfMode:2}).includes('open'));
assert(!check('ターン終了時、スキル1を発動する',{...base,m:2,sfMode:2}).includes('skillTrigger'));
assert(check('スキル形状を揃えたスキルをすべて発動できる').includes('allSkills'));
assert(check('自身のダメージ上限を5億引き上げる(重複あり)').includes('stack'));
assert(!check('自身のダメージ上限を5億引き上げる(重複なし)').includes('stack'));
assert(check('水属性:自身の会心率が50%アップ / 水属性以外:自身のHPを回復する',base,'アシスト:test','最初から',unit,true).includes('crit'));
assert(!check('水属性:自身の会心率が50%アップ / 水属性以外:自身のHPを回復する',base,'アシスト:test','最初から',{a:1,p:5},true).includes('crit'));
assert.equal(evaluate([row('自身のHPを回復する','EX:Test','EXバトルクリアで解放')],base,unit)[0].state,'條件式／養成待確認');
assert.equal(evaluate([row('自身のHPを回復する','リンク:test')],base,unit)[0].state,'Link 階段待確認');
const linkRow=row('リンク1:自身のHPを回復する / リンク2:自身の会心率が50%アップ / リンク3:自身の攻撃力が300%アップ','リンク:test');
assert.deepEqual(tagged(evaluate([linkRow],base,unit,false,2)),['crit']);
assert.deepEqual(tagged(evaluate([linkRow],{...base,m:2,sfMode:2},unit,false,2)),[]);
let forms=0,instances=0,unclassified=0,missing=0;
const root=new URL('../public/assets/abilities-zh/',import.meta.url);
for(const name of fs.readdirSync(root).filter(n=>n.endsWith('.json'))){
 const data=JSON.parse(fs.readFileSync(new URL(name,root)));
 for(const [id,[indices,soul]] of Object.entries(data.forms)){
  forms++;const rows=indices.map(i=>classify(data.rows[i]));assert.equal(rows.length,indices.length);
  instances+=rows.length;unclassified+=rows.filter(r=>r.unknown).length;missing+=rows.filter(r=>!r.row[3]).length;
  for(const O of [base,{...base,mp:1},{...base,m:2,sfMode:2},{...base,m:2,sfStage:1}]){
   const assessed=evaluate(rows,O,unit);assert.equal(assessed.length,rows.length,id);assert(assessed.every(r=>r.state&&Array.isArray(r.active)));
  }
 }
}
assert(forms>=3936&&instances>=14264);
console.log({forms,instances,classified:instances-unclassified,unclassified,missing});
