import test from 'node:test';
import assert from 'node:assert/strict';
import { charter, meet, organize, socialGoal, socialStory } from '../src/game/community.ts';
import { cityDuration, legacyEnding } from '../src/game/civilizationLegacy.ts';
import { firstSettlement, foundationBonuses, foundationStory, settle } from '../src/game/foundation.ts';
import { communityStrategy, foundationStrategy } from '../src/game/preview.ts';
import { founding } from '../src/society.ts';
import { routes } from '../src/game/horizons.ts';
import { readProgress, saveProgress } from '../src/game/progress.ts';

const mind = { scores: [50,50,50,50], path: 'water', singers: 0, weavers: 0 };
function play(keys, crisis = 0, m = mind) {
  let state = meet(m, crisis);
  for (const key of keys) {
    const story = socialStory(state, m);
    const turn = organize(state, story, Number(key) - 1);
    assert.equal(turn.failure, undefined, story[state.choices.length].title);
    state = turn.next;
  }
  return state;
}

test('Общество можно создать в группе, во временном союзе и поодиночке при любом кризисе', () => {
  for (let crisis = 0; crisis < 4; crisis++) {
    for (const keys of [communityStrategy, '2321313221212232', '3231212222123211']) {
      const state = play(keys, crisis);
      assert.equal(state.choices.length, 16);
      assert.ok(state.scores.every(n => n >= socialGoal && n <= 100));
      const story = socialStory(state, mind);
      assert.equal(story.length, 16);
      assert.equal(story.filter(step => step.danger).length, 2);
      for (const step of story) {
        assert.equal(new Set(step.options.map(o => o[0])).size, 3);
        for (const option of step.options) assert.ok(option[1].some(Boolean));
      }
      if (keys[0] === '3') assert.equal(charter(state, mind).kind, 'solitary');
      let settlement = firstSettlement(mind, state);
      const steps = foundationStory('water', mind, settlement.charter);
      for (const key of foundationStrategy) {
        const turn = settle(settlement, steps, Number(key) - 1);
        assert.equal(turn.failure, undefined);
        settlement = turn.next;
      }
      assert.deepEqual(settlement.charter, charter(state, mind));
    }
  }
});

test('Общий урок спасает детёнышей, ожидание тратит больше времени, распад и провал договора различаются', () => {
  const state = play('111');
  const protectedTurn = organize(state, socialStory(state,mind), 1);
  const missed = { ...state, choices: [0,1,0] };
  assert.equal(protectedTurn.next.scores[0] - organize(missed,socialStory(missed,mind),1).next.scores[0], 6);
  assert.equal(state.choices.length, 3);
  const empty = { ...meet(mind,1), scores: [20,1,50,50] };
  const wait = organize(empty, socialStory(empty,mind),3);
  assert.ok(wait.duration > protectedTurn.duration);
  assert.deepEqual(wait.risks,[1]);
  assert.match(wait.failure,/Свобода/);
  const last = play(communityStrategy.slice(0,-1));
  assert.match(organize(last,socialStory(last,mind),3).failure,/не выбрали/);
});

test('Устройство общества зависит от передачи власти, соседей и строения вида', () => {
  const state = play(communityStrategy);
  const rule = (overrides, m = mind) => charter({ ...state, choices: Object.assign([...state.choices], overrides) },m).kind;
  assert.equal(rule({7:0,12:0}),'crown');
  assert.equal(rule({7:1,12:0}),'presidency');
  assert.equal(rule({12:1,13:1}),'memory');
  assert.equal(rule({12:1,9:1},{...mind,singers:8}),'symbiosis');
  assert.notEqual(rule({12:1,9:1},{...mind,singers:8,isolated:true}),'symbiosis');
  assert.equal(rule({4:2,9:2,12:2},{...mind,path:'network'}),'collective');
  assert.notEqual(rule({4:2,9:2,12:2}),'collective');
});

