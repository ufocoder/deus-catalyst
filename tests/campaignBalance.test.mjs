import test from 'node:test';
import assert from 'node:assert/strict';
import { chemistryOutcome } from '../src/survival.ts';
import { generateWorld, systemAt, startingConditions } from '../src/world.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { resolveTurn } from '../src/game/turn.ts';
import { turnRecovery } from '../src/game/turnRecovery.ts';
import { chemistryStrategy } from '../src/game/lifeChance.ts';
import { awaken, curriculum, learn } from '../src/game/mind.ts';
import { meet, organize, socialStory } from '../src/game/community.ts';
import { communityOptions, mindOptions } from '../src/game/scoreRecovery.ts';

const home = { ...generateWorld(() => .5), kind: 'rocky' };
const world = systemAt(home, 17);
const stats = { ...startingConditions(world), energy: 55, concentration: 75, stability: 70, complexity: 80 };
const path = [...chemistryStrategy].map(key => Number(key)-1);

test('Capture requires surviving RNA, with or without peptides', () => {
  const prior = path.slice(0, 16);
  for (const choice of [0,2]) {
    assert.equal(chemistryOutcome([...prior, choice], stats, world), undefined);
    const broken = [...prior];
    broken[13] = 1;
    broken[14] = 2;
    assert.equal(chemistryOutcome([...broken, choice], stats, world).art, 'fragments');
  }
  for (const choice of [1,-1]) assert.equal(chemistryOutcome([...prior, choice], stats, world).art, 'empty');
});

test('Slow exchange checks reserves after costs and agrees with the forecast', () => {
  const route = planetRoutes.rocky;
  const step = route[17];
  for (const concentration of [74,75]) {
    const turn = resolveTurn({ episode:1, step, world, stats:{...stats, concentration},
      chemistry:path.slice(0,17), biology:[] }, step.choices[1]);
    const forecast = turnRecovery(home, route, 1, 17, home.initialAge, 1)(turn);
    assert.equal(turn.stats.concentration, concentration - 15);
    assert.equal(!!turn.reason, concentration < 75);
    assert.equal(forecast.reason, turn.reason);
    if (turn.reason) {
      assert.deepEqual(turn.critical, ['concentration']);
      assert.match(turn.reason, /59.*60/);
    }
  }
  assert.equal(chemistryOutcome([...path.slice(0,17),-1],stats,world).art,'starvation');
});

const mind = awaken({intellect:60, vitality:60, ecosystem:60}, 'water');
test('The final meeting can restore a small deficit and still requires 50 on every meter', () => {
  const story = curriculum('water','rocky');
  for (const cohesion of [44,45]) {
    const state = {...mind, choices:Array(story.length-1).fill(0), scores:[45,46,cohesion,45]};
    const result = learn(state, story.at(-1), 0, true);
    assert.equal(!!result.failure, cohesion === 44);
    assert.deepEqual(result.next.scores, [50,50,cohesion+5,50]);
    assert.equal(mindOptions(state,story)[0].failure,result.failure);
  }
});

test('All three charters can close small gaps, without bypassing the goal or allowing a skipped pact', () => {
  const state = {...meet(mind,0), choices:Array(15).fill(0), scores:[49,49,49,49]};
  const story = socialStory(state,mind);
  const options = communityOptions(state,mind);
  for (const choice of [0,1,2,3]) {
    const result = organize(state,story,choice);
    assert.equal(!!result.failure,choice===3);
    assert.equal(options[choice].failure,result.failure);
    assert.deepEqual(options[choice].next.scores,result.next.scores);
  }
  const short = {...state, scores:[49,48,49,49]};
  assert.deepEqual(communityOptions(short,mind)[0].risks,[1]);
  assert.ok(organize({...state,scores:[90,90,90,90]},story,3).failure);
});
