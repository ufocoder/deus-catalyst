import test from 'node:test';
import assert from 'node:assert/strict';
import { msg } from '../src/locales/index.ts';
import { awaken, curriculum, paths } from '../src/game/mind.ts';
import { anatomyPath } from '../src/scenarios/evolution.ts';
import { channels, inheritedSense, signalOf, cognitionOf, identity, culturalLessons, memoryTurn, signalTurn, scopeTurn, thoughtTurn } from '../src/game/culture.ts';
import { meet, socialStory } from '../src/game/community.ts';
import { foundationStory, settle } from '../src/game/foundation.ts';
import { ambition, ambitions, civilizationStory, fateStory, startFate } from '../src/game/civilizations.ts';
import { cultureStrategy, livingStrategies, foundationStrategy, fateStrategies, readPreview } from '../src/game/preview.ts';
import { settlementOptions } from '../src/game/scoreRecovery.ts';
import { catalogue } from '../src/game/collection.ts';
import { victoryMessage } from '../src/game/victory.ts';

const original = awaken({ vitality: 70, ecosystem: 70, intellect: 80 }, 'arms');
const mind = { ...original, habitat: 'water', choices: Array.from(cultureStrategy, x => Number(x) - 1) };
const c = msg.culture;

test('communication depends on anatomy and medium, survives loading and changes later lessons', () => {
  const seen = new Set();
  for (const path of Object.keys(paths)) {
    const base = curriculum(path, 'earth');
    for (const habitat of ['land', 'water', 'air']) {
      const available = channels(path, habitat);
      assert.equal(new Set(available).size, 3);
      if (habitat !== 'water') assert.ok(!available.includes('electric'));
      assert.equal(available.includes('link'), path === 'network');
      available.forEach((key, i) => {
        seen.add(key);
        const state = JSON.parse(JSON.stringify({ ...mind, path, habitat }));
        state.choices[signalTurn] = i;
        assert.equal(signalOf(state), key);
        const lessons = culturalLessons(base, state);
        assert.equal(lessons[signalTurn].options[i][0], c.signals[key].label);
        assert.equal(lessons[memoryTurn].story, c.signals[key].archive);
        assert.equal(socialStory(meet(state, 0), state)[6].story, c.signals[key].problem);
      });
    }
  }
  assert.deepEqual(seen, new Set(Object.keys(c.signals)));
});

test('each form of cognition has a distinct loss, earlier teaching changes recovery', () => {
  const seen = new Set();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const m = structuredClone(mind);
    m.choices[scopeTurn] = i;
    m.choices[thoughtTurn] = j;
    const type = cognitionOf(m);
    seen.add(type);
    const community = meet(m, 0);
    m.choices[memoryTurn] = 0;
    const loss = socialStory(community, m)[10];
    assert.equal(loss.story, c.minds[type].loss);
    m.choices[memoryTurn] = 1;
    assert.equal(loss.options[0][1][3] - socialStory(community, m)[10].options[0][1][3], 5);
  }
  assert.deepEqual(seen, new Set(Object.keys(c.minds)));
});

const story = foundationStory('water', mind);
test('old saves keep their original lessons and settlement choices', () => {
  const lessons = curriculum(original.path, 'earth');
  const legacy = { ...original, choices: mind.choices };
  assert.deepEqual(identity(legacy), []);
  assert.equal(culturalLessons(lessons, legacy), lessons);
  assert.equal(civilizationStory(story, legacy, { choices: [1, 0] }), story);
});