test('Наследие меняет стартовые показатели и длительность хода, договор открывает особые развязки', () => {
  const society = play(communityStrategy);
  const state = firstSettlement(mind,society);
  const old = { scores:[60,60,60,60], choices:[0] };
  const current = { ...old, charter:state.charter };
  assert.equal(cityDuration(old),.01);
  assert.equal(cityDuration(),.01);
  assert.ok(cityDuration({ ...current,scores:[70,70,70,70] }) < cityDuration(current));
  const alternative = { ...current, charter: { ...current.charter,kind:'crown' } };
  assert.notEqual(cityDuration(current),cityDuration(alternative));
  assert.notEqual(cityDuration(current),cityDuration({...current,choices:[2]}));
  const i = current.charter.domain;
  assert.equal(foundationBonuses(current)[i],foundationBonuses(old)[i]+4);
  assert.equal(founding(65,65,true,mind,current).levels[i],founding(65,65,true,mind,old).levels[i]+4);
  const titles = new Set();
  for (const route of routes.flat()) {
    assert.equal(legacyEnding(old,route),undefined);
    const variants = [0,1,2].map(n => legacyEnding({ ...alternative,choices:[n] },route)).filter(Boolean);
    assert.equal(variants.length,1);
    titles.add(variants[0].title);
  }
  assert.equal(titles.size,6);
  assert.ok(legacyEnding({ ...current, choices:[2] },'flight'));
  assert.equal(legacyEnding({ ...alternative, choices:[2] },'flight'),undefined);
});

test('Сохранение в середине пятого эпизода сохраняет условия события и варианты выбора', () => {
  let stored;
  globalThis.localStorage = { setItem: (_,v) => stored = v, getItem: () => stored };
  try {
    const state = play('323',3);
    const data = { screen:'community', episode:2, splitBiology:true, checkpoint:{number:5,stats:{}},
      stats:{}, history:[], lineage:[], age:12, decisions:[], biology:[], community:state, heritage:mind,
      origin:{star:{}, forecast:{planets:new Map()}} };
    saveProgress(data);
    const saved = readProgress();
    assert.deepEqual(saved,data);
    assert.deepEqual(socialStory(saved.community,saved.heritage),socialStory(state,mind));
  } finally { delete globalThis.localStorage; }
});

test('При расколе стороны ведут переговоры с учётом принятой формы власти', () => {
  for (const [power, label] of [[0, /правител/], [1, /совет/], [2, /общин/], [3, /посредник/]]) {
    const choices = [...Array(12).fill(0), power, 0];
    const step = socialStory({ ...meet(mind, 0), choices }, mind)[14];
    assert.match(step.options[1][0], label);
    choices[8] = 2;
    const blockade = socialStory({ ...meet(mind, 0), choices }, mind)[14];
    assert.match(blockade.question, /блокаду/);
    assert.match(blockade.options[1][0], /земель/);
  }
});

test('Одинаковые ответы не заменяют баланс интересов общества и поселений', () => {
  for (let crisis = 0; crisis < 4; crisis++) {
    const society = play(communityStrategy, crisis);
    const city = firstSettlement(mind, society);
    const questions = foundationStory('water', mind, city.charter);
    for (const choice of [0, 1, 2]) {
      let social = meet(mind, crisis);
      let settlement = city;
      let failedSocial, failedSettlement;
      for (let turn = 0; turn < questions.length; turn++) {
        const communityResult = organize(social, socialStory(social, mind), choice);
        const settlementResult = settle(settlement, questions, choice);
        failedSocial ||= communityResult.failure;
        failedSettlement ||= settlementResult.failure;
        social = communityResult.next;
        settlement = settlementResult.next;
      }
      assert.ok(failedSocial, 'Общество, вариант ' + (choice + 1));
      assert.ok(failedSettlement, 'Поселения, вариант ' + (choice + 1));
    }
  }
});
