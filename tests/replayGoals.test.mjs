import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogue, visibleCatalogue, includeVisitedWays, readGoal, pendingGoal, saveGoal } from '../src/game/collection.ts';
import { collectionIcon } from '../src/ui/collectionIcons.ts';
import { approaches } from '../src/game/civilizations.ts';
import { clearGameData } from '../src/privacy.ts';

test('paths stay hidden until episode VI and survive migration from archived worlds', () => {
  const found = new Set(['governments.league']);
  assert.deepEqual(visibleCatalogue(found).ways, []);
  includeVisitedWays(found, [{way:'bio'}, {way:'bio'}, {}, {way:'missing'}]);
  assert.deepEqual([...found],['governments.league','ways.bio']);
  const paths=visibleCatalogue(found).ways.map(([id])=>id);
  assert.deepEqual(new Set(paths),new Set(approaches.flat()));
  assert.equal(new Set(paths.map(id=>collectionIcon('ways',id))).size,6);
  assert.deepEqual(visibleCatalogue(new Set(['events.seal'])).ways,catalogue.ways);
});

test('only visible, undiscovered entries can be goals', () => {
  const items = new Set(['events.shadow']);
  assert.equal(pendingGoal('events.shadow',items),undefined);
  assert.equal(pendingGoal('endings.flight',items),undefined);
  assert.equal(pendingGoal('events.unknown',items),undefined);
  assert.equal(pendingGoal('events.spectrum',items),'events.spectrum');
});

test('goals persist, stop after discovery and clear with other game data', t => {
  const data = new Map();
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  t.after(()=>original ? Object.defineProperty(globalThis,'localStorage',original) : delete globalThis.localStorage);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(key,value)=>data.set(key,value),getItem:key=>data.get(key),removeItem:key=>data.delete(key)
  }});
  const found = new Set(['endings.flight']);
  assert.ok(saveGoal('ways.info'));
  assert.equal(readGoal(found),'ways.info');
  assert.equal(readGoal(new Set([...found,'ways.info'])),undefined);
  assert.ok(saveGoal());
  assert.equal(readGoal(found),undefined);
  saveGoal('ways.bio');
  clearGameData();
  assert.equal(readGoal(found),undefined);
});
