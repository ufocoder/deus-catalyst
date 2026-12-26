import { msg } from '../src/locales/index.ts';
import { bodyForm, creatureHabitat, forms, specialization, specializations } from '../src/morphology.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { awaken, curriculum, learn, mindPath, paths, relations, target } from '../src/game/mind.ts';
import { campaign, founding } from '../src/society.ts';
import { generateWorld, systemAt } from '../src/world.ts';
import { rollMindEvents } from '../src/game/mindEvents.ts';

const stats = { intellect: 50, ecosystem: 50, vitality: 50, mutability: 40 };
const w = generateWorld(() => 0.5);
function play(path, kind, choices, population = stats) {
  let m = awaken(population, path);
  const steps = curriculum(path, kind);
  assert.equal(steps.length, 25);
  for (const [i, step] of steps.entries()) {
    assert.equal(new Set(step.options.map((o) => o[0])).size, 3);
    const turn = learn(m, step, Number(choices[i]) - 1, i === 24);
    assert.equal(turn.failure, undefined, step.title);
    m = turn.next;
  }
  assert.ok(m.scores.every((n) => n >= target && n <= 100));
  return m;
}

test('Группа формируется на всех путях даже при низких исходных показателях', () => {
  for (const path of Object.keys(paths))
    for (const kind of ['rocky', 'giant', 'icy'])
      play(path, kind, '2213111121211131232112211', { intellect: 1, vitality: 1, ecosystem: 1, mutability: 1 });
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
  assert.equal(cost.warning, 'Риск истощения · Сплочённость ниже 15');
  const hunger = learn({ ...start, scores: [31, 40, 26, 40] }, stages[12], 2, false);
  assert.equal(hunger.ending, 'scarcity');
  assert.ok(hunger.extinct);
  assert.equal(hunger.warning, 'Риск голода · Сплочённость ниже 20');
  const split = learn({ ...start, scores: [40, 30, 10, 40] }, stages[5], 2, false);
  assert.match(split.failure, /раскололи/);
  assert.equal(split.warning, undefined);
  assert.equal(split.ending, 'split');
  assert.equal(split.extinct, false);
  const final = learn({ ...start, scores: [60, 60, 60, 39] }, stages.at(-1), 0, true);
  assert.equal(final.ending, 'memory');
  assert.equal(learn({ ...start, scores: [60, 30, 60, 60] }, stages.at(-1), 0, true).ending, 'language');
  assert.equal(learn({ ...start, scores: [30, 60, 60, 60] }, stages.at(-1), 0, true).ending, 'adaptation');
  assert.equal(learn(start, stages[0], 0, false).ending, undefined);
  assert.deepEqual(final.risks, [3]);
  assert.equal(final.next.scores[3], 43);
  assert.match(final.failure, /хранители/);
  assert.equal(learn(start, stages[0], 3, false).duration, 0.052);
});

test('Отношения с соседями меняют события в городах без повторной надбавки к стартовым очкам', () => {
  const allies = play('arms', 'rocky', '2213111121211131232112211');
  const rivals = play('arms', 'rocky', '2213111121231131232312321');
  assert.match(relations(allies), /Свистуны — союзники/);
  assert.match(relations(rivals), /Свистуны — соперники/);
  const first = founding(50, 50, false, allies);

  assert.deepEqual(first, founding(50, 50, false, { ...allies, singers: -50, weavers: -50 }));
  const world = systemAt(w, 0);
  assert.match(campaign(world, rivals)[2].story, /Свистуны заняли/);
  assert.match(campaign(world, allies)[9].story, /предложили/);
  assert.doesNotMatch(JSON.stringify(campaign(world, { ...rivals, isolated: true })), /свистун|сетепряд/iu);
  assert.deepEqual(founding(50, 50, false, allies), first);
});

test('Среда зависит от планеты и освоенной ниши для всех форм тела', () => {
  const seen = new Set(),
    variants = new Set();
  for (const kind of ['rocky', 'giant', 'icy'])
    for (const water of [0, 1, 2]) {
      const home = { ...w, kind, water };
      for (let i = 0; i < 81 * 4 * 5 * 5; i++) {
        const b = Array(30).fill(0);
        b[28] = Math.floor(i / 324) % 5;
        b[3] = Math.floor(i / 81) % 4;
        [0, 1, 2].forEach((index, j) => (b[index] = Math.floor(i / 3 ** j) % 3));
        b[27] = Math.floor(i / (324 * 5));
        const shape = bodyForm(home, b),
          movement = specialization(home, b),
          env = creatureHabitat(home, b);
        seen.add(shape);
        if (movement) variants.add(movement);
        if (kind === 'giant') assert.equal(env, 'air');
        if (kind === 'icy') assert.equal(env, movement === 'Ледоход' ? 'land' : 'water');
        if (kind === 'rocky' && movement)
          assert.equal(env, [msg.forms.sixLegged, 'Клешнерог', 'Прямоход', 'Снегоходец'].includes(movement) ? 'land' : 'air');
        const path = mindPath(home, b);
        if (path === 'sky') assert.equal(env, 'air');
        if (path === 'water') assert.equal(env, 'water');
        if (path === 'land') assert.equal(env, 'land');
      }
    }
  assert.deepEqual(seen, new Set(forms.flat()));
  assert.deepEqual(variants, new Set(specializations));
});

