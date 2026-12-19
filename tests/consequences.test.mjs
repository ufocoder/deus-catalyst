import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, systemAt } from '../src/world.ts';
import { reinforcedMembrane } from '../src/game/cellProfile.ts';
import { diminishingGain } from '../src/game/balance.ts';
import { cellStrategy, creatureStrategy } from '../src/game/flightCheck.ts';
import { isolated, neighbourFate } from '../src/game/neighbours.ts';
import { anatomyPath, evolutionRoutes } from '../src/scenarios/evolution.ts';
import { movementStep } from '../src/scenarios/movement.ts';
import { resolveTurn } from '../src/game/turn.ts';
import { advance, campaign, founding, repair } from '../src/society.ts';
import { crisis } from '../src/crises.ts';
import { projects } from '../src/game/horizons.ts';
import { msg } from '../src/locales/index.ts';

const home = generateWorld(() => .5);
const world = systemAt(home, 77);
const path = Array.from(cellStrategy + creatureStrategy, key => Number(key) - 1);

test('Оболочка меняется только после принятого решения или при унаследованной защите', () => {
  const cells = Array(20).fill(1);
  assert.equal(reinforcedMembrane(cells, []), false);
  assert.equal(reinforcedMembrane([], [msg.traits.lipids]), true);
  cells[6] = 2;
  assert.equal(reinforcedMembrane(cells.slice(0, 6), []), false);
  assert.equal(reinforcedMembrane(cells.slice(0, 7), []), true);
  cells[6] = 1;
  cells[19] = 0;
  assert.equal(reinforcedMembrane(cells, []), true);
});

test('Убывающая отдача действует только на прирост сверх порога', () => {
  assert.equal(diminishingGain(60, 5, 65), 5);
  assert.equal(diminishingGain(60, 9, 65), 7);
  assert.equal(diminishingGain(70, 9, 65), 5);
  assert.equal(diminishingGain(70, -9, 65), -9);
});

test('Обучение у старших экономит силы, а на ледяной планете требует больше пищи', () => {
  const step = evolutionRoutes.rocky[48];
  const stats = { energy: 55, concentration: 55, complexity: 65, stability: 70,
    vitality: 70, ecosystem: 60, mutability: 60, intellect: 50 };
  function learn(kind, option) {
    return resolveTurn({ episode: 2, world: { ...world, kind, sunlight: 1 }, step, stats,
      chemistry: [], biology: path.slice(0, 48) }, step.choices[option]).stats;
  }
  const solo = learn('rocky', 0), taught = learn('rocky', 1);
  assert.ok(taught.vitality > solo.vitality && taught.intellect > solo.intellect);
  assert.ok(taught.ecosystem < solo.ecosystem);
  assert.ok(learn('icy', 1).ecosystem < taught.ecosystem);
});

test('После катастрофы судьба соседей зависит от убежища и сохраняется при перезагрузке', () => {
  const worlds = Array.from({ length: 40 }, (_, terrainSeed) => ({ ...home, terrainSeed }));
  const alone = worlds.find(isolated);
  const open = worlds.find(w => !isolated(w));
  const body = anatomyPath(path.slice(0, 47));
  const web = evolutionRoutes.rocky[47];
  assert.equal(neighbourFate(alone, body).lost, undefined);
  const expelled = [...body];
  expelled[17] = 2;
  const lost = neighbourFate(alone, expelled).lost;
  assert.ok(lost);
  const step = movementStep(web, alone, expelled);
  assert.ok(step.title.includes(msg.species[lost]));
  assert.deepEqual(movementStep(web, JSON.parse(JSON.stringify(alone)), expelled), step);
  assert.ok(step.choices[0].effect.ecosystem < movementStep(web, alone, body).choices[0].effect.ecosystem);
  const pioneer = neighbourFate(open, body).pioneer;
  const lesson = movementStep(web, open, body);
  assert.ok(lesson.title.includes(msg.species[pioneer]));
  assert.ok(lesson.choices[1].effect.intellect > 0);
});

test('Два вида действуют независимо, совместное управление открывает общие дороги', () => {
  const mind = { singers: 12, weavers: -3 };
  const shared = { charter: { kind: 'symbiosis' } };
  const story = campaign(world, mind, 'union', 'water', shared);
  assert.match(story[2].story, /Сетепряды заняли/);
  assert.match(story[4].story, /Свистуны вошли/);
  assert.match(story[5].story, /Сетепряды начали/);
  assert.match(story[9].story, /Свистуны сами предложили/);
  assert.ok(story[9].options.at(-1)[1][4] > 0);
  assert.notDeepEqual(story[4].options[0][1], campaign(world, mind)[4].options[0][1]);
  assert.deepEqual(campaign(world, { ...mind, isolated: true }), campaign(world));
});

test('Стройки и размер городов увеличивают расход, энергоэффективность его снижает', () => {
  const city = { ...founding(80, 65, true), levels: [70, 70, 80, 70, 70], horizon: 'flight', technology: 0 };
  const step = projects.flight.stages[0];
  const large = advance(city, step, 0).levels[4];
  assert.ok(advance({ ...city, technology: 2 }, step, 0).levels[4] > large);
  assert.ok(advance({ ...city, levels: [70, 70, 50, 70, 70] }, step, 0).levels[4] > large);
  assert.ok(advance(city, step, 2).levels[4] < large);
  const expansion = sunlight => campaign({ ...world, kind: 'rocky', sunlight })[4].options[0][1][4];
  assert.ok(expansion(0) < expansion(2));
});

test('Последствия войны сохраняются, ремонт городов восстанавливает районы', () => {
  const city = { ...founding(80, 65, true), levels: [70, 70, 65, 70, 70],
    path: Array(11).fill(0), events: { council: 2 } };
  const war = crisis(world, city);
  const damaged = JSON.parse(JSON.stringify(advance(city, war, 1)));
  assert.ok(damaged.damage > advance(city, war, 0).damage);
  assert.equal(repair(damaged, 4).damage, damaged.damage);
  const partial = repair(damaged, 2);
  assert.ok(partial.damage > 0 && partial.damage < damaged.damage);
  assert.equal(repair(partial, 2).damage, 0);
});
