import test from 'node:test';
import assert from 'node:assert/strict';
import { development, epoch, news, peoples } from '../src/game/neighbourWorld.ts';
import { neighbourSettlements } from '../src/game/planetLife.ts';
import { neighbourProgress } from '../src/game/neighbours.ts';
import { socialStory } from '../src/game/community.ts';
import { foundationStory, firstSettlement, settle } from '../src/game/foundation.ts';
import { civilizationStory } from '../src/game/civilizations.ts';
import { strategicRisk } from '../src/game/warnings.ts';

const home = { terrainSeed: 27, slot: 1 };
const known = new Set(['singers', 'weavers']);
const mind = { path: 'arms', habitat: 'water', singers: -5, weavers: 12, scores: [60,60,60,60],
  choices: Array(25).fill(0), peoples: peoples(home, known) };

test('only known peoples develop, independently of trust and reloads', () => {
  const saved = JSON.parse(JSON.stringify(mind));
  assert.deepEqual(saved.peoples, peoples(home, known));
  assert.notDeepEqual(saved.peoples, peoples({ ...home, slot: 2 }, known));
  assert.equal(peoples(home, new Set()).length, 0);
  assert.deepEqual(neighbourSettlements({ ...mind, isolated: true }, 16, 16), []);
  for (const p of saved.peoples) {
    assert.equal(development(p, p.discovery - 1), undefined);
    for (const date of [p.discovery, p.camp, p.city, p.future]) {
      assert.ok(news(saved, date).includes(development(p, date).story));
    }
    for (let age = 25; age <= 68; age++) {
      const args = [Math.min(age - 25, 16), age >= 41 ? Math.min(age - 41, 16) : undefined,
        age >= 57 ? age - 57 : undefined];
      assert.equal(epoch(saved, ...args), age);
      for (const trust of [-12, 12]) {
        const sites = neighbourSettlements({ ...saved, [p.id]: trust }, args[0], args[1], undefined, args[2]);
        assert.equal(sites.find(s => s.id === p.id)?.stage, development(p, age).stage);
      }
    }
    const story = neighbourProgress(saved, p.id, [], { way: 'eco', choices: Array(16).fill(0) }, undefined, 11);
    assert.ok(story.includes(development(p, 68).story));
  }
});

test('barter goods match the habitat, including a restored world without a saved habitat', () => {
  const state = { choices: Array(8).fill(0), scores: mind.scores, crisis: 0 };
  const local = { ...mind, peoples: [] };
  for (const [habitat, item, food] of [
    ['water', 'раковины', 'водоросли'], ['air', 'волокна', 'семена'], ['land', 'топоры', 'плоды'],
  ]) {
    const step = socialStory(state, { ...local, habitat })[8];
    assert.ok(step.story.includes(item) && step.story.includes(food));
    assert.equal(step.story.includes('топоры'), habitat === 'land');
    assert.equal(socialStory(state, { ...local, habitat: undefined }, habitat)[8].story, step.story);
  }
});

test('only the story about goods shows barter, even after agreeing to trade', () => {
  const state = { choices: Array(8).fill(0), scores: mind.scores, crisis: 0 };
  const local = { ...mind, peoples: [] };
  assert.equal(socialStory(state, local)[8].meetingScene, 'barter');
  state.choices.push(1);
  assert.equal(socialStory(state, local)[9].meetingScene, undefined);
  state.choices[0] = 2;
  assert.equal(socialStory(state, local)[8].meetingScene, undefined);
  assert.equal(socialStory(state, mind)[8].meetingScene, mind.peoples[0].id);
});

test('the first settlement offers an agreement, carried to both engineering and living paths', () => {
  for (const id of ['singers', 'weavers', 'guides']) {
    const m = { ...mind, guide: 'sail', guides: 3, peoples: peoples(home, new Set([id])) };
    const community = { choices: Array(16).fill(0), scores: mind.scores, crisis: 0 };
    const step = socialStory(community, m)[8];
    assert.equal(step.meetingScene, id);
    assert.notEqual(step.title, socialStory(community, { ...m, isolated: true })[8].title);
    assert.ok(!step.story.includes('{'));
    const pact = firstSettlement(m, community).charter;
    assert.equal(pact.partner, id);
    community.choices[8] = 1;
    const solo = firstSettlement(m, community).charter;
    assert.equal(solo.partner, undefined);
    for (const way of ['bio', 'engineer']) {
      const original = foundationStory('water', m);
      const turn = charter => {
        const state = { way, choices: Array(14).fill(0), scores: mind.scores, charter };
        return settle(state, civilizationStory(original, m, state), 0);
      };
      const a = turn(pact), b = turn(solo);
      assert.equal(a.next.scores[{ singers: 2, weavers: 0, guides: 3 }[id]] -
        b.next.scores[{ singers: 2, weavers: 0, guides: 3 }[id]], 6);
      assert.deepEqual(turn(pact), a);
    }
  }
});

test('assisted warnings keep the only escape explicit and never group immediate losses', () => {
  const direct = { lost: true, risks: [0], deltas: [-5] };
  const future = { ...direct, early: true };
  const safe = { lost: false, risks: [], deltas: [5] };
  assert.equal(strategicRisk(['Запасы'], [direct, future, safe], true), undefined);
  const risk = strategicRisk(['Запасы'], [direct, future, safe, safe], true);
  assert.match(risk.message, /Запасы/);
  assert.ok(!risk.covers(0) && risk.covers(1) && !risk.covers(2) && !risk.covers(4));
});
