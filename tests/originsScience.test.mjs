import test from 'node:test';
import assert from 'node:assert/strict';
import { planetRoutes, steps } from '../src/scenarios/chemistry.ts';
import { planetLife } from '../src/game/planetLife.ts';
import { cellProfile } from '../src/game/cellProfile.ts';
import { resolveTurn } from '../src/game/turn.ts';
import { generateWorld, startingConditions, systemAt } from '../src/world.ts';
import { msg } from '../src/locales/index.ts';

test('freezing concentrates the under-ice brine without changing the open-water route', () => {
  const { icy, rocky, giant } = planetRoutes;
  const alt = msg.chemistry.alternate;
  assert.equal(icy[9].text, alt.brine);
  assert.equal(icy[9].choices[0].label, alt.freeze);
  assert.equal(icy[9].choices[0].note, alt.concentrated);
  assert.equal(rocky[9].choices[0].label, msg.chemistry.saturation.choice1.label);
  assert.equal(giant[9].text, alt.saturation);
  assert.deepEqual(icy[9].choices[0].effect, rocky[9].choices[0].effect);
});

test('vesicle division alone does not establish a biosphere', () => {
  const home = generateWorld(() => .5);
  const life = (turns, inhabited = false) =>
    planetLife({ ...home, inhabited }, Array(turns).fill(0), [], 0, []).life;
  assert.equal(life(19), false);
  assert.equal(life(steps.length - 1), false);
  assert.equal(life(steps.length), true);
  assert.equal(life(0, true), true);
});

test('accurate RNA copying and retained energy sources appear in the cell profile', () => {
  const path = Array(23).fill(1);
  path[21] = path[22] = 2;
  const profile = cellProfile(path);
  assert.ok(profile.caption.includes(msg.cellProfile.rna));
  assert.ok(profile.attributes.some(([, value]) => value === msg.cellProfile.previousEnergy));
});

test('volcanism does not control cloud chemistry on gas giants', () => {
  const base = systemAt(generateWorld(() => .5), 0);
  const step = planetRoutes.giant[5];
  function energy(volcanism) {
    const world = { ...base, kind: 'giant', volcanism };
    const stats = startingConditions(world);
    const turn = { episode: 1, world, step, stats, chemistry: [0, 0, 1, 1, 0], biology: [] };
    return [stats.energy, resolveTurn(turn, step.choices[0]).stats.energy];
  }
  assert.deepEqual(energy(0), energy(2));
});
