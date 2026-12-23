import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, campaign, nextCityDecision, readiness, repair } from '../src/society.ts';
import { generateWorld, systemAt } from '../src/world.ts';
import { alternateEnding } from '../src/game/alternateEndings.ts';
import { projects, projectStory } from '../src/game/horizons.ts';
import { projectForecast } from '../src/game/projectRecovery.ts';
import { shotsFor } from '../src/render/finaleShots.ts';
import { msg } from '../src/locales/index.ts';

const world = systemAt(generateWorld(() => .5), 77);
const base = campaign(world);
const story = projectStory(base, 'machines');
const vote = {
  horizon: 'machines', course: 'union', technology: 1, events: { council: 0 },
  path: Array.from('0110000200033032', Number), levels: [80, 60, 79, 85, 71],
};
const decision = city => nextCityDecision(world, city, story);

test('Городской кризис предшествует передаче энергетики и не засчитывается как полномочие', () => {
  const city = { ...vote, events: {}, path: vote.path.slice(0, 11) };
  const crisis = decision(city);
  assert.equal(crisis.event, 'council');
  assert.equal(crisis.options.length, 3);
  const next = advance(city, crisis, 0);
  assert.equal(next.path.length, 11);
  assert.equal(decision(next).mandate, 'energy');
});

test('ИИ получает полномочия только за новые решения. Отчёт и предупреждение сохраняются между ходами', () => {
  for (const [turn, mandate] of [[11, 'energy'], [12, 'factories'], [14, 'network']]) {
    const city = { ...vote, path: vote.path.slice(0, turn) };
    const step = decision(city);
    assert.deepEqual(step.options.slice(0, 3), story[turn].options);
    assert.equal(step.options[3][0], msg.machineCouncil[mandate].label);
    assert.equal(decision({ ...city, technology: 2 }).options.length, 3);
    const saved = JSON.parse(JSON.stringify(advance(city, step, 3)));
    assert.equal(decision(saved).legacy, msg.machineCouncil[mandate].outcome);
    for (const oldChoice of [0, 1, 2]) {
      assert.equal(decision({ ...vote, path: vote.path.with(turn, oldChoice) }), undefined);
    }
  }
});

test('Для совета нужны автоматизация, 80 науки, 85 связи и выполненные цели проекта', () => {
  assert.equal(decision({ ...vote, technology: 0 }), undefined);
  for (let i = 0; i < 5; i++) {
    const levels = vote.levels.with(i, i === 1 ? 54 : vote.levels[i] - 1);
    assert.equal(decision({ ...vote, levels }), undefined);
  }
  const short = { ...vote, levels: vote.levels.with(4, 70) };
  assert.ok(decision(repair(short, 4)).vote.includes('surrender'));
});

test('Совет оставляет выход даже без резервов. Обе прежние развязки доступны после отказа', () => {
  for (const [unity, choices] of [
    [55, ['isolate', 'surrender']], [57, ['isolate', 'surrender']],
    [58, ['disconnect', 'surrender']], [59, ['disconnect', 'surrender']],
    [60, ['disconnect', 'share', 'surrender']], [65, ['disconnect', 'share', 'surrender']],
    [66, ['disconnect', 'share']], [100, ['disconnect', 'share']],
  ]) {
    const city = { ...vote, levels: vote.levels.with(1, unity) };
    const step = decision(city);
    assert.deepEqual(step.vote, choices);
    for (const [i, id] of choices.entries()) {
      if (id === 'surrender') {
        assert.equal(step.options[i][0], msg.alternate.lastOrder.action);
        continue;
      }
      const next = advance(city, step, i);
      assert.equal(projectForecast(world, base, next, 0).failure, undefined);
      assert.equal(decision(next), undefined);
      assert.deepEqual(readiness(next.levels, projects.machines.goals), []);
      assert.equal(alternateEnding(next, 0), 'heirs');
      assert.ok(next.levels[3] < city.levels[3]);
    }
  }
});

test('Последний приказ показывает четыре сцены с представителем вида у двери', () => {
  const shots = shotsFor('lastOrder', world);
  assert.equal(shots.length, 4);
  assert.equal(typeof shots[2].perform, 'function');
  assert.equal(shots[3].caption, msg.alternate.lastOrder.caption);
});