test('Старое сохранение продолжает десять уроков с прежними затратами времени', () => {
  const { expanded, ...legacy } = awaken(stats, 'land');
  let mind = legacy;
  const steps = curriculum(mind.path, 'rocky', false, false, { disaster: 0, visitors: true });
  assert.equal(steps.length, 10);
  for (const [i, step] of steps.entries()) {
    const turn = learn(mind, step, Number('2221121211'[i]) - 1, i === 9);
    assert.equal(turn.duration, .1);
    assert.equal(turn.failure, undefined);
    mind = turn.next;
  }
  assert.ok(mind.scores.every(n => n >= target));
});

test('Ранее принятые решения о соседях меняют результат совместного строительства', () => {
  const lesson = curriculum('land', 'rocky').find(s => s.cooperation);
  const m = awaken(stats, 'land');
  const allies = learn({ ...m, singers: 8, weavers: 8 }, lesson, 0, false);
  const rivals = learn({ ...m, singers: -1, weavers: -1 }, lesson, 0, false);
  assert.ok(allies.next.scores[1] > rivals.next.scores[1]);
  assert.ok(allies.next.scores[3] > rivals.next.scores[3]);
});

test('Пришельцы появляются в одной пятой диапазона розыгрыша', () => {
  const draws = Array.from({ length: 100 }, (_, i) => rollMindEvents(() => i / 100));
  assert.equal(draws.filter(d => d.visitors).length, 20);
});

test('Катаклизмы и гости не удлиняют эпизод и оставляют путь к поселению', () => {
  for (const kind of ['rocky', 'icy', 'giant']) for (const isolated of [false, true])
    for (const disaster of [0, 1, 2]) for (const visitors of [false, true]) {
      const steps = curriculum('arms', kind, isolated, true, { disaster, visitors });
      assert.equal(steps.length, 25);
      assert.equal(steps.filter(s => s.event === 'visitors').length, Number(visitors));
      assert.equal(steps.filter(s => s.event && s.event !== 'visitors').length, 1);
      if (kind === 'giant') assert.ok(!steps.some(s => s.event === 'flood'));
      let m = { ...awaken(stats, 'arms'), isolated };
      let duration = 0;
      for (const [i, step] of steps.entries()) {
        const turn = learn(m, step, Number('2213111121211131232112211'[i]) - 1, i === steps.length - 1);
        assert.equal(turn.failure, undefined, step.title);
        duration += turn.duration;
        m = turn.next;
      }
      assert.ok(Math.abs(duration - 1) < 1e-6);
    }
});

test('Контакт с пришельцами влияет на стартовые показатели цивилизации', () => {
  const m = awaken(stats, 'water');
  const lesson = curriculum('water', 'rocky', false, true, { disaster: 0, visitors: true }).find(s => s.event === 'visitors');
  for (const [i, gains] of [[0,0,0,4,0], [3,0,0,0,0], [0,2,0,0,0], [0,0,0,0,0]].entries()) {
    const { next } = learn(m, lesson, i, false);
    const base = founding(50, 50, false, { ...next, contact: undefined }).levels;
    assert.deepEqual(founding(50, 50, false, next).levels, base.map((n,j) => n + gains[j]));
  }
});

test('В пробуждении разума одной максимизации общей суммы недостаточно', () => {
  const steps = curriculum('water', 'rocky', false, true, { disaster: 1, visitors: false });
  let mind = awaken({ ...stats, intellect: 75, vitality: 75, ecosystem: 75 }, 'water');
  for (const [i, step] of steps.entries()) {
    const totals = step.options.map(([, delta]) => delta.reduce((sum, n) => sum + n, 0));
    const turn = learn(mind, step, totals.indexOf(Math.max(...totals)), i === steps.length - 1);
    mind = turn.next;
    if (turn.failure) {
      assert.equal(i, steps.length - 1);
      assert.ok(mind.scores.some(value => value < target));
      return;
    }
  }
  assert.fail('Максимальная сумма не должна гарантировать победу');
});

test('Любопытство, добыча пищи и сигналы учитывают устройство вида', () => {
  const subjects = {
    arms: [/раковины.*обломка/, /осколками/, /узоры/],
    swarm: [/след/, /волокнам/, /запах/i],
    sky: [/стаей/, /на лету/, /стая|стаи/],
    water: [/эхо/, /струёй воды/, /щелчков/],
    land: [/следы/, /скорлупа/, /веток/],
    network: [/потока/, /волокна/, /импульсы/],
  };
  for (const [path, [question, tool, signal]] of Object.entries(subjects)) {
    const standard = curriculum(path, 'rocky');
    const isolated = curriculum(path, 'rocky', true, false);
    assert.match(standard[0].question, question);
    assert.match(standard[5].story, tool);
    assert.match(isolated[3].story, signal);
    assert.equal(standard[0].question, isolated[0].question);
    assert.deepEqual(standard[0].options.map(([label]) => label), isolated[0].options.map(([label]) => label));
  }
  assert.doesNotMatch(JSON.stringify(curriculum('arms', 'rocky')[0]), /разведчик/);
});
