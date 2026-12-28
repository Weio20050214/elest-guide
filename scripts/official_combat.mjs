import { readFileSync } from 'node:fs';

const rates = JSON.parse(readFileSync(new URL('./verified-skill-rates.json', import.meta.url), 'utf8'));
const normalize = value => String(value ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim();
const species = new Set([1, 2, 3, 4, 5, 6, 7, 9]);
const elements = { 火: 1, 水: 2, 木: 3, 光: 4, 闇: 5 };
const tribes = { ビースト: 1, スピリット: 2, ドラゴン: 3, デビル: 4, ゴッド: 5, ヒューマン: 6, マシン: 7, 巨人: 9 };

export function officialSkillShape(markup, element) {
  const rows = [...markup.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
  if (!rows.length || rows.length > 9 || element < 1 || element > 5) return '';
  const grid = rows.map(([, row]) => [...row.matchAll(/skill_puzzle_param_(\d{2})\.png/g)].map(([, piece]) => Number(piece)));
  const width = grid[0].length;
  if (!width || width > 9 || grid.some(row => row.length !== width || row.some(piece => piece !== 0 && piece !== element))) return '';
  const points = grid.flatMap((row, y) => row.flatMap((piece, x) => piece ? [[x, y]] : []));
  if (!points.length) return '';
  const left = Math.min(...points.map(([x]) => x));
  const top = points[0][1];
  return points.map(([x, y]) => `${x - left}${y - top}`).join('');
}

function matchSkill(skill, element, db) {
  const reference = rates[skill.id];
  if (!reference) return { status: 'unlisted' };
  if (normalize(skill.name) !== normalize(reference.name) || normalize(skill.text) !== normalize(reference.effect) ||
    skill.shape !== reference.shape || element !== reference.element) return { status: 'different' };
  const unit = db.AU[reference.form];
  const slot = reference.slot - 1;
  const attack = unit?.t?.[slot];
  const conditional = Object.keys(unit?.skillPower?.[slot] || {}).length > 0;
  if (!unit?.checkedSkills?.sources?.includes(reference.source) || normalize(unit.checkedSkills.names[slot]) !== normalize(reference.name) ||
    unit.a !== element || unit.h[slot] !== skill.shape || !Array.isArray(attack) || conditional ||
    unit.heldSkills?.includes(slot) || unit.normalSkills?.includes(slot) || unit.k[slot].length || unit.c[reference.slot] ||
    attack.join() !== [reference.multiplier, reference.hits, 0, 0, 0, 9.99, 0].join()) return { status: 'reference-changed' };
  return { status: 'matched', multiplier: reference.multiplier, hits: reference.hits, source: reference.source, attack: attack.slice() };
}

function checkedPassives(form) {
  const attributes = { b: [], c: [0, 0, 0, 0] }, issues = [];
  if (!form.abilityLayoutOk) issues.push('ability-layout');
  for (const { name, text } of form.abilities) {
    const [phase] = normalize(name).split(':', 1);
    if (phase === 'アシスト') continue;
    const label = phase === 'ソウル' ? normalize(form.soul99) : normalize(name).slice(phase.length + 1);
    const effect = normalize(text);
    const flat = /^(HP&攻撃力|攻撃力増加)\+(\d+)$/.exec(label);
    const flatEffect = /^(HPと攻撃力|攻撃力)が(\d+)アップ(?:\(重複なし\))?$/.exec(effect);
    if (flat && flatEffect && (flat[1] === 'HP&攻撃力') === (flatEffect[1] === 'HPと攻撃力') &&
      (phase === 'ソウル' || flat[2] === flatEffect[2])) {
      attributes.b.push(['s', 9, Number(flat[2]), 0, 0]);
      continue;
    }
    const killer = /^(.+?)キラー(\d+)%$/.exec(label);
    if (killer) {
      const target = killer[1];
      const element = target.endsWith('属性') ? elements[target[0]] : 0;
      const tribe = tribes[target];
      const damage = /^(.+)の敵に与えるダメージが(\d+)%アップ$/.exec(effect);
      if ((element || tribe) && damage?.[1] === target && (phase === 'ソウル' || damage[2] === killer[2])) {
        attributes.b.push([element ? 'k' : 'q', element || tribe, Number(killer[2]), 0]);
        continue;
      }
    }
    const low = /^HP20%以下で攻撃力が(\d+)%アップ$/.exec(effect);
    const full = /^HPが最大の時、攻撃力が(\d+)%アップ$/.exec(effect);
    if (phase !== 'ソウル' && (low || full)) {
      attributes[low ? 'lowHpAttack' : 'fullHpAttack'] = Number((low || full)[1]);
      continue;
    }
    const combo = /^パズル時にコンボ数が\+(\d+)される$/.exec(effect);
    const repeat = /^(\d+)コンボ以上で攻撃またはスキルが2回になる$/.exec(effect);
    if (phase !== 'ソウル' && (combo || repeat)) {
      attributes[combo ? 'comboBonus' : 'repeatAtCombo'] = Number((combo || repeat)[1]);
      continue;
    }
    if (/(?:コア|クラックロック)ブレイカー$/.test(label) && /^.+の耐久度を(?:かなり|大きく)?減らしやすくする$/.test(effect)) {
      attributes.c[0] |= label.includes('サイレント') ? 24 : 16;
      continue;
    }
    if (/^HP増加\+\d+$/.test(label) && /^HPが\d+アップ(?:\(重複なし\))?$/.test(effect)) continue;
    if (/^(真・|極・)?(?:毒|麻痺|混乱)ピース耐性$/.test(label) && /^(?:毒|麻痺|混乱)ピース攻撃を\d+%の確率で防ぐ$/.test(effect)) continue;
    if (/^.+ガード\d+%$/.test(label) && /^.+の敵から受けるダメージが\d+%減る$/.test(effect)) continue;
    if (/^(?:[火水木光闇]ピースの出現率が(?:少し|大きく)?アップ|ターン終了時、[火水木光闇]ピース\d+つを[火水木光闇]ピースに変化|ピース操作時間を延長|通常攻撃が全体攻撃になる|自身が受ける一部の毒ダメージを半減する)$/.test(effect)) continue;
    issues.push(name);
  }
  return { attributes, issues };
}

export function compareOfficialCombat(form, db) {
  const comparisons = form.skills.map(skill => matchSkill(skill, form.element, db));
  const { attributes, issues } = checkedPassives(form);
  const slots = form.skills.map((skill, index) => {
    const { status, multiplier, hits, source } = comparisons[index];
    return { slot: index + 1, id: skill.id, status, multiplier, hits, source };
  });
  const complete = form.skills.length > 0 && form.skills.length <= 3 && comparisons.every(x => x.status === 'matched');
  const formReady = !form.assistOnly && species.has(Number(form.species)) && Number.isInteger(form.maxAtk) && form.maxAtk > 0 &&
    form.skills.every((skill, index) => skill.slot === index + 1);
  if (!complete || !formReady || issues.length) return { status: 'review', slots, issues, model: null };

  const sources = [...new Set([form.url, ...slots.flatMap(skill => [`https://elementalstory.com/actionskill_${skill.id}/`, skill.source])])];
  const t = comparisons.map(skill => skill.attack), h = form.skills.map(skill => skill.shape);
  while (h.length < 3) { h.push(''); t.push(0); }
  const model = {
    a: form.element, p: Number(form.species), q: form.maxAtk, h, t,
    k: [[], [], []], f: 0, w: 1, g: 0, ...attributes,
    checkedSkills: {
      names: form.skills.map(skill => skill.name), sources,
      note: '依官方技能編號、文字、屬性與珠形共用已核對的直接傷害倍率。攻擊力使用此型態的官方數值及魂 99 能力。',
    },
  };
  return { status: 'matched', slots, issues, model };
}
