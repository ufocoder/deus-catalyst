import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld } from '../src/world.ts';
import { firstCell, samples } from '../scripts/form-samples.mjs';
import { msg } from '../src/locales/index.ts';
import { anatomyPath, evolutionFor, feedingGrounds } from '../src/scenarios/evolution.ts';
import { movementStep } from '../src/scenarios/movement.ts';
import { contactZone, isolated, neighbourSighting } from '../src/game/neighbours.ts';
import { splitPrompt } from '../src/presentation.ts';

test('Встречи учитывают среду, сохраняя исходные варианты, эффекты и отношения для 46 форм', () => {
  const seen = new Set(), zones = new Set();
  assert.equal(samples.length, 46);
  // Include a high-gravity rocky planet absent from the reference form routes.
  let seed = 17;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const worlds = new Map();
  for (let n = 0; n < 80 && worlds.size < 4; n++) {
    const system = generateWorld(random);
    for (const candidate of system.candidates) {
      const home = {...system,...candidate};
      if (isolated(home) || !firstCell(home)) continue;
      const guide = evolutionFor(home,65)[feedingGrounds].neighbourPlan;
      if (!worlds.has(guide)) worlds.set(guide,{home,path:samples.find(s=>s.home.kind===home.kind).path});
    }
  }
  assert.deepEqual(new Set(worlds.keys()),new Set(['swarm','shell','sail','lights']));
  for (const {home, path} of [...samples,...worlds.values()]) {
    const choices = Array.from(path, n => Number(n) - 1);
    const guide = home.kind === 'icy' ? 'lights' : home.kind === 'giant' ? 'sail' : home.gravity >= 10 ? 'shell' : 'swarm';
    for (const neighbourPlan of ['single','pair',guide]) {
      const route = evolutionFor(home, 80, {neighbourPlan});
      for (const [i,base] of route.entries()) {
        if (!base.neighbourPlan) continue;
        const body = anatomyPath(choices.slice(0,i));
        const original = base.text;
        const step = movementStep(base, home, body);
        assert.equal(base.text, original);
        assert.deepEqual(step.choices, base.choices);
        assert.equal(step.duration, base.duration);
        assert.equal(step.discovers, base.discovers);
        const {story, question} = splitPrompt(step.text);
        assert.ok(story && question.endsWith('?'));
        assert.equal(question, splitPrompt(original).question);
        assert.doesNotMatch(step.text, /undefined|[{}]/);
        if (neighbourPlan === 'single') assert.doesNotMatch(step.text, /сетепряд/iu);
        const zone = contactZone(home, body);
        zones.add(zone);
        if (step.discovers === 'singers') {
          assert.notEqual(zone, 'land');
          assert.ok(story.includes(msg.contactHabitat[zone].singers));
        }
        if (step.discovers) {
          const key = step.discovers === 'guides' ? guide : step.discovers;
          seen.add(key);
          assert.ok(neighbourSighting(step,home,body).includes(msg.species[key] ?? msg.guides[key].name));
        }
      }
    }
  }
  assert.deepEqual(zones, new Set(['air','water','land','ice']));
  assert.deepEqual(seen, new Set(['singers','weavers','lights','shell','sail','swarm']));
});

test('У мелководья встречаются водные и береговые виды, на гиганте нет камнепадов', () => {
  for (const [gravity, guide] of [[9,'swarm'],[10,'shell']]) {
    const home = {...samples[0].home, kind:'rocky', gravity, water:1, terrainSeed:0};
    while (isolated(home)) home.terrainSeed++;
    const route = evolutionFor(home, 65);
    const step = route.find(s=>s.discovers==='guides');
    assert.equal(step.neighbourPlan,guide);
    const body = anatomyPath(Array(route.indexOf(step)).fill(0));
    assert.ok(movementStep(step,home,body).text.startsWith(msg.contactHabitat.shore[guide].meeting));
    const giant = {...home,kind:'giant'};
    for (const s of evolutionFor(giant,65).filter(s=>s.neighbourPlan))
      assert.doesNotMatch(movementStep(s,giant,body).text,/камнепад|скал|льдом|мелковод/iu);
  }
});
