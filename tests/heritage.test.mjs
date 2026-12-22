import test from 'node:test';
import assert from 'node:assert/strict';
import { msg } from '../src/locales/index.ts';
import { generateWorld, systemAt } from '../src/world.ts';
import { mindPath } from '../src/game/mind.ts';
import { isolated, neighbourFate } from '../src/game/neighbours.ts';
import { societyEvent, pastEvent, possibleFutures, futures } from '../src/game/heritage.ts';
import { nextEncounter, heritageTurn, discoveryOptions } from '../src/game/rareEvents.ts';
import { readPreview } from '../src/game/preview.ts';
import { catalogue } from '../src/game/collection.ts';
import { victoryMessage } from '../src/game/victory.ts';
import { routes, projects } from '../src/game/horizons.ts';

const world = {
  ...systemAt(
    generateWorld(() => 0.5),
    77,
  ),
  kind: 'rocky',
  water: 1,
  gravity: 8,
};
const body = Array(53).fill(0);
const worlds = Array.from({ length: 60 }, (_, terrainSeed) => ({ ...world, terrainSeed }));

test('Встреча общества зависит от строения и среды конкретного вида', () => {
  function encounter(initial, niche, movement) {
    const path = [...initial, ...body.slice(4)];
    path[27] = niche;
    path[28] = movement;
    return societyEvent(world, path, mindPath(world, path));
  }
  assert.equal(encounter([1, 1, 1, 0], 0, 0), 'manyHands');
  assert.equal(encounter([0, 0, 0, 0], 2, 0), 'ownTrail');
  assert.equal(encounter([0, 0, 0, 0], 1, 0), 'windHomes');
  assert.equal(encounter([0, 0, 0, 0], 2, 3), 'stoneArt');
  assert.equal(encounter([0, 0, 0, 0], 3, 4), 'stoneArt');
  assert.equal(encounter([1, 0, 1, 2], 0, 0), 'privateMind');
  assert.equal(encounter([0, 0, 0, 0], 0, 0), 'split');
});

test('Возвращаются лишь знакомые виды, а смена предка оставляет собственный след', () => {
  const mind = { singers: 12, weavers: 1 };
  const friends = { known: new Set(['singers', 'weavers']), singers: 3, weavers: 0 };
  const home = worlds.find((w) => !isolated(w));
  const memory = (relations, changed = false) => pastEvent(home, body, mind, relations, changed);
  assert.equal(memory(friends).id, 'allyReturns');
  assert.equal(memory(friends).name, msg.species.singers);
  assert.equal(memory(friends, true).id, 'remains');
  assert.notEqual(memory({ ...friends, known: new Set() }).id, 'allyReturns');
  assert.notEqual(memory({ ...friends, singers: -1 }).id, 'allyReturns');
  const remote = worlds.find(isolated);
  const old = body.slice();
  old[17] = 1;
  const lost = neighbourFate(remote, old).lost;
  assert.ok(lost);
  const found = pastEvent(remote, old, { ...mind, isolated: true }, friends, false);
  assert.equal(found.id, 'refound');
  assert.equal(found.other, lost);
  assert.equal(found.name, msg.species[lost]);
  const neutral = { ...mind, singers: 0 };
  assert.deepEqual(
    new Set(worlds.map((w) => pastEvent(w, body, neutral, friends, false).id)),
    new Set(['birthplace', 'fossil']),
  );
  assert.equal(pastEvent({ ...home, kind: 'giant' }, body, neutral, friends, false).id, 'birthplace');
});

test('Прогноз останавливается перед встречей, когда направление проекта уже известно', () => {
  for (const [episode, living] of [
    [5, false],
    [6, false],
    [7, true],
    [7, false],
  ]) {
    const turn = heritageTurn(episode, living);
    for (const w of worlds) {
      assert.equal(nextEncounter(w, episode, turn - 1, living), turn);
      assert.ok(nextEncounter(w, episode, turn, living) > turn);
    }
  }
  for (const route of routes.flat()) {
    const length = (route === 'flight' ? 13 : 10) + projects[route].stages.length;
    assert.ok(heritageTurn(7) < length + 4 + 2);
  }
  for (const [id, copy] of Object.entries(msg.rare)) {
    if (!copy.caption) continue;
    const living = id === 'oldSun';
    const options = discoveryOptions(id, [98, 99, 99, 98], ['a', 'b', 'c', 'd'], true, living);
    assert.equal(options.length, 2);
    for (const option of options) assert.ok(option.stat && option.gain <= 2 && option.gain > 0);
  }
});

test('Пять финалов зависят от записанных решений, открываются в коллекции и попадают в карточку', () => {
  const entry = (id, choice) => ({ encounter: { id, choice } });
  assert.deepEqual(possibleFutures([]), []);
  assert.deepEqual(possibleFutures([entry('allyReturns', 1)]), []);
  assert.deepEqual(possibleFutures([entry('allyReturns', 0), entry('oldSun', 0)]), ['peers', 'dawn']);
  assert.deepEqual(possibleFutures([entry('refound', 0), entry('oldSun', 1)]), ['wardens']);
  assert.deepEqual(possibleFutures([entry('fossil', 0), entry('orbitalView', 0)], 'flight'), ['dawn', 'rewild']);
  assert.deepEqual(possibleFutures([entry('birthplace', 0), entry('deepSignal', 1)], 'contact'), [
    'wardens',
    'observers',
  ]);
  assert.deepEqual(possibleFutures([entry('remains', 0), entry('orbitalView', 1)], 'machines'), [
    'dawn',
    'observers',
  ]);
  for (const id of futures) {
    const preview = readPreview(new URLSearchParams('debug=1&episode=7&result=' + id));
    assert.equal(preview.future, id);
    assert.equal(catalogue.endings.filter(([key]) => key === id).length, 1);
    const message = victoryMessage({ future: id, horizon: preview.result, species: 'Вид', elapsed: '1' }, '');
    assert.ok(message.includes(msg.futures[id].achievement));
  }
});
