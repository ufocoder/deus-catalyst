import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld } from '../src/world.ts';
import { creatureHabitat, creatureForm } from '../src/morphology.ts';
import { anatomyPath, evolutionFor, successionTurn, survivorChoices } from '../src/scenarios/evolution.ts';
import { neighbourHistory, neighbourSighting, neighbours, neighbourStage, survivingLineage } from '../src/game/neighbours.ts';
import { discoveries, catalogue } from '../src/game/collection.ts';
import { crisis, hazard } from '../src/crises.ts';
import { toolsStep } from '../src/game/mindPeriods.ts';
import { curriculum, foragingMethod } from '../src/game/mind.ts';
import { twinTide } from '../src/game/satellites.ts';
import { nextQuest, questAt, discoveryCopy, discoveryOptions, isContinuation } from '../src/game/rareEvents.ts';

const home = { ...generateWorld(() => .5), kind: 'rocky', water: 1 };
const worlds = Array.from({ length: 300 }, (_, terrainSeed) => ({ ...home, terrainSeed }));

test('После извержения выживает именно знакомый водный вид, а прежние решения остаются в истории', () => {
  const choices = Array(successionTurn).fill(0);
  choices[37] = 1;
  const before = anatomyPath(choices);
  assert.equal(creatureHabitat(home, before), 'air');
  const known = new Set(['singers']);
  const world = worlds.find(w => survivingLineage(w, before, known));
  assert.ok(world);
  const event = survivingLineage(world, before, known);
  assert.equal(survivingLineage(world, before, new Set()), undefined);
  assert.equal(survivingLineage({ ...world, kind: 'giant' }, before, known), undefined);
  assert.equal(survivingLineage({ ...world, kind: 'icy' }, before, known), undefined);
  const saved = JSON.parse(JSON.stringify(event.successor));
  assert.equal(saved.id, 'singers');
  const after = anatomyPath(survivorChoices(choices, saved.path));
  assert.equal(creatureHabitat(world, after), 'water');
  assert.deepEqual(after, neighbourStage(world, neighbours(world, before)[0].path, before).biology);
  assert.equal(choices[37], 1);
  assert.equal(after[48], undefined);
  const last = anatomyPath(survivorChoices([...choices, 1, 0, 1, 2, 1], saved.path));
  assert.deepEqual(last.slice(48), [1, 0, 1, 2, 1]);
  assert.equal(creatureForm(world, last), creatureForm(world, after));
});

test('До встречи виден сосед, его форма открывается сразу, доверие появляется только после ответа', () => {
  const route = evolutionFor(home, 80, { neighbourPlan: 'shell' });
  for (const [i, step] of route.entries()) {
    if (!step.discovers) continue;
    const known = neighbourHistory(route, route.slice(0, i).map(() => ({})));
    assert.ok(!known.known.has(step.discovers));
    const key = step.discovers === 'guides' ? 'shell' : step.discovers;
    const name = catalogue.neighbours.find(([id]) => id === key)[1];
    assert.ok(neighbourSighting(step).toLowerCase().includes(name.toLowerCase()));
    const path = anatomyPath(Array(i).fill(0));
    const entries = discoveries({
      screen: () => 'game', current: () => route[i - 1], sighting: () => step,
      selecting: () => false, origin: () => home, biology: () => path, neighbours: () => known,
      foundation: () => undefined, history: () => [],
    });
    const other = neighbours(home, path, 'shell').find(o => o.id === step.discovers);
    const form = catalogue.forms.find(([, label]) => label === other.shape);
    assert.ok(entries.includes('forms.' + form[0]));
    assert.ok(entries.includes('neighbours.' + key));
    assert.equal(entries.includes('neighbours.shell'), key === 'shell');
  }
});

test('Способ добычи, описание и результат зависят от среды, даже при той же анатомии', () => {
  for (const [path, habitat, method, noun] of [
    ['arms', 'water', 'arms', /раковин/i],
    ['arms', 'land', 'pod', /струч/i],
    ['arms', 'air', 'cocoon', /кокон/i],
    ['swarm', 'air', 'mesh', /сет/i],
  ]) {
    assert.equal(foragingMethod(path, habitat), method);
    const lesson = curriculum(path, 'rocky', false, true, undefined, habitat)[toolsStep];
    for (const text of [lesson.story, lesson.options[0][0], lesson.outcomes[0]]) assert.match(text, noun);
  }
});

