import test from 'node:test';
import assert from 'node:assert/strict';
import { samples } from '../scripts/form-samples.mjs';
import { evolutionHistory, demographicEvents } from '../src/game/evolutionHistory.ts';
import { evolvedForm, traitSummary } from '../src/game/formTraits.ts';
import { legacySummary } from '../src/game/formLegacy.ts';
import { evolutionFor, successionTurn, anatomyPath } from '../src/scenarios/evolution.ts';
import { canLaunch } from '../src/game/flightCheck.ts';
import { resumeTimeline, seedEcosystem, nextGeneration, total } from '../src/game/ecosystem.ts';

for (const { id, home, cell, name, path } of samples) {
  test(name + ' · древо, портреты фильма и история расселения до запуска', () => {
    const choices = Array.from(path, n => +n - 1);
    const route = evolutionFor(home, 60);
    const records = choices.map((_, age) => ({ age, choice: String(age), intellect: 50 }));
    for (const compact of [false,true]) {
      const frames = evolutionHistory(home, route, choices, records, compact);
      assert.ok(frames[0].cell);
      assert.equal(evolvedForm(home, frames.at(-1).biology), id);
      assert.ok(frames.some(f => f.turn < choices.length && !f.cell && evolvedForm(home, f.biology) === id));
      for (const f of frames) assert.deepEqual(f.biology, anatomyPath(choices.slice(0,f.turn)));
    }
    assert.equal(traitSummary(id).length,2);
    assert.equal(legacySummary(id).length,5);
    let eco;
    assert.ok(canLaunch(home, cell, [path], name, (chapter, w, stats, body, event) => {
      const player = evolvedForm(w,body);
      eco = chapter === 2 ? seedEcosystem(w, cell.chemistry, player)
        : nextGeneration(eco, w, cell.chemistry, stats.ecosystem, stats.vitality, player, event, chapter === 3);
      const point = eco.timeline.at(-1);
      const focal = eco.species.find(s => s.id === player);
      assert.equal(point.turn, eco.turn);
      assert.equal(total(point), total(focal));
      assert.equal(point.flow.reduce((a,b) => a+b,0),0);
      assert.equal(Math.max(...point.flow),focal.migrants);
      assert.ok(Number.isFinite(point.age));
    }));
    assert.equal(eco.timeline.at(-1).id,id);
    assert.equal(eco.timeline.length,eco.turn+1);
    assert.deepEqual(JSON.parse(JSON.stringify(eco.timeline)),eco.timeline);
  });
}

test('Смена тела, гибель предка и восстановление различаются', () => {
  const values = [100,75,79,95,10,0,9].map((n,i) => ({ counts:[0,n,0], id:i < 4 ? 'star':'wing', lost:i===5 }));
  assert.deepEqual(demographicEvents(values), ['origin','crisis',undefined,'recovery','origin','lost','origin']);
  const {home,path} = samples[0];
  const choices = Array.from(path, n => +n-1);
  const records = choices.map((_, age) => ({ age, choice: String(age), intellect: 50 }));
  records[successionTurn-1].successor = {id:'singers',path:choices.map(()=>1)};
  const frames = evolutionHistory(home,evolutionFor(home,60),choices,records,true);
  const i = frames.findIndex(f=>f.lost);
  assert.ok(i>0 && frames[i+1].heir);
  assert.equal(frames[i].age,frames[i+1].age);
});

test('Старое сохранение начинает график с последней известной переписи', () => {
  const snapshot = { turn: 71, species: [{ id:'spindle', counts:[54,12,33] }] };
  const restored = resumeTimeline(snapshot, 'spindle', 1200);
  assert.equal(restored.timeline.length,1);
  assert.equal(restored.timeline[0].turn,71);
  assert.equal(total(restored.timeline[0]),99);
  assert.equal(resumeTimeline(restored, 'spindle', 1210),restored);
});
