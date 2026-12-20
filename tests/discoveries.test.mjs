import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld } from '../src/world.ts';
import { discoveryAt, discoveryOptions, nextDiscovery, discoveryLegacy, inheritedScores, isContinuation } from '../src/game/rareEvents.ts';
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
  assert.equal(life(adult, { ...city, beacons: true }).orbit, true);
});

test('У альтернативных побед свои условия, тестовые ссылки и текст для публикации', () => {
  const base = { path: [], levels: [60,60,60,60,60] };
  for (const alternate of alternates) {
    const horizon = alternateRoutes[alternate];
    assert.equal(alternateEnding({ ...base, horizon }, 20), undefined);
    const preview = readPreview(new URLSearchParams('debug=1&episode=7&result=' + alternate));
    assert.deepEqual(preview, { episode: 7, result: horizon, alternate });
    const text = msg.alternate[alternate];
    const share = victoryMessage({ alternate, horizon, ending: text.title, elapsed: '1 млн лет', species: 'Вид' }, 'url');
    assert.ok(share.includes(text.achievement) && share.includes(text.title));
    assert.ok(text.action && text.reason && text.caption && text.text);
  }
  assert.equal(readPreview(new URLSearchParams('debug=1&episode=7&result=constructor')).result, undefined);
});

test('Отложенные решения вернутся один раз, а наследие зависит от второго выбора', () => {
  const scores = [40,40,40,40,40];
  const labels = ['a','b','c','d','e'];
  for (let episode = 1; episode <= 7; episode++) {
    const turn = nextDiscovery(home, episode, 0);
    const world = Array.from({ length: 100 }, (_, terrainSeed) => ({ ...home, terrainSeed }))
      .find(w => Number.isFinite(nextDiscovery(w, episode, turn)));
    const later = nextDiscovery(world, episode, turn);
    const id = discoveryAt(world, episode, turn, [], [], false);
    assert.equal(discoveryOptions(id, scores, labels).length, 2);
    const defer = discoveryOptions(id, scores, labels, true)[2];
    assert.ok(defer.deferred && defer.note && !defer.gain);
    const history = JSON.parse(JSON.stringify([{ encounter: { id, episode, turn, choice: 2 } }]));
    assert.equal(discoveryAt(world, episode, turn, [], history, false), undefined);
    const sequel = discoveryAt(world, episode, later, [], history, false);
    assert.ok(isContinuation(sequel));
    assert.ok(!isContinuation(discoveryAt(world, episode, later, [], [{ encounter: { id, episode, turn, choice: 1 } }], false)));
    const options = discoveryOptions(sequel, scores, labels);
    assert.equal(options.length, 2);
    for (const [choice, option] of options.entries()) {
      assert.equal(option.gain, episode === 7 ? 10 : 6);
      const journal = [...history, { encounter: { id: sequel, episode, turn: later, choice } }];
      assert.equal(discoveryAt(world, episode, later, [], journal, false), undefined);
      if (episode === 7) {
        const contact = { horizon: 'contact' };
        assert.equal(alternateEnding(contact, 40, undefined, journal), choice === 0 ? 'network' : undefined);
        assert.equal(alternateEnding(contact, 40, undefined, history), undefined);
      } else {
        const next = episode + 1;
        const bonus = discoveryLegacy(journal, next);
        assert.equal(bonus.note, option.legacy);
        assert.equal(discoveryLegacy(history, next), undefined);
        const inherited = inheritedScores(scores, journal, next);
        assert.equal(inherited[bonus.index], 44);
        assert.equal(inherited.filter(v => v !== 40).length, 1);
        assert.equal(inheritedScores(Array(5).fill(99), journal, next)[bonus.index], 100);
        assert.equal(scores[bonus.index], 40);
      }
    }
  }
});
