import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, systemAt } from '../src/world.ts';
import { reinforcedMembrane } from '../src/game/cellProfile.ts';
import { diminishingGain } from '../src/game/balance.ts';
import { cellStrategy, creatureStrategy } from '../src/game/flightCheck.ts';
import { isolated, neighbourFate, neighbourProgress, neighbourName } from '../src/game/neighbours.ts';
import { anatomyPath, evolutionRoutes } from '../src/scenarios/evolution.ts';
import { movementStep } from '../src/scenarios/movement.ts';
import { biologicalDefeat, projectDefeat } from '../src/game/defeat.ts';
import { charter, socialStory } from '../src/game/community.ts';
import { foundationStory } from '../src/game/foundation.ts';
import { technology, repairGain } from '../src/game/paths.ts';
import { decisionGain, resolveTurn } from '../src/game/turn.ts';
import { advance, campaign, founding, repair, nextCityDecision } from '../src/society.ts';
import { crisis } from '../src/crises.ts';
import { projects, projectFit } from '../src/game/horizons.ts';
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

test('Право прохода позволяет договориться с соперниками о доступе к их спутнику', () => {
  const mind = { singers: -8, weavers: 0 };
  const story = campaign(world, mind, 'union');
  const city = { ...founding(80, 65, true), course: 'union', technology: 1,
    path: [0,0,0,0,0], events: { disaster: 0 } };
  const signal = () => nextCityDecision(world, city, story).options[1];
  assert.equal(signal()[0], msg.neighbourProgress.exchange);
  assert.ok(signal()[1][1] > 0);
  city.path[2] = 1;
  assert.equal(signal()[0], msg.neighbourEvents.listen);
  assert.ok(signal()[1][1] < 0);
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

test('Рост замедляется только у высоких показателей химии и существ, потери остаются прежними', () => {
  for (const [episode, chapter, key] of [[1,1,'energy'], [1,1,'complexity'], [2,3,'mutability'], [2,3,'ecosystem']]) {
    const gain = (value, delta) => decisionGain(episode, { chapter }, key, value, delta);
    assert.equal(gain(25, 10), 10);
    assert.ok(gain(85, 10) < gain(60, 10));
    assert.equal(gain(95, -10), -10);
    assert.equal(gain(99, 5), 1);
    assert.equal(gain(100, 5), 0);
  }
  assert.equal(decisionGain(2, { chapter: 2 }, 'mutability', 85, 10), 10);
});

test('Каждая технология требует вложений, у автоматизации и экономии разные преимущества', () => {
  const city = { ...founding(70, 70, true), levels: [60,60,70,60,60] };
  const research = technology.options.map((_, i) => advance(city, technology, i));
  assert.deepEqual(research.map(s => s.levels[4]), [58,58,58]);
  assert.deepEqual(research.map(s => repairGain(s, 4)), [15,15,17]);
  assert.deepEqual(research.map(s => repairGain(s, 2)), [15,25,15]);
  const cost = s => advance({ ...s, horizon: 'flight', levels: city.levels }, { options: [['',[0,0,0,0,0],'']] }, 0).levels[4];
  assert.equal(cost(research[0]), cost(research[1]));
  assert.equal(cost(research[2]), cost(research[0]) + 1);
});

test('Совет, мастерская и совместные маяки сохраняют историю каждого из трёх соседей', () => {
  const social = Array(16).fill(1);
  for (const id of ['singers', 'weavers', 'guides']) {
    const mind = { guide: 'lights', guides: 3, singers: 3, weavers: -3, [id]: 12, path: 'network' };
    const pact = charter({ choices: social }, mind);
    assert.equal(pact.delegate, id);
    const visit = foundationStory('water', mind, pact)[6];
    assert.ok(visit.story.includes(neighbourName(id, mind.guide)));
    assert.ok(visit.options[0][1][3] > foundationStory('water', mind)[6].options[0][1][3]);
    const settlement = { charter: pact, choices: Array(16).fill(0) };
    const stages = [neighbourProgress(mind, id), neighbourProgress(mind, id, social),
      neighbourProgress(mind, id, social, settlement), neighbourProgress(mind, id, social, settlement, { path: [] })];
    assert.equal(new Set(stages).size, 4);
    assert.equal(stages[2], visit.options[0][2]);
    assert.equal(neighbourProgress({ ...mind, isolated: true }, id), undefined);
    const story = campaign(world, mind, 'union', 'water', JSON.parse(JSON.stringify(settlement)));
    assert.ok(story[5].story.includes(neighbourName(id, mind.guide)));
    const city = { levels: [65,65,65,65,65], course: 'union', technology: 0, path: Array(9).fill(0), events: { war: 0, disaster: 0, storm: 0 } };
    const outage = () => nextCityDecision(world, city, story);
    const ordinary = outage();
    city.path[5] = 2;
    assert.deepEqual(outage(), ordinary); // Optical cables in an older save.
    city.beacons = advance({ ...city, path: city.path.slice(0, 5) }, story[5], 2).beacons;
    assert.equal(city.beacons, true);
    const storage = nextCityDecision(world, { ...city, path: city.path.slice(0, 7) }, story);
    assert.deepEqual(storage, story[7]);
    assert.equal(outage().options.at(-1)[0], msg.neighbourProgress.useRelay);
    assert.ok(outage().options.at(-1)[1][4] > ordinary.options.at(-1)[1][4]);
    city.beacons = false;
    city.path[5] = 0;
    assert.deepEqual(outage(), ordinary);
    settlement.choices[6] = 1;
    assert.equal(campaign(world, mind, 'union', 'water', settlement)[5].beaconChoice, undefined);
  }
});

test('Общий разум помогает учиться, а вытеснение соседей мешает новому союзу', () => {
  const state = { choices: [], crisis: 0 };
  const mind = { singers: 0, weavers: 0 };
  const base = socialStory(state, mind);
  const changed = socialStory(state, { ...mind, path: 'network', displacedRivals: true });
  for (const [legacy, delta] of [[msg.past.memory, 5], [msg.past.eviction, -6]]) {
    const index = changed.findIndex(question => question.legacy === legacy);
    assert.ok(index >= 0);
    assert.equal(base[index].legacy, undefined);
    assert.equal(changed[index].options[0][1][0] - base[index].options[0][1][0], delta);
  }
});

test('Отношения с гостями и мастерские влияют на разные решения в финале', () => {
  const story = (contact, trade) => campaign(world, { contact, singers: 0, weavers: 0 },
    'union', 'land', { choices: [...Array(6).fill(1), trade] });
  const shared = story('exchange', 0);
  const closed = story('silence', 2);
  assert.equal(shared[1].legacy, msg.past.transmit);
  assert.equal(closed[1].legacy, msg.past.silent);
  assert.equal(shared[1].options[0][1][3] - closed[1].options[0][1][3], 8);
  assert.equal(shared[4].legacy, msg.past.workshop);
  assert.equal(closed[4].legacy, msg.past.isolate);
  assert.equal(shared[4].options[1][1][0] - closed[4].options[1][1][0], 9);
});

test('Централизация уменьшает ущерб, но повышает цену обещаний', () => {
  const initial = founding(60, 60, true, undefined, {
    charter: { kind: 'crown', domain: 2 }, choices: [0], scores: [60, 60, 60, 60],
  });
  assert.equal(initial.central, true);
  const event = (turn, central = true) => crisis(world, { ...initial, central, path: Array(turn).fill(0) });
  assert.equal(event(5).legacy, msg.past.central);
  assert.equal(event(5).options[0][1][2] - event(5, false).options[0][1][2], 4);
  assert.equal(event(11).legacy, msg.past.revolt);
  assert.ok(event(11).options[0][1][1] < 0);
  assert.ok(event(11).options[1][1][1] > event(11, false).options[1][1][1]);
});

test('Оценка каждого проекта выделяет дефицит и использует фактические требования', () => {
  for (const [route, { goals }] of Object.entries(projects)) {
    assert.equal(projectFit(route, goals).rating, 'ready');
    for (const [gap, rating] of [[10,'easy'], [25,'medium'], [40,'hard']]) {
      const levels = [...goals];
      levels[0] -= gap;
      const fit = projectFit(route, levels);
      assert.equal(fit.rating, rating);
      assert.equal(fit.priorities.length, 2);
      assert.deepEqual(fit.priorities[0], { i: 0, goal: goals[0], gap });
    }
  }
});

test('Сцена поражения учитывает этап развития и сохраняет особые катастрофы', () => {
  assert.equal(biologicalDefeat(1, 8, 'energy'), undefined);
  assert.equal(biologicalDefeat(1, 20, 'leak'), 'membrane');
  assert.equal(biologicalDefeat(2, 1, 'famine'), 'membrane');
  assert.equal(biologicalDefeat(2, 15, 'extinction'), 'colony');
  assert.equal(biologicalDefeat(3, 32, 'famine'), 'last');
  assert.equal(biologicalDefeat(4, 1, 'famine'), 'last');
  for (const art of ['infection', 'impact', 'eruption', 'radiation', undefined])
    assert.equal(biologicalDefeat(3, 45, art), undefined);
  const society = { levels: [50, 50, 0, 50, 50] };
  assert.equal(projectDefeat({ society, incident: 'signal' }), 'signal');
  assert.equal(projectDefeat({ society, incident: 'grounded' }), 'ruins');
  assert.equal(projectDefeat({ society, incident: 'war' }), undefined);
});
