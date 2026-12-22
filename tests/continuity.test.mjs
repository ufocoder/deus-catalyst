import assert from 'node:assert/strict';
import test from 'node:test';
import { generateWorld, startingConditions, systemAt } from '../src/world.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { playableSystem } from '../src/game/lifeChance.ts';
import { resolveTurn } from '../src/game/turn.ts';
import { turnRecovery } from '../src/game/turnRecovery.ts';
import { strategicRisk, turnWarning } from '../src/game/warnings.ts';
import { inheritedScores, nextDiscovery } from '../src/game/rareEvents.ts';
import { settlementOptions } from '../src/game/scoreRecovery.ts';
import { projectForecast } from '../src/game/projectRecovery.ts';
import { settle } from '../src/game/foundation.ts';
import { projects } from '../src/game/horizons.ts';
import { campaign } from '../src/society.ts';
import { ambitions, fateStory } from '../src/game/civilizations.ts';
import { closingMemory, familyMemory, futureEpilogue, nextTradition, traditionEffect, distributeReserve, reserveOutcomes } from '../src/game/tradition.ts';
import { msg } from '../src/locales/index.ts';

test('Прогноз видит тупик на шестом ходу до встречи на восьмом', () => {
  const home = playableSystem(0, () => generateWorld(() => .5));
  const route = planetRoutes[home.kind];
  let age = home.initialAge;
  let state = { chemistry: [], biology: [], stats: startingConditions(systemAt(home, 0, age)) };
  for (const [i, key] of [...'13121'].entries()) {
    const step = route[i];
    state = resolveTurn({ ...state, step, episode: 1, world: systemAt(home, i, age) }, step.choices[key - 1]);
    assert.equal(state.reason, undefined);
    age = Math.round((age + state.elapsed) * 1e6) / 1e6;
  }
  const step = route[5];
  const turns = step.choices.map(c => resolveTurn({ ...state, step, episode: 1, world: systemAt(home, 5, age) }, c));
  const at = nextDiscovery(home, 1, 5);
  assert.equal(turnRecovery(home, route, 1, 5, age, 1, at)(turns[2]).reason, undefined);
  const after = turns.map(turnRecovery(home, route, 1, 5, age, 1, at, []));
  assert.deepEqual(after.map(o => o.early), [false, false, true]);
  assert.ok(after[2].critical.includes('stability'));
});

test('Даже с высокими показателями видно, когда теряется последняя цепочка РНК', () => {
  const home = { ...generateWorld(() => .5), kind: 'rocky' };
  const world = systemAt(home, 14);
  const route = planetRoutes.rocky;
  const step = route[14];
  const stats = { ...startingConditions(world), energy: 55, complexity: 90, concentration: 80, stability: 80 };
  const chemistry = [...Array(13).fill(0), 1];
  const options = step.choices.map(c => resolveTurn({ episode: 1, stats, step, world, chemistry, biology: [] }, c))
    .map(turnRecovery(home, route, 1, 14, home.initialAge, 1, nextDiscovery(home, 1, 14), []));
  assert.equal(options[0].reason, undefined);
  assert.equal(options[2].early, true);
  assert.equal(options[2].reason, msg.survival.dissolved);
  assert.equal(turnWarning(options[2], [], Infinity, true), msg.decisions.noRNA);
});

test('Общий риск охватывает только отложенные потери ресурса при доступной альтернативе', () => {
  const early = { lost: true, early: true, risks: [0], deltas: [-5] };
  const immediate = { ...early, early: false };
  const safe = { ...early, lost: false };
  const risk = strategicRisk(['Пища'], [early, immediate, safe, { ...early, risks: [] }]);
  assert.match(risk.message, /Пища/);
  assert.deepEqual([0,1,2,3].map(risk.covers), [true,false,false,false]);
  assert.equal(strategicRisk(['Пища'], [early, immediate]), undefined);
});

