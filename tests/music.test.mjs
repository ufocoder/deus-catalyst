import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld } from '../src/world.ts';
import { instrument, musicProfile } from '../src/musicProfile.ts';
import { themes } from '../src/soundtrack.ts';

const planet = { ...generateWorld(() => .5), kind: 'rocky', water: 1, gravity: 8 };
function anatomy(niche, movement, start = [0, 0, 0, 0]) {
  const body = [...start, ...Array(49).fill(0)];
  body[27] = niche;
  body[28] = movement;
  return body;
}

function profile(overrides, mood = 'normal') {
  return musicProfile({
    origin: () => planet, biology: () => [], selecting: () => false, screen: () => 'game',
    episode: () => 2, scene: () => undefined, deathCause: () => null, rupture: () => false,
    catastrophe: () => undefined, mind: () => undefined, heritage: () => undefined,
    city: () => undefined, foundation: () => undefined, fate: () => undefined,
    future: () => undefined, alternate: () => undefined, horizon: () => 'flight',
    ...overrides,
  }, mood);
}

test('Среда и способ развития выбирают музыкальную тему', () => {
  assert.equal(profile({ selecting: () => true }).theme, 'void');
  assert.equal(profile({ origin: () => ({ ...planet, water: 2 }) }).theme, 'depths');
  assert.equal(profile({ origin: () => ({ ...planet, kind: 'giant' }) }).theme, 'clouds');
  assert.equal(profile({ biology: () => anatomy(2, 3) }).theme, 'shore');
  assert.equal(profile({ screen: () => 'community', biology: () => anatomy(2, 0) }).theme, 'swarm');
  const late = { screen: () => 'civilization' };
  assert.equal(profile({ ...late, fate: () => ({ path: 'eco' }) }).theme, 'living');
  for (const [horizon, theme] of Object.entries({ contact: 'contact', digital: 'machines', machines: 'machines', flight: 'stars' }))
    assert.equal(profile({ ...late, city: () => ({ society: { horizon } }) }).theme, theme);
  for (const { chords, bpm } of Object.values(themes)) {
    assert.ok(bpm > 0 && chords.length > 0);
    assert.ok(chords.every(chord => chord.length === 4 && chord.every(Number.isFinite)));
  }
});

test('Тембр зависит от вида, мелодия сохраняется при смене среды и в финале', () => {
  assert.equal(instrument(planet, []), undefined);
  assert.equal(instrument(planet, anatomy(0, 0, [1, 1, 0, 0])), 'water');
  assert.equal(instrument(planet, anatomy(2, 0)), 'click');
  assert.equal(instrument(planet, anatomy(1, 0)), 'flute');
  assert.equal(instrument(planet, anatomy(2, 3)), 'piano');
  assert.equal(instrument(planet, anatomy(0, 0, [1, 0, 1, 2])), 'choir');
  const first = profile({ biology: () => [0, 0, 0, 0] });
  const won = { screen: () => 'flight', biology: () => anatomy(2, 3) };
  const last = profile(won);
  assert.equal(last.stage, 3);
  assert.equal(last.theme, 'legacy');
  assert.equal(last.motif, first.motif);
  assert.deepEqual(profile(won), last);
  assert.notEqual(profile({ ...won, future: () => 'dawn' }).ending, last.ending);
});

test('Музыка не предупреждает о вопросе под заставкой и различает гибель и остановку развития', () => {
  assert.equal(profile({}, 'critical').mood, 'critical');
  assert.equal(profile({ scene: () => 'first-shore' }, 'danger').mood, 'normal');
  assert.equal(profile({ catastrophe: () => ({}) }).extinction, true);
  const loss = { deathCause: () => 'loss', survived: () => true };
  assert.equal(profile(loss).theme, 'loss');
  assert.equal(profile(loss).extinction, false);
  assert.equal(profile({ ...loss, survived: () => false }).extinction, true);
});
