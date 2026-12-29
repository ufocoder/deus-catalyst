import test from 'node:test';
import assert from 'node:assert/strict';
import { organize, socialStory } from '../src/game/community.ts';
import { communityOptions } from '../src/game/scoreRecovery.ts';
import { legPose, trackSteps } from '../src/render/steps.ts';
import { msg } from '../src/locales/index.ts';

const mind = { expanded: true, habitat: 'land', path: 'land', choices: Array(25).fill(0) };
const at = n => ({ scores: [72,72,72,72], crisis: 1, choices: Array(n).fill(0) });

test('Обычаи помогают при конкретном решении, прогноз и результат совпадают', () => {
  for (const [turn,source,custom,answer,stat] of [[5,2,0,0,0],[11,8,1,2,3],[13,9,1,2,2]]) {
    const s = at(turn);
    s.choices[source] = custom;
    const story = socialStory(s,mind);
    const alt = at(turn);
    alt.choices[source] = 2;
    const options = communityOptions(s,mind);
    for (const i of [0,1,2,3]) {
      const actual = organize(s,story,i);
      assert.deepEqual(options[i].next,actual.next);
      assert.equal(actual.next.scores[stat] - organize(alt,socialStory(alt,mind),i).next.scores[stat], i === answer ? 3 : 0);
      assert.equal(actual.note.includes(story[turn].protection.note),i === answer);
    }
  }
});

test('Передача приёма в IV эпизоде облегчает смену занятий в V', () => {
  const few = {...mind, choices: [...mind.choices]};
  few.choices[9] = 2;
  const rotate = m => organize(at(5),socialStory(at(5),m),1).next.scores[3];
  assert.equal(rotate(mind) - rotate(few),2);
  few.choices[18] = 2;
  assert.equal(rotate(mind),rotate(few));
});

test('Пропуск выбора представителя не вводит ротацию, кочевникам не нужен постоянный склад', () => {
  const s = at(13);
  s.choices[7] = 3;
  s.choices[11] = 2;
  const story = socialStory(s,mind);
  assert.ok(story[12].story.includes(msg.community.government.storyCustoms));
  assert.equal(story[13].story,msg.community.laws.routes);
});

test('Шаг зависит от пути и размера, у неподвижного соседа стопы остаются на земле', () => {
  const walk = trackSteps();
  for (const i of [0,1,2]) assert.equal(walk(i,30,1,1),undefined);
  assert.equal(walk(0,36,1,1),walk(1,27,.5,-1));
  assert.equal(walk(2,30,1,1),undefined);
  assert.equal(walk(0,36,1,1),undefined);
  for (let i=-48;i<48;i++) {
    const a=legPose(1,i/48), b=legPose(-1,i/48);
    assert.equal(Math.min(a.lift,b.lift),0);
    assert.deepEqual(a,legPose(-1,i/48+.5));
  }
  assert.equal(legPose(1,.25).shift-legPose(1,.375).shift,6);
  assert.equal(legPose(-1,.25).lift,11);
});
