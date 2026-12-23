import test from 'node:test';
import assert from 'node:assert/strict';
import { endingActions, resolveCityTurn } from '../src/game/cityTurn.ts';
import { projects } from '../src/game/horizons.ts';
import { founding, repair, repairs } from '../src/society.ts';
import { msg } from '../src/locales/index.ts';

function city(horizon = 'flight') {
  const society = { ...founding(70, 60, true), course: 'union', horizon, levels: [80, 80, 80, 80, 80] };
  return { society, launch: false, reserves: 2 };
}

test('Дополнительная концовка не подменяет выбор будущего, запуск ждёт завершения анимации', () => {
  const state = city();
  for (const alternate of [undefined, 'engineers']) {
    const actions = endingActions(projects.flight, alternate, ['peers', 'wardens']);
    const [launch, ...others] = actions.map(action => resolveCityTurn(state, action, 0.01));
    assert.equal(launch.city.launch, true);
    assert.equal(launch.ending, undefined);
    assert.equal(launch.record.milestone, 'decision');
    if (alternate) assert.equal(others.shift().ending.alternate, alternate);
    assert.deepEqual(others.map(t => t.ending.future), ['peers', 'wardens']);
    assert.ok(others.every(t => !t.record && !t.city && t.ending.success));
  }
  assert.equal(state.launch, false);
});

test('Ремонт расходует один резерв и применяет именно показанный прогноз', () => {
  const state = city();
  state.society.levels[3] = 51;
  const next = repair(state.society, 3);
  const action = { kind: 'repair', label: repairs[3], domain: 3, forecast: { next } };
  const turn = resolveCityTurn(state, action, 0.01);
  assert.equal(turn.city.reserves, 1);
  assert.equal(state.reserves, 2);
  assert.equal(turn.city.society, next);
  assert.deepEqual(turn.last.deltas, [0, 0, 0, next.levels[3] - 51, 0]);
  assert.ok(turn.record.text.includes(repairs[3]));
});

test('Недостижимая цель и исчерпанные резервы сохраняют причину поражения', () => {
  const state = city();
  state.society.levels[3] = 10;
  const next = repair(state.society, 3);
  const forecast = { next, failure: 'Недостаточно связи', risks: [3] };
  const failed = resolveCityTurn(state, { kind: 'repair', label: repairs[3], domain: 3, forecast }, 0.01);
  assert.equal(failed.ending.reason, forecast.failure);
  assert.deepEqual(failed.ending.lost, { society: next, incident: 'signal' });
  assert.equal(failed.city, undefined);
  const incidents = ['coalition', 'coalition', 'grounded', 'signal', 'blackout'];
  for (const [i, incident] of incidents.entries()) {
    const action = { kind: 'shortfall', label: msg.spaceView.finish, title: projects.flight.title, missing: [i] };
    const result = resolveCityTurn({ ...state, reserves: 0 }, action, 0.01);
    assert.equal(result.ending.success, false);
    assert.equal(result.ending.lost.incident, incident);
    assert.deepEqual(result.last.changes, []);
  }
});

test('Передача власти ИИ сохраняет последний ход совета и сразу завершает игру', () => {
  const state = city('machines');
  const next = { ...state.society, path: [1] };
  const step = { title: 'Совет', vote: ['isolate', 'surrender'], options: [[], ['Передать', [], 'Решено']] };
  const action = { kind: 'decision', label: 'Передать', index: 1, step, forecast: { next } };
  const turn = resolveCityTurn(state, action, 0.01, 'Города');
  assert.equal(turn.city.society, next);
  assert.equal(turn.ending.alternate, 'lastOrder');
  assert.equal(turn.record.text, 'Совет · Передать — Решено');
  assert.equal(turn.last.mode, 'Города');
});

test('При разрушении города показывается само бедствие, даже если прогноз уже отрицательный', () => {
  const state = city();
  const next = { ...state.society, levels: [80, 80, 0, 80, 80], failure: 'Город разрушен' };
  const step = { title: 'Удар', event: 'disaster', options: [['Ждать', [], '']] };
  const action = { kind: 'decision', label: 'Ждать', index: 0, step, forecast: { next, failure: next.failure, risks: [2] } };
  const turn = resolveCityTurn(state, action, 0.01, 'Планета');
  assert.equal(turn.ending.lost.incident, 'disaster');
  assert.equal(turn.record.loss, 80);
  assert.equal(turn.last.deltas[2], -80);
});