test('Семейный знак и место встречи переживают сохранение и возвращаются в финале', () => {
  const event = (episode, turn) => ({ encounter: { episode, turn } });
  const history = [event(4,5)];
  assert.equal(nextTradition(history), 'call');
  assert.equal(nextTradition([{ ...history[0], skippedTradition: true }]), undefined);
  assert.equal(nextTradition([event(6,7)]), undefined);
  assert.equal(traditionEffect({ kind: 'call', rhythm: '012' }, history, false), undefined);
  function choose(action) {
    const effect = traditionEffect(action, history, false);
    assert.ok(effect?.text);
    history.push({ text: effect.text, tradition: action });
    assert.equal(nextTradition(history), undefined);
    assert.equal(traditionEffect(action, history, false), undefined);
  }
  choose({ kind: 'call', rhythm: '110' });
  history.push(event(5,7));
  assert.equal(nextTradition(history), 'meeting');
  choose({ kind: 'meeting', site: 2 });
  assert.deepEqual(inheritedScores([50,50,50,50], history, 6), [50,50,50,54]);
  history.push(event(6,7));
  assert.equal(nextTradition(history), 'answer');
  assert.equal(traditionEffect({ kind: 'answer', rhythm: '001' }, history, true), undefined);
  choose({ kind: 'answer', rhythm: '110' });
  const restored = JSON.parse(JSON.stringify(history));
  assert.deepEqual(familyMemory(restored), { rhythm: '110', site: 2, answered: true });
  assert.deepEqual(inheritedScores([60,60,60,60], restored, 7), [60,60,64,60]);
  assert.deepEqual(inheritedScores([60,60,60,60,60], restored, 7), [60,60,60,64,60]);
  assert.ok(closingMemory(restored, true).includes(msg.tradition.sites[2].place));
  assert.equal(closingMemory([], false), undefined);
});

test('Во «Втором рассвете» семейный зов остаётся на пластинах только если игрок его придумал', () => {
  const history = [{ tradition: { kind: 'call', rhythm: '010' } }];
  const story = msg.futures.dawn.text;
  assert.equal(futureEpilogue('dawn', [], true), story);
  for (const living of [true, false]) {
    const inscription = futureEpilogue('dawn', history, living);
    assert.ok(inscription.startsWith(story));
    assert.match(inscription, /короткий · длинный · короткий/);
    assert.ok(!inscription.includes(closingMemory(history, living)));
    assert.equal(futureEpilogue('peers', history, living), closingMemory(history, living) + ' ' + msg.futures.peers.text);
  }
});

test('Резерв даёт ровно три группы, прогноз не тратит одну группу дважды', () => {
  for (const turn of [7,20]) assert.equal(nextTradition([{ encounter: { episode: 7, turn } }]), 'reserve');
  for (const shares of [[3,1,0],[2,2,-1],[1,1],[1.5,1.5,0]])
    assert.equal(traditionEffect({ kind: 'reserve', shares }, [], false), undefined);
  assert.deepEqual(distributeReserve([50,50,99,50,50], [2,0,1], false), [50,50,100,52,50]);
  const story = Array.from({ length: 2 }, () => ({ options: Array(3).fill(['', [0,0,0,0], '']) }));
  const window = { at: 1, until: Infinity, alternatives: scores => reserveOutcomes(scores) };
  const state = { choices: [], scores: [46,48,50,50] };
  assert.equal(reserveOutcomes(state.scores).length, 11);
  assert.ok(settlementOptions(state, story)[0].failure);
  assert.equal(settlementOptions(state, story, window)[0].failure, undefined);
  assert.ok(settlementOptions({ ...state, scores: [46,46,50,50] }, story, window)[0].failure);
});

test('Для космического проекта прогноз учитывает помощь групп в нужный ход и только один раз', () => {
  const world = systemAt(generateWorld(() => .5), 0);
  const levels = projects.flight.goals.slice();
  levels[2] -= 6;
  const city = { course: 'union', horizon: 'flight', technology: 0, path: Array(16).fill(0),
    levels, events: { council: 1 } };
  const window = { at: 20, until: Infinity, alternatives: scores => reserveOutcomes(scores, false) };
  const base = campaign(world);
  assert.ok(projectForecast(world, base, city, 0, window, 21).failure);
  assert.equal(projectForecast(world, base, city, 0, window, 20).failure, undefined);
  levels[2]--;
  assert.ok(projectForecast(world, base, city, 0, window, 20).failure);
});

test('Пять путей дают разные испытания, молодые помнят решение, включая отказ от вмешательства', () => {
  const titles = new Set();
  for (const path of Object.keys(ambitions)) {
    const stories = new Set();
    for (const answer of [0,1,2,3]) {
      const state = { path, scores: [60,60,60,60], choices: [...Array(6).fill(0), answer, 1] };
      const story = fateStory(state, { path: 'arms', choices: [] });
      titles.add(story[6].title);
      stories.add(story[9].story);
      assert.equal(story[6].options.length, 3);
      assert.ok(!story[9].story.includes('undefined'));
      const benefit = story[8].protection;
      const turn = settle(state, story, 0);
      assert.equal(turn.note.includes(benefit.note), answer === benefit.choice);
      assert.deepEqual(settlementOptions(state, story)[0].next, turn.next);
      const stat = benefit.resource;
      assert.equal(turn.next.scores[stat] - state.scores[stat] - story[8].options[0][1][stat],
        answer === benefit.choice ? 5 : 0);
    }
    assert.equal(stories.size, 4);
  }
  assert.equal(titles.size, 5);
});
