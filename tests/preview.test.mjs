import test from 'node:test';
import assert from 'node:assert/strict';
import { settle, firstSettlement, foundationStory } from '../src/game/foundation.ts';
import { legacyEnding } from '../src/game/civilizationLegacy.ts';
import { meet, organize, socialStory } from '../src/game/community.ts';
import { communityStrategy, debugEnabled, foundationStrategy, mindStrategy, readPreview, previewVictory } from '../src/game/preview.ts';
import { alternateEnding, alternateRoutes } from '../src/game/alternateEndings.ts';
import { routes, projects } from '../src/game/horizons.ts';
import { cellStrategy, creatureStrategy } from '../src/game/flightCheck.ts';
import { anatomyPath } from '../src/scenarios/evolution.ts';
import { awaken, curriculum, learn, mindPath } from '../src/game/mind.ts';
import { isolated } from '../src/game/neighbours.ts';
import { generateWorld, systemAt } from '../src/world.ts';
import { readiness } from '../src/society.ts';

test('Для тестового меню и прямых ссылок на эпизоды нужен debug=1', () => {
  for (const flag of ['', 'debug', 'debug=0', 'debug=true', 'debug=01']) {
    const params = new URLSearchParams('episode=7&result=flight&' + flag);
    assert.equal(debugEnabled(params), false);
    assert.deepEqual(readPreview(params), {});
  }
  const menu = new URLSearchParams('debug=1');
  assert.ok(debugEnabled(menu));
  assert.equal(readPreview(menu).episode, undefined);
});

test('Тестовое меню открывает завершения первых шести эпизодов и победы седьмого', () => {
  const read = query => readPreview(new URLSearchParams('debug=1&' + query));
  for (const episode of [1, 2, 3, 4, 5, 6]) {
    assert.deepEqual(read('episode=' + episode + '&result=complete'), { episode, result: 'complete' });
    assert.equal(read('episode=' + episode + '&result=unknown').result, undefined);
  }
  for (const result of routes.flat()) {
    assert.deepEqual(read('episode=7&result=' + result), { episode: 7, result });
    assert.deepEqual(read('episode=6&result=' + result), { episode: 7, result });
    assert.deepEqual(read('episode=5&result=' + result), { episode: 7, result });
  }
  for (const query of ['episode=7', 'episode=7&result=unknown', 'episode=7&result=complete'])
    assert.deepEqual(read(query), { episode: 7, result: undefined });
  for (const query of ['', 'result=complete', 'result=flight', 'episode=8&result=complete'])
    assert.deepEqual(read(query), { episode: undefined, result: undefined });
});

test('Каждая тестовая победа достижима после любого события четвёртого эпизода', () => {
  const home = generateWorld(() => 0.5);
  const world = systemAt(home, 77);
  const biology = anatomyPath(Array.from(cellStrategy + creatureStrategy, key => Number(key) - 1));
  const stats = { intellect: 100, ecosystem: 84, vitality: 72 };
  for (const disaster of [0, 1, 2]) {
    for (const visitors of [false, true]) {
      let mind = { ...awaken(stats, mindPath(home, biology)), isolated: isolated(home) };
      const lessons = curriculum(mind.path, home.kind, mind.isolated, true, { disaster, visitors });
      for (const [i, step] of lessons.entries()) {
        const turn = learn(mind, step, Number(mindStrategy[i]) - 1, i === lessons.length - 1);
        assert.equal(turn.failure, undefined);
        mind = turn.next;
      }
      let social = meet(mind, home.terrainSeed & 3);
      for (const key of communityStrategy) {
        const turn = organize(social, socialStory(social, mind), Number(key) - 1);
        assert.equal(turn.failure, undefined);
        social = turn.next;
      }
      let settlement = firstSettlement(mind, social);
      const story = foundationStory('water', mind, settlement.charter);
      for (const key of foundationStrategy) {
        const turn = settle(settlement, story, Number(key) - 1);
        assert.equal(turn.failure, undefined);
        settlement = turn.next;
      }
      const order = previewVictory(world, stats, biology, mind, 'machines', settlement, 'lastOrder');
      assert.equal(order.society.path.length, projects.machines.stages.length + 11);
      assert.equal(order.society.path.at(-1), 2);
      assert.ok(order.entries.at(-1).text.includes('Последний приказ'));
      for (const route of routes.flat()) {
        const { society, entries } = previewVictory(world, stats, biology, mind, route, settlement);
        assert.equal(society.horizon, route);
        const variant = alternateEnding(society, stats.ecosystem, settlement);
        if (route === 'contact') assert.equal(variant, undefined);
        else assert.equal(alternateRoutes[variant], route);
        assert.deepEqual(readiness(society.levels, projects[route].goals), []);
        assert.ok(entries.at(-1).text.includes(legacyEnding(settlement, route)?.action ?? projects[route].action));
        assert.doesNotMatch(entries.map(e => e.text).join(' '), /undefined/);
      }
    }
  }
});
