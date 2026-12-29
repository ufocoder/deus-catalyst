import { msg, formatText } from '../locales/index.ts';
import type { FormId } from './formTraits.ts';

export type FormLegacy = { id: FormId; benefit?: number; cost?: number };
type Meter = 0 | 1 | 2 | 3;
type Pair = [Meter, Meter];
type CityMeter = Meter | 4;
type Profile = [Pair, Pair, Pair, Pair, [CityMeter, CityMeter]];
// Each pair gives the skill to invest in and the resource to protect.
// Mind: reasoning, language, cohesion, culture. Community: cohesion, freedom, order, welfare.
// Settlement and living finale: food, craft, trade, trust. Cities: science, unity, cities, signals, energy.
export const profiles: Record<FormId, Profile> = {
  leaf:          [[3,2],[3,2],[0,1],[0,3],[4,2]],
  segmented:     [[2,1],[2,0],[1,2],[1,3],[2,3]],
  ribbon:        [[0,2],[1,3],[2,0],[2,1],[4,2]],
  wing:          [[1,2],[1,2],[2,1],[2,0],[3,4]],
  spindle:       [[0,3],[3,0],[0,2],[2,0],[4,2]],
  octopus:       [[0,2],[1,2],[1,3],[1,0],[0,1]],
  webbedOctopus: [[2,0],[0,3],[0,1],[0,2],[2,4]],
  star:          [[0,1],[1,0],[1,2],[3,2],[2,3]],
  jellyfish:     [[2,0],[3,2],[0,1],[2,1],[4,0]],
  polyp:         [[3,1],[2,1],[0,2],[1,2],[2,3]],
  rosette:       [[1,0],[0,3],[3,0],[2,0],[3,4]],
  rayDisc:       [[1,2],[2,1],[2,0],[3,1],[3,2]],
  crown:         [[0,3],[3,1],[0,1],[0,2],[2,4]],
  amoeba:        [[0,2],[1,2],[0,1],[1,3],[0,2]],
  bubbles:       [[2,3],[0,2],[3,1],[0,1],[4,1]],
  spiral:        [[3,0],[2,3],[0,1],[1,0],[4,2]],
  fan:           [[1,0],[3,1],[0,2],[0,3],[4,3]],
  network:       [[1,0],[0,2],[2,3],[3,1],[3,0]],
  braid:         [[2,1],[0,1],[1,2],[3,2],[1,3]],
  glider:        [[0,2],[1,0],[2,3],[2,1],[4,2]],
  flapper:       [[1,3],[1,3],[2,0],[2,0],[3,4]],
  sixLegged:     [[2,3],[2,3],[2,0],[1,0],[2,4]],
  armoured:      [[2,0],[2,1],[3,2],[3,0],[2,4]],
  fourWinged:    [[2,3],[0,3],[2,1],[3,1],[1,4]],
  flipper:       [[0,2],[1,2],[2,1],[2,3],[4,2]],
  upright:       [[0,2],[1,3],[1,0],[1,3],[0,1]],
  climber:       [[3,2],[2,0],[1,2],[0,2],[2,4]],
  sail:          [[1,2],[1,3],[2,1],[2,3],[4,2]],
  lightTrap:     [[1,2],[3,0],[0,3],[0,2],[3,1]],
  balloon:       [[3,0],[3,1],[0,2],[0,1],[4,3]],
  spider:        [[3,2],[2,1],[1,0],[3,0],[2,4]],
  combTail:      [[2,1],[2,3],[3,0],[1,2],[1,4]],
  fanWing:       [[0,3],[1,3],[2,1],[2,0],[0,4]],
  halo:          [[2,0],[2,1],[0,2],[0,1],[3,4]],
  cloudWhale:    [[2,3],[0,3],[0,1],[0,3],[4,2]],
  thunder:       [[1,2],[2,0],[2,3],[1,3],[0,3]],
  skyReef:       [[2,1],[0,1],[3,2],[3,2],[2,1]],
  vortex:        [[0,2],[3,0],[0,3],[2,3],[4,1]],
  lightSail:     [[0,3],[3,2],[0,1],[0,2],[4,2]],
  yeti:          [[3,0],[3,1],[0,2],[3,0],[4,2]],
  iceSeal:       [[3,2],[3,1],[0,2],[0,1],[4,2]],
  deepSinger:    [[1,3],[0,3],[2,0],[3,0],[3,2]],
  iceWalker:     [[0,2],[1,3],[2,0],[2,1],[2,4]],
  iceBorer:      [[0,1],[3,1],[1,2],[0,2],[2,4]],
  crystalCrab:   [[2,0],[2,3],[3,1],[3,2],[2,4]],
  lightWeaver:   [[1,2],[0,1],[3,0],[2,3],[3,1]],
  kamnezvon:     [[0,2],[2,1],[1,2],[1,0],[0,2]],
  echolov:       [[1,3],[0,2],[2,1],[3,0],[3,4]],
};

export const legacyStrength = 2;
export function freshLegacy(id?: FormId) {
  return id && Object.hasOwn(profiles, id) ? { formLegacy: { id } } : {};
}

export type Stage = 4 | 5 | 6 | 7 | 'city';
const projectStrength = 1;
const column = (stage: Stage) => stage === 'city' ? 4 : stage - 4;

// Only mutate a fresh score vector. A capped gain does not spend the bonus.
// The two traits can fire together when a decision trades one resource for another.
export function applyLegacy(state: { formLegacy?: FormLegacy }, stage: Stage, before: readonly number[], scores: number[], waiting = false) {
  const prior = state.formLegacy;
  if (waiting || !prior || !Object.hasOwn(profiles, prior.id)) return {};
  const [good, weak] = profiles[prior.id][column(stage)];
  const next = { ...prior };
  const strength = stage === 'city' ? projectStrength : legacyStrength;
  if (!prior.benefit && scores[good] > before[good] && scores[good] < 100) {
    next.benefit = Math.min(strength, 100 - scores[good]);
    scores[good] += next.benefit;
  }
  if (!prior.cost && scores[weak] < before[weak] && scores[weak] > 0) {
    next.cost = Math.min(strength, scores[weak]);
    scores[weak] -= next.cost;
  }
  return { formLegacy: next };
}

export function legacyNote(before: { formLegacy?: FormLegacy }, after: { formLegacy?: FormLegacy }, stage: Stage, labels: string[]) {
  const prev = before.formLegacy, next = after.formLegacy;
  if (!next || !prev || !Object.hasOwn(profiles, next.id)) return '';
  const [good, weak] = profiles[next.id][column(stage)];
  const [pro, con] = msg.formTraits[next.id];
  return [next.benefit && !prev.benefit && pro + ' · ' + labels[good] + ' +' + next.benefit,
    next.cost && !prev.cost && con + ' · ' + labels[weak] + ' −' + next.cost].filter(Boolean).join(' / ');
}

export function legacySummary(id: string) {
  if (!Object.hasOwn(profiles, id)) return [];
  const f = msg.mind.faculties, t = msg.community.traits, r = msg.foundation.resources, d = msg.cities.domains;
  const town = [r.food, r.craft, r.trade, r.trust];
  const labels = [[f.intellect, f.language, f.cohesion, f.culture], [t.cohesion, t.freedom, t.order, t.welfare],
    town, town, [d.science, d.unity, msg.tabs.cities, d.communication, d.energy]];
  return profiles[id as FormId].map(([good, weak], i) => formatText(msg.formLegacy.stages[i],
    { good: labels[i][good], weak: labels[i][weak], amount: i === 4 ? projectStrength : legacyStrength }));
}
