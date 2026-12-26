import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'vite';

// Use Solid's reactive browser runtime. The server runtime freezes computed turns.
const [{ output }] = await build({
  configFile: false, logLevel: 'silent',
  build: {
    write: false, minify: false,
    lib: { entry: 'tests/momentRunner.ts', formats: ['es'] },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
globalThis.document = { documentElement: { lang: "ru" } };
const { catalogue, visit } = await import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'));
import { planetForms, testPlanets } from '../src/testing/routes.ts';
globalThis.window = { scrollTo() {}, addEventListener() {}, removeEventListener() {} };
globalThis.cancelAnimationFrame = () => {};
const route = planetForms(testPlanets()[0])[0];
const config = { route, way: 'engineer', project: 'flight' };

test('Переходы к событиям и испытаниям повторяют доступные ходы всех эпизодов', () => {
  const games = [];
  for (let episode = 1; episode <= 7; episode++) {
    const list = catalogue({ ...config, episode });
    const steps = list.filter(e => e.moment.id === 'step');
    assert.ok(steps.length > 10);
    for (const entry of [steps.at(-1), ...list.filter(e => e.moment.id !== 'step')]) {
      const result = visit(entry);
      assert.equal(result.goal, undefined);
      assert.equal(result.failure, null);
      assert.equal(result.active, entry.moment.id.replace(/^rare-/, ''));
      if (entry.moment.kind === 'mini') games.push(entry.moment.id);
      if (entry.moment.id === 'answer') assert.equal(result.call.rhythm, '010');
    }
  }
  assert.deepEqual(games, ['membrane', 'colony', 'senses', 'rescue', 'lesson', 'call', 'meeting', 'answer', 'reserve']);
});

test('Выбранная цель меняет события финала, недоступная встреча отклоняется', () => {
  const options = { ...config, episode: 7, way: 'nomad' };
  const crisis = ambition => catalogue({ ...options, ambition }).find(e => e.moment.turn === 5 && e.moment.id === 'step');
  const first = crisis(0), second = crisis(1);
  assert.notEqual(first.moment.label, second.moment.label);
  assert.equal(visit(second).screen, 'civilization');
  assert.throws(() => visit({ ...first, moment: second.moment }), /недоступно/);
});
