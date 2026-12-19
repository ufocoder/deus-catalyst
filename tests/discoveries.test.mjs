import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld } from '../src/world.ts';
import { discoveryAt, discoveryOptions, nextDiscovery } from '../src/game/rareEvents.ts';
import { alternates, alternateRoutes, alternateEnding } from '../src/game/alternateEndings.ts';
import { readPreview } from '../src/game/preview.ts';
import { victoryMessage } from '../src/game/victory.ts';
import { planetLife } from '../src/game/planetLife.ts';
import { msg } from '../src/locales/index.ts';

const home = generateWorld(() => .5);

test('Каждый эпизод предлагает одно или два разных события, сохранение исключает повтор', () => {
  for (let episode = 1; episode <= 7; episode++) {
    const seen = new Set(), counts = new Set();
    for (let i = 0; i < 160; i++) {
      const world = { ...home, terrainSeed: i * .12, water: 1 };
      const path = Array(25).fill(0);
      if (i % 3 === 1) path[0] = 2;
      const history = [];
      const roll = turn => discoveryAt(world, episode, turn, path, history, i % 2 === 0);
      let expected = nextDiscovery(world, episode, 0);
      for (let turn = 1; turn <= 25; turn++) {
        const id = roll(turn);
        assert.equal(!!id, turn === expected);
        if (!id) continue;
        assert.equal(roll(turn), id);
        assert.ok(!history.some(h => h.encounter.id === id));
        assert.ok(world.moons.length || id !== 'shadow');
        seen.add(id);
        const options = discoveryOptions(id, [97,97,97,97,97], ['a','b','c','d','e']);
        assert.equal(options.length, 2);
        for (const o of options) {
          assert.ok(o.stat && o.label && o.note);
          assert.equal(o.gain, 3);
        }
        history.push({ encounter: { episode, id, turn, choice: 1 } });
        assert.equal(roll(turn), undefined);
        expected = nextDiscovery(world, episode, turn);
      }
      counts.add(history.length);
    }
    assert.deepEqual(counts, new Set([1, 2]));
    assert.equal(seen.size, 3, 'Эпизод ' + episode);
  }
});

test('Вид мира следует за развитием жизни, кризисами и отраслевыми решениями', () => {
  const life = (body, city, history = []) => planetLife(home, Array(25).fill(0), body, 60, history,
    undefined, undefined, city && { society: city });
  assert.equal(planetLife(home, [], [], 0, []).life, false);
  assert.equal(life([]).photosynthesis, false);
  assert.equal(life([], undefined, [{ encounter: { id: 'spectrum', choice: 0 } }]).photosynthesis, true);
  assert.equal(life(Array(18).fill(0)).scarred, true);
  const adult = Array(48).fill(0);
  assert.equal(life(adult).scarred, false);
  assert.equal(life(adult).vegetation, true);
  assert.equal(life(adult).lights, 0);
  const city = { path: [0,0,0,1], levels: [70,70,70,70,70] };
  assert.ok(life(adult, city).lights > life(adult, { ...city, damage: 12 }).lights);
  assert.equal(life(adult, city).smog, true);
  assert.equal(life(adult, { ...city, technology: 2 }).smog, false);
  assert.equal(life(adult, { ...city, horizon: 'flight' }).orbit, true);
  assert.equal(life(adult, city).orbit, false);
});

test('У альтернативных побед свои условия, тестовые ссылки и текст для публикации', () => {
  const base = { path: [], levels: [60,60,60,60,60] };
  for (const alternate of alternates) {
    const horizon = alternateRoutes[alternate];
    assert.equal(alternateEnding({ ...base, horizon }, 20), undefined);
    const preview = readPreview(new URLSearchParams('episode=7&result=' + alternate));
    assert.deepEqual(preview, { episode: 7, result: horizon, alternate });
    const text = msg.alternate[alternate];
    const share = victoryMessage({ alternate, horizon, ending: text.title, elapsed: '1 млн лет', species: 'Вид' }, 'url');
    assert.ok(share.includes(text.achievement) && share.includes(text.title));
    assert.ok(text.action && text.reason && text.caption && text.text);
  }
  assert.equal(readPreview(new URLSearchParams('episode=7&result=constructor')).result, undefined);
});