test('Подводные запасы хранятся в капсулах с теми же наградами за выбор', () => {
  for (const id of ['store', 'vault', 'parcel']) {
    const copy = discoveryCopy(id, true);
    assert.notEqual(copy.first.label, discoveryCopy(id, false).first.label);
    const rewards = text => discoveryOptions(id, [50, 50, 50, 50], [], false, false, text)
      .map(({ index, gain }) => [index, gain]);
    assert.deepEqual(rewards(copy), rewards(discoveryCopy(id, false)));
  }
  assert.match(discoveryCopy('vault', true).story, /капсул/);
});

test('На одной планете городская катастрофа зависит от места поселения, урон сохраняется', () => {
  const w = { ...home, terrainSeed: 1 };
  const society = { path: Array(5).fill(0), levels: Array(5).fill(50), events: {} };
  const damage = site => crisis(w, society, site).options.map(option => option[1]);
  for (const [site, event] of [['land', 'tsunami'], ['water', 'slide'], ['air', 'vortex']]) {
    assert.equal(hazard(w, site), event);
    assert.deepEqual(damage(site), damage('land'));
  }
  assert.match(crisis(w, society, 'water').title, /оползень/);
});

test('Тип бедствия соответствует среде и силе приливов', () => {
  const event = (kind, habitat) => curriculum('land', kind, false, true, { disaster: 1, visitors: false }, habitat)[7];
  assert.equal(event('rocky', 'water').event, 'current');
  assert.equal(event('rocky', 'land').event, 'flood');
  assert.equal(event('giant', 'water').event, 'vortex');
  assert.equal(event('rocky', 'air').event, 'vortex');
  assert.equal(event('icy', 'water').event, 'freeze');
  assert.deepEqual(event('rocky', 'air').options.map(o => o[1]), event('rocky', 'land').options.map(o => o[1]));
  assert.deepEqual(event('rocky', 'water').options.map(o => o[1]), event('rocky', 'land').options.map(o => o[1]));
  const coastal = { ...home, moons: [{}, {}], tide: 1.3 };
  assert.ok(twinTide(coastal));
  for (const changes of [{ moons: [{}] }, { water: 0 }, { tide: .6 }, { kind: 'giant' }])
    assert.equal(twinTide({ ...coastal, ...changes }), false);
  const choices = Array(successionTurn).fill(0);
  choices[37] = 2;
  const land = anatomyPath(choices);
  const eventWithTide = worlds.map(w => survivingLineage({ ...coastal, terrainSeed: w.terrainSeed }, land,
    new Set(['singers','weavers']))).find(Boolean);
  assert.ok(eventWithTide.successor.tidal);
  assert.match(eventWithTide.story, /приливы/);
});

test('В каждом мире одна дополнительная история, обе её развилки достижимы и не повторяются', () => {
  const seen = new Set();
  for (const w of worlds) {
    const chapters = [5, 6, 7].filter(n => Number.isFinite(nextQuest(w, n, 0)));
    assert.equal(chapters.length, 1);
    const episode = chapters[0];
    const turn = nextQuest(w, episode, 0);
    const id = questAt(w, episode, turn, []);
    seen.add(id);
    const later = nextQuest(w, episode, turn);
    assert.equal(questAt(w, episode, later, []), undefined);
    const branches = [0, 1].map(choice => {
      const history = JSON.parse(JSON.stringify([{ encounter: { id, turn, episode, choice } }]));
      assert.equal(questAt(w, episode, turn, history), undefined);
      const end = questAt(w, episode, later, history);
      assert.ok(isContinuation(end));
      seen.add(end);
      history.push({ encounter: { id: end, turn: later, episode, choice } });
      assert.equal(questAt(w, episode, later, history), undefined);
      for (const living of [true, false]) for (const key of [id, end]) {
        const labels = living ? ['a','b','c','d'] : ['a','b','c','d','e'];
        for (const option of discoveryOptions(key, labels.map(() => 98), labels, true, living)) {
          assert.equal(option.gain, 2);
          assert.ok(option.stat && option.note);
        }
      }
      return end;
    });
    assert.notEqual(...branches);
  }
  assert.equal(seen.size, 9);
});
