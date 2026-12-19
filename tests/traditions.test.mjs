import assert from 'node:assert/strict';
import test from 'node:test';
import { epilogue, legacyEnding } from '../src/game/civilizationLegacy.ts';
import { firstSettlement, foundationStory, settle } from '../src/game/foundation.ts';
import { foundationStrategy } from '../src/game/preview.ts';
import { settlementOptions } from '../src/game/scoreRecovery.ts';
import { projects, routes } from '../src/game/horizons.ts';
import { msg } from '../src/locales/index.ts';

const mind = { scores: [50, 50, 50, 50], singers: 0, weavers: 0, path: 'arms' };

test('Восемь направлений развития дают разные ремёсла и школы с доступным финалом', () => {
  const questions = new Set();
  for (const [path, form] of [
    ['water', msg.forms.jellyfish], ['land', msg.forms.star], ['network', msg.forms.bubbles],
    ['sky', msg.forms.glider], ['water'], ['land'], ['arms'], ['swarm'],
  ]) {
    const people = { ...mind, path };
    const story = foundationStory('water', people, undefined, form);
    for (const i of [2,13]) {
      const step = story[i];
      questions.add(step.question);
      assert.ok(step.story && step.question.endsWith('?'));
      assert.equal(new Set(step.options.map(([label]) => label)).size, 3);
      assert.ok(step.options.every(([label, , outcome]) => label && outcome));
    }
    let state = firstSettlement(people);
    for (const key of foundationStrategy) {
      const turn = settle(state, story, Number(key) - 1);
      assert.equal(turn.failure, undefined);
      state = turn.next;
    }
    assert.equal(state.choices.length, story.length);
  }
  assert.equal(questions.size, 16);
});

test('Выбор общего обучения влияет на доверие к школе и прогноз хода', () => {
  const story = foundationStory('water', mind);
  const state = { scores: [60,60,60,60], choices: Array(13).fill(1) };
  const shared = structuredClone(state);
  shared.choices[2] = 0;
  const bonus = settle(shared, story, 1);
  assert.equal(bonus.next.scores[3] - settle(state, story, 1).next.scores[3], 4);
  assert.ok(bonus.note.includes(msg.speciesTraditions.shared));
  assert.deepEqual(settlementOptions(shared, story)[1].next, bonus.next);
});

test('Эпилог отражает историю вида, форму правления и действительный исход проекта', () => {
  const state = { charter: { kind: 'symbiosis' }, choices: [0] };
  for (const route of routes.flat()) {
    const ending = legacyEnding(state, route)?.text ?? projects[route].ending;
    const text = epilogue(mind, state, ending);
    assert.ok(text.includes(msg.epilogue.origins.arms));
    const trained = epilogue(mind, { ...state, choices: [1, 1, 0] }, ending);
    assert.ok(trained.startsWith(msg.epilogue.mentors.arms));
    assert.ok(text.includes(msg.epilogue.society.symbiosis));
    assert.ok(text.endsWith(ending));
    assert.notEqual(text, epilogue({ ...mind, path: 'sky' }, state, ending));
    assert.notEqual(text, epilogue(mind, { ...state, charter: { kind: 'vote' } }, ending));
    assert.equal(epilogue(undefined, undefined, ending), ending);
  }
});
