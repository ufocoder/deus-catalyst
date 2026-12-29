import test from 'node:test';
import assert from 'node:assert/strict';
import { approaches, civilizationStory } from '../src/game/civilizations.ts';
import { foundationStory, settle } from '../src/game/foundation.ts';
import { settlementOptions } from '../src/game/scoreRecovery.ts';

const mind = { habitat: 'land', path: 'land', choices: Array(25).fill(0) };
const base = foundationStory('land', mind);
function state(way, turn, value = 0) {
  const family = approaches.findIndex(a => a.includes(way));
  return { way, choices: [family, approaches[family].indexOf(way), ...Array(turn-2).fill(0)],
    scores: [65,65,65,65], charter: { value } };
}
const route = s => civilizationStory(base,mind,s);
for (const way of new Set(approaches.flat())) {
  test(way + ' · договор отражает ценность из пятого эпизода только один раз', () => {
    for (const [value,choice] of [0,2,1].entries()) {
      const current = state(way,15,value);
      const story = route(current);
      assert.equal(story.length,16);
      const control = route(state(way,15,3));
      const forecast = settlementOptions(current,story,Infinity,mind);
      assert.deepEqual(civilizationStory(story,mind,current)[15],story[15]);
      for (let i=0;i<3;i++) {
        const actual = settle(current,story,i);
        assert.equal(actual.film,'pact');
        assert.equal(actual.next.scores[3]-settle(current,control,i).next.scores[3], i===choice ? 3 : 0);
        assert.deepEqual(actual.next,forecast[i].next);
      }
      assert.equal(settle(current,story,3).film,undefined);
    }
  });
  if (way==='engineer') continue;
  test(way + ' · практика и помощь при утрате ориентиров зависят от разных решений', () => {
    const s = state(way,4);
    const story = route(s);
    assert.equal(story[4].practice,way);
    for(const i of [0,1,2,3]) assert.equal(settle(s,story,i).film,i===3 ? undefined : 'first-practice');
    assert.equal(settle({...s,scores:[1,1,1,1]},story,1).film,undefined);
    for(const [turn,choice,resource,gain] of [[7,1,2,8],[13,0,3,4]]) {
      const visit = state(way,turn);
      visit.choices[4]=choice;
      visit.choices[6]=2;
      const before = settle(visit,route(visit),2);
      visit.choices[4]=2;
      visit.choices[6]=choice;
      const after = settle(visit,route(visit),2);
      assert.equal(after.next.scores[resource]-before.next.scores[resource],gain);
    }
  });
}
