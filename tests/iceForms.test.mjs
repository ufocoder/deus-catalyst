import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, systemAt, startingConditions } from '../src/world.ts';
import { bodyForm, creatureForm, creatureHabitat, habitatScene, iceForms, iceForm, iceNiche } from '../src/morphology.ts';
import { msg } from '../src/locales/index.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { anatomyPath, evolutionRoutes } from '../src/scenarios/evolution.ts';
import { movementStep } from '../src/scenarios/movement.ts';
import { chemistryStrategy } from '../src/game/lifeChance.ts';
import { iceStrategy, canLaunch } from '../src/game/flightCheck.ts';
import { resolveTurn } from '../src/game/turn.ts';
import { discoveries, catalogue } from '../src/game/collection.ts';
import { readPreview } from '../src/game/preview.ts';
import { drawIceForm } from '../src/render/iceForms.ts';
import { awaken, mindPath, curriculum } from '../src/game/mind.ts';
import { culturalLessons } from '../src/game/culture.ts';
import { socialStory, meet } from '../src/game/community.ts';
import { foundationStory } from '../src/game/foundation.ts';
import { epilogue } from '../src/game/civilizationLegacy.ts';

const system = generateWorld(() => .5);
const home = { ...system, ...system.candidates.find(body => body.kind === 'icy') };
const ancestors = {
  iceSeal: 'spindle', deepSinger: 'spindle', iceWalker: 'spindle',
  iceBorer: 'segmented', crystalCrab: 'rayDisc', lightWeaver: 'jellyfish',
};

function firstCell() {
  let age = home.initialAge;
  let state = { chemistry: [], biology: [], stats: startingConditions(systemAt(home, 0, age)) };
  for (const [i, step] of planetRoutes.icy.entries()) {
    state = resolveTurn({ ...state, world: systemAt(home, i, age), episode: 1, step },
      step.choices[Number(chemistryStrategy[i]) - 1]);
    assert.equal(state.reason, undefined);
    age = Math.round((age + state.elapsed) * 1e6) / 1e6;
  }
  return { age, chemistry: state.chemistry, stats: state.stats };
}

const cell = firstCell();
for (const id of iceForms) {
  test('Ледяная ветвь от первой клетки до запуска корабля · ' + msg.forms[id], () => {
    const { cells, creatures } = iceStrategy(id);
    const route = cells + creatures;
    const body = anatomyPath(Array.from(route, n => Number(n) - 1));
    const before = body.slice(0, 27);
    const niche = movementStep(evolutionRoutes.icy[37], home, before);
    assert.equal(niche.choices.length, 5);
    assert.equal(body[27], iceNiche);
    assert.equal(bodyForm(home, before), msg.forms[ancestors[id]]);
    assert.deepEqual(niche.choices[iceNiche].effect, niche.choices[0].effect);
    const middle = body.slice(0, 28);
    if (ancestors[id] === 'spindle') assert.equal(creatureForm(home, middle), msg.forms.flipper);
    const feeding = movementStep(evolutionRoutes.icy[38], home, middle);
    assert.equal(feeding.choices[body[28]].label, msg.iceLineage[id].choice.label);
    assert.deepEqual(feeding.choices.map(c => c.effect), evolutionRoutes.icy[38].choices.map(c => c.effect));
    assert.equal(iceForm(home, body), id);
    assert.equal(creatureForm(home, body), msg.forms[id]);
    assert.equal(creatureHabitat(home, body), id === 'iceWalker' ? 'land' : 'water');
    assert.equal(habitatScene(home, middle, body), id === 'iceWalker' ? 'first-shore' : undefined);
    const seen = discoveries({
      selecting: () => false, origin: () => home, biology: () => body, neighbours: () => ({ known: [] }),
      foundation: () => undefined, history: () => [], screen: () => 'game',
    });
    assert.ok(seen.includes('forms.' + id));
    assert.ok(movementStep(evolutionRoutes.icy[50], home, body).text.includes(msg.iceLineage[id].lesson));
    const mind = { ...awaken(cell.stats, mindPath(home, body)), habitat: creatureHabitat(home, body), ice: id };
    assert.ok(culturalLessons(curriculum(mind.path, 'icy'), mind)[0].story.includes(msg.iceLineage[id].memory));
    assert.equal(socialStory(meet(mind, 0), mind)[0].story, msg.iceLineage[id].kin);
    assert.equal(foundationStory('ice', mind)[0].options[0][0], msg.iceLineage[id].harvest);
    assert.ok(epilogue(mind, undefined, 'Финал').includes(msg.iceLineage[id].legacy));
    assert.equal(canLaunch(home, cell, [route]), true);
    assert.equal(readPreview(new URLSearchParams('debug=1&episode=4&ice=' + id)).ice, id);
  });
}

