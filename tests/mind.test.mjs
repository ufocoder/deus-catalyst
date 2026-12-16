import { bodyForm, creatureHabitat, forms, specialization, specializations } from '../src/morphology.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { awaken, curriculum, learn, mindPath, paths, relations, target } from '../src/game/mind.ts';
import { campaign, founding } from '../src/society.ts';
import { generateWorld, systemAt } from '../src/world.ts';

const stats = { intellect: 50, ecosystem: 50, vitality: 50, mutability: 40 };
const w = generateWorld(() => 0.5);
function play(path, kind, choices, population = stats) {
  let m = awaken(population, path);
  const steps = curriculum(path, kind);
  assert.equal(steps.length, 10);
  for (const [i, step] of steps.entries()) {
    assert.equal(new Set(step.options.map((o) => o[0])).size, 3);
    const turn = learn(m, step, Number(choices[i]) - 1, i === 9);
    assert.equal(turn.failure, undefined, step.title);
    m = turn.next;
  }
  assert.ok(m.scores.every((n) => n >= target && n <= 100));
  return m;
}

test('Поселение достижимо на всех путях даже при низких исходных показателях', () => {
  for (const path of Object.keys(paths))
    for (const kind of ['rocky', 'giant', 'icy'])
      play(path, kind, '2221121211', { intellect: 1, vitality: 1, ecosystem: 1, mutability: 1 });
});

test('Тип тела и ниша определяют путь разума', () => {
  const home = { ...w, kind: 'rocky', water: 1 };
  const b = Array(30).fill(0);
  assert.equal(mindPath(home, [1, 1, 1, 0]), 'arms');
  assert.equal(mindPath(home, [0, 1, 1, 0]), 'arms');
  assert.equal(mindPath(home, b), 'water');
  b[27] = 1;
  assert.equal(mindPath(home, b), 'sky');
  b[27] = 2;
  assert.equal(mindPath(home, b), 'swarm');
  assert.equal(mindPath({ ...home, gravity: 8 }, [1, 2, 2, 2]), 'land');
  assert.equal(mindPath({ ...home, gravity: 8 }, [0, 1, 0, 2]), 'network');
});

test('Цена обучения, голод, раскол и утрата знаний дают разные предупреждения', () => {
  const stages = curriculum('arms', 'rocky');
  const start = awaken(stats, 'arms');
  const cost = learn({ ...start, scores: [45, 40, 28, 40] }, stages[0], 2, false);
  assert.equal(cost.ending, 'exhaustion');
  assert.ok(cost.extinct);
  assert.deepEqual(cost.risks, [0, 2]);
  assert.equal(cost.warning, 'На обучение не хватит пищи');
  const hunger = learn({ ...start, scores: [31, 40, 26, 40] }, stages[4], 2, false);
  assert.equal(hunger.ending, 'scarcity');
  assert.ok(hunger.extinct);
  assert.equal(hunger.warning, 'Группе не хватит сплочённости для совместной добычи');
  const split = learn({ ...start, scores: [40, 30, 10, 40] }, stages[2], 2, false);
  assert.match(split.failure, /раскололи/);
  assert.equal(split.warning, undefined);
  assert.equal(split.ending, 'split');
  assert.equal(split.extinct, false);
  const final = learn({ ...start, scores: [60, 60, 60, 39] }, stages[9], 0, true);
  assert.equal(final.ending, 'memory');
  assert.equal(learn({ ...start, scores: [60, 30, 60, 60] }, stages[9], 0, true).ending, 'language');
  assert.equal(learn({ ...start, scores: [30, 60, 60, 60] }, stages[9], 0, true).ending, 'adaptation');
  assert.equal(learn(start, stages[0], 0, false).ending, undefined);
  assert.deepEqual(final.risks, [3]);
  assert.equal(final.next.scores[3], 46);
  assert.match(final.failure, /хранители/);
  assert.equal(learn(start, stages[0], 3, false).duration, 0.13);
});

test('Избирательное сотрудничество меняет доверие и начало четвёртого эпизода', () => {
  const allies = play('arms', 'rocky', '2221121211');
  const rivals = play('arms', 'rocky', '2223121231');
  assert.match(relations(allies), /Певцы — союзники/);
  assert.match(relations(rivals), /Певцы — соперники/);
  const first = founding(50, 50, false, allies);
  const second = founding(50, 50, false, rivals);
  assert.ok(first.levels[0] > second.levels[0]);
  assert.match(campaign(systemAt(w, 0), rivals)[0].story, /соперники/);
  assert.deepEqual(founding(50, 50, false, allies), first);
});

test('Среда зависит от планеты и освоенной ниши для всех форм тела', () => {
  const seen = new Set(),
    variants = new Set();
  for (const kind of ['rocky', 'giant', 'icy'])
    for (const water of [0, 1, 2]) {
      const home = { ...w, kind, water };
      for (let i = 0; i < 81 * 4 * 4; i++) {
        const b = Array(30).fill(0);
        b[28] = Math.floor(i / 324);
        b[3] = Math.floor(i / 81) % 4;
        [0, 1, 2, 27].forEach((index, j) => (b[index] = Math.floor(i / 3 ** j) % 3));
        const shape = bodyForm(home, b),
          movement = specialization(home, b),
          env = creatureHabitat(home, b);
        seen.add(shape);
        if (movement) variants.add(movement);
        if (kind === 'giant') assert.equal(env, 'air');
        if (kind === 'icy') assert.equal(env, 'water');
        if (kind === 'rocky' && movement)
          assert.equal(env, ['Шестиног', 'Панцирник', 'Прямоход'].includes(movement) ? 'land' : 'air');
        const path = mindPath(home, b);
        if (path === 'sky') assert.equal(env, 'air');
        if (path === 'water') assert.equal(env, 'water');
        if (path === 'land') assert.equal(env, 'land');
      }
    }
  assert.deepEqual(seen, new Set(forms.flat()));
  assert.deepEqual(variants, new Set(specializations));
});
