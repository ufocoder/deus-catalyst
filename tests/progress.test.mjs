import test from 'node:test';
import assert from 'node:assert/strict';
import { saveProgress, readProgress, report } from '../src/game/progress.ts';

test('saving preserves orbit lifetimes, planet chances and decisions', () => {
  const values = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value:{
    setItem:(k,v)=>values.set(k,v), getItem:k=>values.get(k), removeItem:k=>values.delete(k)
  }});
  const data = { screen:'game', checkpoint:{stats:{}}, stats:{}, history:[], lineage:[],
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