test('Старые ниши сохраняют индексы. Ледяные виды не появляются на других планетах', () => {
  assert.equal(catalogue.forms.length, 46);
  for (const kind of ['icy', 'giant', 'rocky']) {
    const w = { ...home, kind };
    const base = evolutionRoutes[kind][37];
    const path = Array(27).fill(0);
    const old = movementStep({ ...base, chapter: undefined }, w, path);
    const current = movementStep(base, w, path);
    assert.deepEqual(current.choices.slice(0, 4), old.choices);
    assert.equal(current.choices.length, kind === 'icy' ? 5 : 4);
    for (let niche = -1; niche <= (kind === 'icy' ? 3 : 4); niche++)
      for (let i = -1; i < 5; i++) assert.equal(iceForm(w, [...path, niche, i]), undefined);
  }
  assert.equal(readPreview(new URLSearchParams('episode=4&ice=iceSeal')).ice, undefined);
});

test('Шесть разных анимированных силуэтов остаются внутри портрета', () => {
  const look = { colors: ['#142','#215','#367','#691','#fff'], pigment: '#fb2' };
  const sprites = new Set();
  for (const id of iceForms) {
    const frames = new Set();
    for (let t = 0; t < 6; t += .5) {
      const pixels = new Map();
      const stack = [];
      let dx = 0, dy = 0;
      const c = {
        save() { stack.push([dx,dy]); },
        restore() { [dx,dy] = stack.pop(); },
        translate(x,y) { dx += x; dy += y; },
        fillRect(x,y,w,h) {
        x += dx;
        y += dy;
        assert.ok(x >= -90 && y >= -90 && x + w <= 90 && y + h <= 90, id);
        for (let a = x; a < x + w; a++) for (let b = y; b < y + h; b++)
          pixels.set(a * 180 + b, this.fillStyle);
      } };
      drawIceForm(c, t, id, look, t > 3 ? 1 : 0);
      assert.ok(pixels.size > 1000);
      frames.add(JSON.stringify([...pixels]));
    }
    assert.ok(frames.size > 6, id);
    sprites.add(frames.values().next().value);
  }
  assert.equal(sprites.size, 6);
});

test('Ледоход сохраняет опору и отличается от Ледоласта даже без цвета', () => {
  const look = { colors: ['#142','#215','#367','#691','#fff'], pigment: '#fb2' };
  function silhouette(form, t) {
    const mask = new Set();
    let bottom = -Infinity;
    drawIceForm({ fillRect(x, y, w, h) {
      if (w <= 0 || h <= 0) return;
      bottom = Math.max(bottom, y + h);
      for (let j = y; j < y + h; j++)
        for (let i = x; i < x + w; i++) mask.add(j * 180 + i);
    } }, t, form, look);
    return { mask, bottom };
  }
  const standing = silhouette('iceWalker', 0);
  const ground = standing.bottom;
  const feet = mask => [...mask].filter(pixel => pixel >= 32 * 180 - 90).sort();
  for (let frame = 0; frame < 32; frame++) {
    const t = frame / 12;
    const walker = silhouette('iceWalker', t);
    const seal = silhouette('iceSeal', t);
    assert.equal(walker.bottom, ground);
    assert.deepEqual(feet(walker.mask), feet(standing.mask));
    let common = 0;
    for (const pixel of walker.mask) if (seal.mask.has(pixel)) common++;
    const union = walker.mask.size + seal.mask.size - common;
    assert.ok(common / union < .8, 'frame ' + frame);
  }
});

test('У Ледоласта видны оба глаза и нос от выбора среды до взрослой формы', () => {
  const look = { colors: ['#1b2250', '#415e9e', '#749fd4', '#b7edff', '#f4ffff'], pigment: '#78eaff' };
  for (const [pup, age] of [[0, 0], [0.5, 0], [1, 0], [undefined, 0], [undefined, 1]]) {
    for (const t of [0, 1.1, 2.4, 3.2]) {
      const face = new Set();
      drawIceForm({
        fillRect(x, y, w, h) {
          if (this.fillStyle !== '#060e27') return;
          for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) face.add(j * 180 + i);
        },
      }, t, 'iceSeal', look, 0, age, false, pup);
      let features = 0;
      for (const pixel of face) {
        features++;
        const stack = [pixel];
        face.delete(pixel);
        while (stack.length) {
          const p = stack.pop();
          for (const d of [-1, 1, -180, 180]) if (face.delete(p + d)) stack.push(p + d);
        }
      }
      assert.equal(features, 3);
    }
  }
});

test('На стоп-кадре первого пассажира при уменьшении сохраняются глаза Ледоласта', () => {
  const look = { colors: ['outline','shade','skin','light','pearl'], pigment: 'mint' };
  const eyes = new Set();
  drawIceForm({
    fillRect(x,y,w,h) {
      if (this.fillStyle === '#060e27' && w >= 11 && h === 1) eyes.add(x < -43 ? 'left' : 'right');
    },
  }, 2, 'iceSeal', look, 0, 1, false, undefined, true);
  assert.equal(eyes.size, 2);
});
