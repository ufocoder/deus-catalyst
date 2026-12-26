import test from 'node:test';
import assert from 'node:assert/strict';
import { difficulty, difficultyBand } from '../src/game/lifeChance.ts';
import { msg } from '../src/locales/index.ts';
import { overviewRadius, pickerRadius } from '../src/render/planet.ts';
import { synthesize } from '../src/soundEffects.ts';

test('Оценка планеты и её цвет используют одни пороги', () => {
  for (const [chance,band] of [[4.9,'watch'],[5,'extreme'],[20,'hard'],[40,'medium'],[60,'medium'],[60.1,'favourable']]) {
    assert.equal(difficultyBand(chance),band);
    assert.equal(difficulty(chance),msg.lifeChance[band]);
  }
});

test('Крупный план сохраняет размер карты и выводит гигантов под стрелки', () => {
  const small = {kind:'icy', radius:4000};
  const large = {kind:'rocky', radius:8000};
  assert.equal(overviewRadius(small), 5);
  assert.equal(overviewRadius(large), 7);
  for (const width of [80,160,320]) {
    const size = world => pickerRadius(world,width,width*2);
    assert.ok(size(small) >= width * .23);
    assert.ok(size(small) < size(large));
    for (const rings of [false,true]) {
      const giant = {kind:'giant', radius:45000, rings};
      assert.ok(size(giant) > width * .35);
      assert.ok(size(giant) > size(large));
      assert.ok(size(giant) < size({...giant,radius:65000}));
      assert.ok(size({...giant,radius:65000}) < width * .45);
    }
  }
});

test('Звук перелистывания затухает за четверть секунды и тише обычного клика', () => {
  function sample(kind) {
    const peaks = [], stops = [];
    const gain = {setValueAtTime(){},linearRampToValueAtTime(value){peaks.push(value)},exponentialRampToValueAtTime(){}};
    const ctx = {currentTime:0,createGain:()=>({gain,connect(){}}),
      createOscillator:()=>({ frequency:gain,connect:node=>node,start(){},stop:t=>stops.push(t) })};
    synthesize(ctx,{},kind);
    return { peaks,stops };
  }
  const cue = sample('orbitSwitch');
  assert.equal(cue.stops.length,2);
  assert.ok(cue.stops.every(n=>n>0 && n<.25));
  assert.ok(cue.peaks.reduce((a,b)=>a+b,0)<sample('tap').peaks[0]);
});
