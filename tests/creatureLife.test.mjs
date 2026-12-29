import test from 'node:test';
import assert from 'node:assert/strict';
import { samples } from '../scripts/form-samples.mjs';
import { escapeCaption, escapeFrame, losesEyespots } from '../src/game/creatureLife.ts';
import { anatomyPath, evolutionFor, evolutionRoutes } from '../src/scenarios/evolution.ts';
import { evolutionHistory, possibleBranches } from '../src/game/evolutionHistory.ts';
import { creatureFilm } from '../src/game/films.ts';
import { adaptedStep, adaptationFor } from '../src/game/adaptations.ts';
import { inheritedSense } from '../src/game/culture.ts';
import { msg } from '../src/locales/index.ts';

test('Девять вариантов спасения учитывают сигнал и движение до сближения с хищником', () => {
  const variants = new Set();
  for (const sense of [0,1,2]) for (const defence of [0,1,2]) {
    const path = Array(36).fill(0);
    path[32] = sense;
    path[35] = defence;
    const body = anatomyPath(path);
    assert.equal(creatureFilm(11, body[11], body[12], body[15]), 'escape');
    variants.add(escapeCaption(body).join('/'));
    for (let frame = 0; frame < 195; frame++) {
      const t = frame / 30;
      const f = escapeFrame(t, sense, defence);
      if (t <= f.cue) assert.equal(f.dodge, 0);
      if (Math.abs(f.hunter - f.x) < 40) assert.ok(f.y < 85);
    }
  }
  assert.equal(variants.size, 9);
  assert.equal(creatureFilm(11, 0, -1, 0), undefined);
  assert.equal(creatureFilm(11, 0, 0, -1), undefined);
});

test('Редукция меняет облик, распознавание угроз и наследование без перезаписи ранней истории', () => {
  const path = Array(51).fill(0);
  path[35] = 2;
  path[36] = 1;
  for (const route of Object.values(evolutionRoutes)) {
    assert.ok(adaptedStep(route[36], path.slice(0,36)).choices[1].note.includes(msg.creatureLife.reduction));
    assert.equal(inheritedSense(anatomyPath(path.slice(0,36))), 'light');
    assert.equal(inheritedSense(anatomyPath(path)), 'wave');
    assert.equal(adaptedStep(route[51],path).text, msg.adaptations.branches.senses[2].story);
    assert.equal(adaptationFor(2,route[51],[],path).note,msg.adaptations.senses[2]);
    assert.equal(path[32],0);
    assert.ok(adaptedStep(route[45],path.slice(0,45)).text.includes(msg.creatureLife.feint));
  }
  path[35] = 0;
  assert.equal(losesEyespots(path), false);
  assert.equal(inheritedSense(anatomyPath(path)), 'light');
});

test('Возможные формы используют историю до развилки и не меняют выбранного потомка', () => {
  for (const {home, path, cell} of samples) {
    const route = evolutionFor(home,60);
    const choices = Array.from(path, n => Number(n)-1);
    const original = choices.slice();
    const records = choices.map((_, age) => ({age, intellect: 50, choice: String(age)}));
    const frames = evolutionHistory(home,route,choices,records);
    const fork = frames.find(f => f.turn === 38);
    const branches = possibleBranches(home,route,choices,records,cell.chemistry,fork);
    assert.ok(branches.length >= 2);
    for (const frame of branches) {
      assert.notEqual(frame.biology[28], choices[38]);
      assert.deepEqual(frame.biology.slice(0,28),fork.biology);
      assert.equal(frame.biology[29],undefined);
    }
    assert.deepEqual(choices,original);
  }
});
