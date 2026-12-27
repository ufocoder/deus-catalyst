import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld } from '../src/world.ts';
import { affinity, aftermath, branches, cellLegacy, climate, climates } from '../src/game/livingWorlds.ts';
import { encounterAt, encounterOptions, nextRewardWindow } from '../src/game/encounterPlan.ts';
import { discoveryAt, rewardedScores } from '../src/game/rareEvents.ts';
import { readVisits, saveVisit } from '../src/game/worldArchive.ts';
import { clearGameData } from '../src/privacy.ts';

const world = generateWorld(() => .5);
const entry = (episode, turn, id, choice) => ({ text: '', encounter: { episode, turn, id, choice } });

test('World traits recur after reload and rewards match the forecast in every chapter', () => {
  let seed = 1817;
  const found = new Set();
  for (let i = 0; i < 300; i++) {
    const w = generateWorld(() => (seed = seed * 16807 % 2147483647) / 2147483647);
    for (const body of w.candidates) {
      const home = { ...w, ...body };
      assert.equal(climate(home), climate(JSON.parse(JSON.stringify(home))));
      found.add(climate(home));
    }
  }
  assert.deepEqual(found, new Set(climates));
  for (const type of climates) for (const inherited of [undefined,0,1,2]) {
    for (const episode of [1,2,3,4,5,6,7]) {
      const plan = { world, episode, climate: type, inherited, living: false };
      const turn = [0,7,7,9,5,3,5,6][episode];
      const id = encounterAt(plan, turn, [], []);
      const scores = [50,50,50,50,50];
      const options = encounterOptions(plan, turn, id, scores, []);
      const extra = episode >= 3 && inherited !== undefined ? 2 : 1;
      assert.equal(options[0].gain + options[1].gain, 10 + extra);
      const window = nextRewardWindow(plan, turn - 1, []);
      assert.deepEqual(window.alternatives(scores, []), options.map(o => rewardedScores(scores, o)));
      assert.ok(encounterOptions(plan, turn, id, scores.map(() => 99), []).slice(0,2).every(o => o.gain === 1));
      if (episode === 7) {
        const path = { ...plan, living: true };
        const memory = encounterOptions(path, 7, 'oldSun', scores.slice(0,4), []);
        assert.equal(memory[0].gain + memory[1].gain, 6 + extra);
      }
    }
  }
});

test('The partner decision persists without inventing symbiosis on old saves', () => {
  const cells = Array(25).fill(0);
  assert.equal(cellLegacy(false, cells), undefined);
  assert.equal(cellLegacy(true, []), undefined);
  for (const choice of [0,1,2]) {
    cells[8] = choice;
    assert.equal(cellLegacy(true, cells), choice);
    for (let ep = 3; ep <= 7; ep++) assert.ok(affinity('spin', ep, choice, false).memory);
  }
});

test('Three rare chains yield six follow-ups and twelve distinct endings to the stories', () => {
  const outcomes = new Set();
  for (const [opening, pair] of Object.entries(branches)) {
    const history = [entry(2, 7, 'parasite', 0)];
    const home = Array.from({ length: 300 }, (_, terrainSeed) => ({
      ...world, terrainSeed, kind: opening === 'brine' ? 'icy' : 'rocky',
      moons: opening === 'fragments' ? [{}] : [],
    })).find(w => discoveryAt(w, 3, 9, [], history, false) === opening);
    assert.ok(home);
    assert.notEqual(discoveryAt(home, 3, 9, [], [], false), opening);
    for (const [choice, next] of pair.entries()) {
      const mid = [...history, entry(3, 9, opening, choice)];
      assert.equal(discoveryAt(home, 3, 9, [], mid, false), undefined);
      assert.equal(discoveryAt(home, 5, 3, [], mid, false), next);
      assert.equal(aftermath(mid), undefined);
      for (const answer of [0,1]) {
        const end = [...mid, entry(5, 3, next, answer)];
        assert.equal(discoveryAt(home, 5, 3, [], end, false), undefined);
        outcomes.add(aftermath(JSON.parse(JSON.stringify(end))));
      }
    }
  }
  assert.equal(outcomes.size, 12);
  assert.ok(!outcomes.has(undefined));
});

test('Archive preserves alternate outcomes and follows the game data reset', () => {
  const data = new Map();
  const storage = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k),removeItem:k=>data.delete(k),
  }});
  try {
    const v = { key:'a', seed:1, type:'spin', name:'A', events:[], responses:[] };
    for (const ending of [undefined,'flight','flight',undefined,'contact']) assert.ok(saveVisit({...v, ending}));
    assert.deepEqual(readVisits().map(r => r.ending), ['contact','flight']);
    for (let i = 0; i < 65; i++) saveVisit({ ...v, key:String(i), type:'young' });
    assert.ok(readVisits().some(r => r.type === 'spin'));
    clearGameData();
    assert.deepEqual(readVisits(), []);
  } finally {
    if (storage) Object.defineProperty(globalThis,'localStorage',storage);
    else delete globalThis.localStorage;
  }
});
