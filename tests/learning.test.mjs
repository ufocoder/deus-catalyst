import test from 'node:test';
import assert from 'node:assert/strict';
import { awaken, curriculum, learn, paths } from '../src/game/mind.ts';
import { culturalLessons, signalOf, channels } from '../src/game/culture.ts';
import { foragingSkill, learningReward, learningGain, possibleLearningGain } from '../src/game/learning.ts';
import { mindFilm } from '../src/game/films.ts';
import { mindOptions } from '../src/game/scoreRecovery.ts';
import { msg } from '../src/locales/index.ts';
import { samples } from '../scripts/form-samples.mjs';
import { replayCommunity } from '../src/game/flightCheck.ts';

const mind = { ...awaken({vitality:70,ecosystem:70,intellect:80}, 'arms'), habitat:'water' };

test('Практика и проверка догадки сохраняют путь к обществу без экстренной помощи', () => {
  const base = curriculum('arms','rocky');
  let state = {...mind, choices:[3,3,3,2,0,3,1], scores:[34,22,10,20]};
  for (const i of [0,1,1,2,0,0,0,2,0,1,2,2,0,0,2,2,0,1]) {
    const turn = mindOptions(state,culturalLessons(base,state))[i];
    assert.equal(turn.failure,undefined);
    assert.ok(!turn.next.regrouped);
    state = turn.next;
  }
  assert.ok(state.scores.every(x => x >= 50));
});

test('Прекращение практики и восстановление навыка воспроизводятся из сохранения', () => {
  const p = Array(19).fill(0);
  p[5] = 1;
  p[9] = 2;
  p[18] = 2;
  assert.equal(foragingSkill(p.slice(0,6)),'many');
  assert.equal(foragingSkill(p.slice(0,10)),'partial');
  assert.equal(foragingSkill(JSON.parse(JSON.stringify(p))),'recovered');
  const state = {...mind, scores:[52,52,52,52],choices:[...p,1,1]};
  const lesson = culturalLessons(curriculum('arms','rocky'),state)[21];
  const result = learn(state,lesson,2,false);
  assert.equal(result.next.scores[2],52+lesson.options[2][1][2]+learningGain);
  assert.ok(result.support.includes(msg.mindLife.reserve));
  assert.equal(learningReward({...state,expanded:false},2),undefined);
  assert.equal(learningReward(state,3),undefined);
  assert.equal(possibleLearningGain(21,2,[0,1]),0);
});

test('Сцены учитывают ответ, пропуск, среду и органы чувств', () => {
  for (const [n,scene] of [[4,'alarm-call'],[6,'foraging'],[14,'signs'],[19,'passing-on']]) {
    const p = Array(n).fill(0);
    assert.equal(mindFilm(p),scene);
    p[n-1] = 3;
    assert.equal(mindFilm(p),undefined);
  }
  assert.equal(mindFilm([0,0,0,0,0,2]),undefined);
  for (const path of Object.keys(paths)) for (const habitat of ['land','air','water']) {
    for (const sense of ['chemical','wave','light']) {
      const signals = channels(path,habitat,sense);
      signals.forEach((s,i) => assert.equal(signalOf({...mind, path, habitat, sense, choices:[0,0,0,i]}),s));
    }
  }
});

test('Струя воды не оставляет обломков, а камень остаётся орудием', () => {
  const water = curriculum('water','rocky');
  const land = curriculum('land','rocky');
  for (const i of [6,9]) assert.doesNotMatch(JSON.stringify(water[i]), /оруди|обломк|материал/iu);
  assert.equal(land[9].story,msg.lessons.setback.story);
});

test('Все контрольные формы проходят обучение и начинают эпизод общества', () => {
  for (const {home,cell,path,name} of samples) assert.ok(replayCommunity(home,cell,path,name),name);
});
