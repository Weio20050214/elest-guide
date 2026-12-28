import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compareOfficialCombat } from '../scripts/official_combat.mjs';
import { appendWikiCharacter, parseMonsterPage } from '../scripts/sync_official_wiki.mjs';

const path = new URL('../public/assets/db.v9.js', import.meta.url);
const body = readFileSync(path, 'utf8').match(/^\s*const DB\s*=\s*([\s\S]+?);?\s*$/)[1];
const liveDb = JSON.parse(body);
const rates = JSON.parse(readFileSync(new URL('../scripts/verified-skill-rates.json', import.meta.url), 'utf8'));
const newId = '900001';
const ability = (name, text) => `<div class="ability-annotation"><a href="/ability_1/" class="name">${name}</a><p class="m0">${text}</p></div>`;
const skill = ({ id = '1', text = '敵単体に火属性攻撃', piece = '01', slot = 1 } = {}) => {
  const grid = ['00', piece, piece, piece, piece, '00'].map(value => `<td><img src="/skill_puzzle_param_${value}.png"></td>`).join('');
  return `<a href="/actionskill_${id}/" class="skill-detail"><img src="/wiki/skill_${slot}.png"><table><tr>${grid}</tr></table><dl class="m0"><dt>ファイアショット</dt><dd>${text}</dd></dl></a>`;
};
const fixture = (skills, extra = '') => `<article class="monsterDetail"><header class="monsterDetail_header">
<img src="/_monster_attribute/MonsterAttribute_1_0.png"><img src="/_monster_species/MonsterSpecies_6.png"><span class="name">新規テスト</span>
<span>MAX HP</span><span>950</span><span>MAX ATK</span><span>400</span></header>
<section class="monsterDetail_skill">${skills}</section><section class="monsterDetail_ability">
${ability('ソウル：HP&攻撃力+50', 'HPと攻撃力が50アップ')}${extra}</section>
<!-- 進化 --><table><tr><td><a href="/ability_2/" class="name">HP&攻撃力+250</a></td><td>SOUL99で解放</td></tr></table></article>`;
const makeDb = () => ({ AU: structuredClone(liveDb.AU), AA: {}, NM: {}, CH: [] });
const known = { monsters: new Set() };

test('the Wiki writer can serialize the database without changing the file format', () => {
  assert.equal(body === JSON.stringify(liveDb), true);
});

test('across the rate catalogue each source still has the reviewed matching template', () => {
  for (const [id, rule] of Object.entries(rates)) {
    const match = compareOfficialCombat({ element: rule.element, abilities: [], abilityLayoutOk: false,
      skills: [{ id, slot: 1, name: rule.name, text: rule.effect, shape: rule.shape }] }, liveDb);
    assert.equal(match.slots[0].status, 'matched', `official skill ${id}`);
  }
});

test('the official parser and normal append path model a fully matched new character', () => {
  const form = parseMonsterPage(newId, fixture(skill()));
  assert.deepEqual(form.skills.map(s => [s.id, s.slot, s.shape]), [['1', 1, '00102030']]);
  const db = makeDb();
  const existing = structuredClone(db.AU['310']);
  const result = appendWikiCharacter(form, db, known, '2026-12-28T12:00:00+08:00');
  assert.equal(result.combat, 'matched');
  assert.equal(db.AU[newId].q, 400);
  assert.equal(db.AU[newId].p, 6);
  assert.deepEqual(db.AU[newId].t, [[2.75, 1, 0, 0, 0, 9.99, 0], 0, 0]);
  assert.deepEqual(db.AU[newId].b, [['s', 9, 250, 0, 0]]);
  assert.equal(db.CH[0].wikiSync.combatComparison.skills[0].source, rates['1'].source);
  assert.equal(appendWikiCharacter(form, db, known, ''), null);
  assert.equal(db.CH.length, 1);
  assert.deepEqual(db.AU['310'], existing);
});

test('different IDs, altered effects, multicolour shapes and partial matches stay in review', () => {
  const variants = [
    [skill({ id: '999999' }), 'unlisted'],
    [skill({ text: '敵単体に火属性攻撃、消した火ピースが多いほど威力アップ' }), 'different'],
    [skill({ piece: '02' }), 'different'],
    [skill() + skill({ id: '999999', slot: 2 }), 'matched'],
  ];
  for (const [skills, firstStatus] of variants) {
    const form = parseMonsterPage(newId, fixture(skills));
    const db = makeDb();
    const result = appendWikiCharacter(form, db, known, '');
    assert.equal(result.combat, 'review');
    assert.equal(result.skills[0].status, firstStatus);
    assert.equal(db.AU[newId], undefined);
    assert.equal(db.CH[0].b, newId);
  }
});

test('an unknown passive or revised source pauses otherwise exact skill matches', () => {
  const form = parseMonsterPage(newId, fixture(skill(), ability('覚醒：新しい能力', '水ピース消去後にもう一度発動する')));
  const pending = compareOfficialCombat(form, liveDb);
  assert.equal(pending.slots[0].status, 'matched');
  assert.deepEqual(pending.issues, ['覚醒：新しい能力']);
  assert.equal(pending.model, null);

  const db = makeDb();
  db.AU['310'].t[0][0] = 90;
  const changed = compareOfficialCombat(parseMonsterPage(newId, fixture(skill())), db);
  assert.equal(changed.slots[0].status, 'reference-changed');
  assert.equal(changed.model, null);
});
