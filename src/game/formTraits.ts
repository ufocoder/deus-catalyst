import { msg, formatText } from '../locales/index.ts';
import { bodyForm, creatureForm } from '../morphology.ts';
import type { World } from '../world.ts';

export type FormId = Exclude<keyof typeof msg.forms, 'embryo'>;
type Trigger = [turn: number, choice: number, stat: 'vitality' | 'ecosystem' | 'mutability'];

// Episode 3 turn and choice numbers are one-based, just like the controls.
export const formRules: Record<FormId, [Trigger, Trigger]> = {
  leaf: [[2, 1, 'ecosystem'], [3, 3, 'vitality']],
  segmented: [[4, 2, 'mutability'], [9, 1, 'vitality']],
  ribbon: [[3, 3, 'mutability'], [1, 3, 'vitality']],
  wing: [[4, 2, 'vitality'], [3, 2, 'mutability']],
  spindle: [[2, 2, 'ecosystem'], [2, 3, 'mutability']],
  octopus: [[1, 3, 'ecosystem'], [11, 1, 'vitality']],
  webbedOctopus: [[2, 3, 'ecosystem'], [4, 2, 'vitality']],
  star: [[9, 3, 'vitality'], [5, 1, 'ecosystem']],
  jellyfish: [[3, 3, 'ecosystem'], [4, 3, 'vitality']],
  polyp: [[1, 2, 'ecosystem'], [5, 2, 'vitality']],
  rosette: [[7, 1, 'mutability'], [1, 3, 'ecosystem']],
  rayDisc: [[8, 3, 'vitality'], [3, 3, 'mutability']],
  crown: [[2, 2, 'vitality'], [4, 3, 'ecosystem']],
  amoeba: [[1, 3, 'mutability'], [11, 1, 'ecosystem']],
  bubbles: [[3, 1, 'vitality'], [4, 2, 'mutability']],
  spiral: [[1, 1, 'ecosystem'], [5, 3, 'mutability']],
  fan: [[2, 3, 'vitality'], [3, 3, 'ecosystem']],
  network: [[7, 1, 'vitality'], [9, 1, 'mutability']],
  braid: [[4, 3, 'mutability'], [7, 3, 'vitality']],
  glider: [[16, 2, 'ecosystem'], [19, 1, 'vitality']],
  flapper: [[17, 1, 'mutability'], [18, 2, 'ecosystem']],
  sixLegged: [[19, 2, 'vitality'], [20, 1, 'ecosystem']],
  armoured: [[20, 1, 'vitality'], [16, 2, 'ecosystem']],
  fourWinged: [[25, 2, 'mutability'], [24, 2, 'ecosystem']],
  flipper: [[17, 1, 'ecosystem'], [16, 3, 'mutability']],
  upright: [[26, 1, 'vitality'], [20, 3, 'vitality']],
  climber: [[16, 3, 'vitality'], [19, 2, 'ecosystem']],
  sail: [[19, 2, 'ecosystem'], [16, 3, 'vitality']],
  lightTrap: [[18, 1, 'ecosystem'], [19, 3, 'vitality']],
  balloon: [[18, 1, 'vitality'], [16, 2, 'mutability']],
  spider: [[20, 1, 'ecosystem'], [17, 1, 'vitality']],
  combTail: [[19, 3, 'vitality'], [17, 1, 'ecosystem']],
  fanWing: [[16, 2, 'mutability'], [18, 1, 'ecosystem']],
  halo: [[18, 1, 'ecosystem'], [16, 2, 'vitality']],
  cloudWhale: [[19, 1, 'ecosystem'], [16, 1, 'vitality']],
  thunder: [[17, 2, 'mutability'], [19, 1, 'ecosystem']],
  skyReef: [[19, 1, 'vitality'], [17, 1, 'mutability']],
  vortex: [[18, 2, 'ecosystem'], [20, 1, 'vitality']],
  lightSail: [[18, 1, 'mutability'], [16, 3, 'ecosystem']],
  yeti: [[16, 3, 'ecosystem'], [16, 2, 'vitality']],
  iceSeal: [[26, 2, 'ecosystem'], [16, 2, 'vitality']],
  deepSinger: [[19, 2, 'mutability'], [16, 1, 'ecosystem']],
  iceWalker: [[17, 1, 'vitality'], [19, 2, 'ecosystem']],
  iceBorer: [[18, 2, 'ecosystem'], [16, 2, 'mutability']],
  crystalCrab: [[19, 3, 'mutability'], [20, 3, 'ecosystem']],
  lightWeaver: [[20, 2, 'mutability'], [19, 3, 'ecosystem']],
  kamnezvon: [[20, 1, 'vitality'], [17, 1, 'mutability']],
  echolov: [[19, 2, 'ecosystem'], [16, 2, 'vitality']],
};

const byName = new Map((Object.keys(formRules) as FormId[]).map(id => [msg.forms[id], id]));
const strength = 3;

function detail(id: FormId, side: number, amount = side === 0 ? strength : -strength) {
  const [, , stat] = formRules[id][side];
  return msg.formTraits[id][side] + ' · ' + msg.indicators.stats[stat].short + ' ' + (amount > 0 ? '+' : '') + amount;
}

export function traitSummary(key: string) {
  if (!Object.hasOwn(formRules, key)) return [];
  const id = key as FormId;
  return formRules[id].map(([turn, choice], side) =>
    formatText(msg.formTrigger, { turn, choice }) + ' · ' + detail(id, side));
}

export function bodySummary(home: World, path: readonly number[]) {
  const id = byName.get(bodyForm(home, path));
  return id ? traitSummary(id) : [];
}

export function formEffect(home: World, path: readonly number[], turn: number, option: number) {
  if (option < 0) return;
  const id = byName.get(creatureForm(home, path));
  if (!id) return;
  const rules = formRules[id];
  const side = rules.findIndex(([when, pick]) => when === turn && pick === option + 1);
  if (side < 0) return;
  return { stat: rules[side][2], delta: side === 0 ? strength : -strength,
    describe: (amount: number) => detail(id, side, amount) };
}

// Before a future specialization is known, allow any matching bonus in the optimistic bound.
const bonuses = Object.values(formRules).map(([bonus]) => bonus);
export function possibleFormGain(turn: number, stat: string) {
  return bonuses.some(([when, , key]) => when === turn && stat === key) ? strength : 0;
}

// Preview only a new specialization, not the ancestor whose triggers have passed.
export function specializationHint(home: World, path: readonly number[], pick: number) {
  const next = path.slice();
  next[28] = pick;
  const form = creatureForm(home, next);
  if (form === bodyForm(home, path)) return;
  const id = byName.get(form);
  if (id) {
    const [pro, con] = msg.formTraits[id];
    return form + ' · + ' + pro + ' / − ' + con;
  }
}

export function evolvedForm(home: World, path: readonly number[]) {
  return byName.get(creatureForm(home, path));
}
