import test from 'node:test';
import assert from 'node:assert/strict';
import { saveProgress, readProgress, report } from '../src/game/progress.ts';

test('saving preserves orbit lifetimes, planet chances and decisions', () => {
  const values = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value:{
    setItem:(k,v)=>values.set(k,v), getItem:k=>values.get(k), removeItem:k=>values.delete(k)
  }});
  const data = { screen:'game', episode:1, splitBiology:true, checkpoint:{number:1, stats:{}}, stats:{}, history:[], lineage:[],
    age:12, decisions:[0,-1], biology:[], origin:{star:{}, end:Infinity, forecast:{planets:new Map([[2,55]])}} };
  assert.ok(saveProgress(data));
  assert.deepEqual(readProgress(), data);
  saveProgress();
  assert.equal(readProgress(), undefined);
  delete globalThis.localStorage;
});

test('turn summary only includes changed values', () => {
  assert.deepEqual(report('a','b',1,['x','y'],[1,2],[1,0]).changes,['y 2 → 0']);
});

test('Старые сохранения сохраняют порядок решений и получают новые номера поздних эпизодов', () => {
  let stored;
  globalThis.localStorage = { setItem: (_, v) => { stored = v; }, getItem: () => stored };
  try {
    for (const [number, screen, expected] of [[1,'legacy',1],[2,'game',2],[3,'mind',4],[4,'civilization',5]]) {
      const data = { screen, goal: number, episode: number === 1 ? 1 : 2, checkpoint: { number, stats: {} },
        stats: {}, history: [], lineage: [], age: 12, decisions: [], biology: number === 1 ? [] : [0,1,1],
        origin: { star: {}, forecast: { planets: new Map() } } };
      saveProgress(data);
      const loaded = readProgress();
      assert.equal(loaded.splitBiology, number === 1);
      assert.equal(loaded.checkpoint.number, expected);
      assert.equal(loaded.goal, expected);
      assert.deepEqual(loaded.biology, data.biology);
      saveProgress(loaded);
      assert.deepEqual(readProgress(), loaded);
    }
  } finally { delete globalThis.localStorage; }
});