test('all six paths are playable and every living ending can be won without machines', () => {
  const seen = new Set();
  for (const [path, keys] of Object.entries({ ...livingStrategies, engineer: foundationStrategy })) {
    let state = { scores: [40,40,40,40], choices: [] };
    for (const key of keys) {
      const turn = settle(state, civilizationStory(story, mind, state), Number(key) - 1);
      assert.equal(turn.failure, undefined, path + ' turn ' + state.choices.length);
      state = turn.next;
    }
    assert.equal(state.way, path);
    assert.equal(state.choices.length, civilizationStory(story, mind, state).length);
    if (path === 'engineer') continue;
    for (const [i, id] of ambitions[path].entries()) {
      const strategy = fateStrategies[i];
      let fate = startFate(state, path, mind);
      const opening = settlementOptions(fate, fateStory(fate, mind), Infinity, mind);
      assert.equal(opening.length, ambitions[path].length);
      assert.equal(opening[i].label, c.destinies[id].label);
      assert.equal(opening[i].failure, undefined);
      for (const key of strategy) {
        const steps = fateStory(fate, mind);
        if (fate.choices.length === steps.length - 1)
          assert.ok(settlementOptions(fate, steps)[3].failure);
        const turn = settle(fate, steps, Number(key) - 1);
        assert.equal(turn.failure, undefined, path + ' ' + id + ' turn ' + fate.choices.length);
        fate = turn.next;
      }
      assert.equal(fate.choices.length, fateStory(fate, mind).length);
      assert.equal(ambition(fate), id);
      assert.equal(fateStory(fate, mind)[5].story, c.crises[id].story);
      assert.equal(catalogue.endings.filter(([key]) => key === id).length, 1);
      const query = new URLSearchParams('episode=7&result=nature-' + id);
      assert.deepEqual(readPreview(query), {});
      query.set('debug', '1');
      assert.equal(readPreview(query).destiny, id);
      const message = victoryMessage({ destiny: id, horizon: 'flight', species: 'Тест', elapsed: '1' }, 'url');
      assert.ok(message.includes(c.destinies[id].achievement));
      seen.add(id);
    }
  }
  assert.deepEqual(seen, new Set(Object.keys(c.destinies)));
});

test('Чувства из третьего эпизода открывают подходящий сигнал и помогают его освоить', () => {
  const base = curriculum('arms', 'rocky');
  for (const [i, key] of ['light', 'chemical', 'wave'].entries()) {
    const history = Array(33).fill(-1);
    history[32] = i;
    const sense = inheritedSense(anatomyPath(history));
    assert.equal(sense, key);
    for (const habitat of ['land', 'water', 'air']) {
      const current = { ...mind, sense, habitat, choices: [...mind.choices] };
      const options = channels(current.path, habitat, sense);
      assert.equal(new Set(options).size, 3);
      const response = options.indexOf(key);
      const lesson = culturalLessons(base, current)[signalTurn];
      assert.deepEqual(lesson.legacy, { response, note: c.sensitivity[key] });
      current.choices[signalTurn] = response;
      assert.equal(signalOf(JSON.parse(JSON.stringify(current))), key);
      const reference = culturalLessons(base, { ...mind, habitat: key === 'light' ? 'water' : 'land' });
      const plain = reference[signalTurn].options.find(([label]) => label === c.signals[key].label);
      assert.equal(lesson.options[response][1][1], plain[1][1] + 3);
      assert.equal(culturalLessons(base, current)[memoryTurn].story, c.signals[key].archive);
    }
  }
  assert.equal(inheritedSense(Array(13).fill(-1)), undefined);
  assert.equal(culturalLessons(base, mind)[signalTurn].legacy, undefined);
});

test('Выбор ковчега не тратит ход на ожидание, а слои оболочки защищают при вспышке', () => {
  const start = { path: 'bio', scores: [60,60,60,60], choices: [] };
  const launch = settle(start, fateStory(start, mind), 3);
  assert.equal(ambition(launch.next), 'arks');
  assert.equal(launch.label, c.destinies.arks.label);
  assert.deepEqual(launch.next.scores, [68,56,60,62]);
  const protectedArk = { ...start, choices: [3,1,0,0,1] };
  const story = fateStory(protectedArk, mind);
  const flare = settle(protectedArk, story, 0);
  const unprotected = settle({ ...protectedArk, choices: [3,0,0,0,1] }, story, 0);
  assert.ok(flare.note.includes(msg.arks.layers));
  assert.equal(flare.next.scores[1] - unprotected.next.scores[1], 5);
  assert.equal(settle(protectedArk, story, 3).label, msg.actions.wait);
});

test('Дети звёзд доступны только на биологическом пути и сохраняют выбор после загрузки', () => {
  const paths = Object.keys(ambitions).filter(path => ambitions[path].includes('starborn'));
  assert.deepEqual(paths, ['bio']);
  const start = { path: 'bio', scores: [60,60,60,60], choices: [] };
  const opening = settlementOptions(start, fateStory(start, mind), Infinity, mind);
  assert.equal(opening[3].label, c.destinies.arks.label);
  const saved = JSON.parse(JSON.stringify(opening[4].next));
  assert.equal(ambition(saved), 'starborn');
  assert.equal(fateStory(saved, mind)[1].story, c.destinies.starborn.story);
  const puncture = { ...saved, choices: [4,1,0,0,1] };
  const story = fateStory(puncture, mind);
  assert.ok(settle(puncture, story, 0).note.includes(msg.starborn.layers));
  assert.equal(story[10].title, msg.starborn.sails.title);
});
