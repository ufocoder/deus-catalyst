import test from 'node:test';
import assert from 'node:assert/strict';
import { transitFrame } from '../src/render/habitatFilm/discovery.ts';
import { projectFilm } from '../src/game/films.ts';
import { endingScience } from '../src/game/endingScience.ts';
import { ambitions, startFate, fateStory } from '../src/game/civilizations.ts';
import { settle } from '../src/game/foundation.ts';
import { settlementOptions } from '../src/game/scoreRecovery.ts';
import { msg } from '../src/locales/index.ts';

const mind = { path: 'land', habitat: 'land', choices: Array(25).fill(0) };
const scores = [65,65,65,65];
test('Яркость при прохождении планеты зависит от перекрытой площади', () => {
  assert.equal(transitFrame(0).flux,1);
  assert.equal(transitFrame(6.5).flux,1);
  assert.equal(transitFrame(3.25).x,200);
  assert.ok(Math.abs(transitFrame(3.25).flux-(1-(12/52)**2))<1e-12);
  for (let i=0;i<325;i++) {
    const t=i/100, {flux,x,y}=transitFrame(t);
    const distance=Math.hypot(x-200,y-88);
    assert.equal(flux===1,distance>=64);
    assert.ok(flux>=transitFrame(t+.01).flux-1e-10);
    assert.ok(Math.abs(flux-transitFrame(6.5-t).flux)<1e-10);
  }
});
test('В инженерной ветке повторный ход не повторяет сцену', () => {
  const contact = {path:Array(10),horizon:'contact'};
  const sky = {...contact,horizon:'wanderers'};
  assert.equal(projectFilm({path:[]},contact),'radio-scan');
  assert.equal(projectFilm(contact,contact),undefined);
  assert.equal(projectFilm(sky,{...sky,path:Array(11)}),'insertion');
  assert.equal(projectFilm(sky,sky),undefined);
});
test('Наблюдение и выход на орбиту зависят от цели и успешного хода', () => {
  for (const [path,ids] of Object.entries(ambitions)) for(const [index,id] of ids.entries()) {
    for(const n of [1,9]) {
      const state={path,choices:[index,...Array(n-1).fill(0)],scores};
      const story=fateStory(state,mind);
      const film=n===1 && id==='watch'?'transit': n===9 && ['arks','starborn'].includes(id)?'insertion':undefined;
      assert.equal(settle(state,story,0).film,film);
      assert.equal(settle(state,story,3).film,undefined);
      assert.equal(settle({...state,scores:[1,1,1,1]},story,0).film,undefined);
    }
  }
});
test('Договор шестого эпизода помогает при нехватке пищи после загрузки', () => {
  for (const [treaty,answer,resource] of [[0,0,0],[1,1,1],[2,1,0]]) {
    const f=startFate({scores,choices:[...Array(15).fill(0),treaty]},'eco',mind);
    const s=JSON.parse(JSON.stringify({...f,scores,choices:[0,0,1]}));
    const story=fateStory(s,mind);
    const neutral=fateStory({...s,treaty:undefined},mind);
    const predicted=settlementOptions(s,story,Infinity,mind);
    for(const i of [0,1,2,3]){
      const next=settle(s,story,i).next;
      assert.deepEqual(next,predicted[i].next);
      assert.equal(next.scores[resource]-settle(s,neutral,i).next.scores[resource],i===answer ? 4:0);
    }
  }
});
test('У всех групп финалов есть пояснение, одинаковые названия различаются по ветке', () => {
  for(const id of Object.keys(msg.culture.destinies)) assert.ok(endingScience('flight',id));
  for(const [id,p] of Object.entries(msg.projects)) if(p.start) assert.ok(endingScience(id));
  for(const [id,p] of Object.entries(msg.alternate)) if(p.title) assert.ok(endingScience('flight',undefined,id));
  for(const id of Object.keys(msg.futures)) assert.ok(endingScience('flight','watch',undefined,id));
  assert.notEqual(endingScience('seeds'),endingScience('flight','seeds'));
  assert.equal(endingScience('flight','watch',undefined,'dawn'),msg.scienceVII.dawn);
});
