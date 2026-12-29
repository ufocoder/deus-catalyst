import { msg, formatText } from './locales/index.ts';
import { newNiche, type Gait } from './game/locomotion.ts';
import type { World } from './world';

export const forms = [
  [
    msg.forms.leaf,
    msg.forms.segmented,
    msg.forms.ribbon,
    msg.forms.wing,
    msg.forms.spindle,
    msg.forms.octopus,
    msg.forms.webbedOctopus,
  ],
  [msg.forms.star, msg.forms.jellyfish, msg.forms.polyp, msg.forms.rosette, msg.forms.rayDisc, msg.forms.crown],
  [msg.forms.amoeba, msg.forms.bubbles, msg.forms.spiral, msg.forms.fan, msg.forms.network, msg.forms.braid],
] as const;

export type Form = (typeof forms)[number][number] | typeof msg.forms.embryo;

// The first three decisions set the growth pattern. Each habitat favours
// different shapes, while all variants remain reachable on each planet.
export function bodyForm(home: World, choices: readonly number[], symmetry = choices[3]): Form {
  if (symmetry === undefined) return msg.forms.embryo;
  const [colony, roles, shell] = choices;
  if (symmetry === 3) return shell === 0 ? msg.forms.crown : msg.forms.braid;
  const habitat =
    home.kind === 'giant' ? 1 : home.kind === 'icy' ? 2 : home.water === 0 ? 3 : home.gravity >= 10 ? 4 : 0;
  const family = symmetry < 0 ? (habitat + Math.max(0, roles)) % 3 : symmetry;
  if (family === 0 && roles === 1 && shell === 1 && colony >= 0)
    return colony === 1 ? msg.forms.octopus : msg.forms.webbedOctopus;
  const growth = (colony === 1 ? 2 : 0) + (roles === 1 ? 1 : roles === 2 ? 3 : 0) + (shell === 1 ? 2 : 0);
  return forms[family][(growth + habitat) % 5];
}

// These are later specializations of the bilateral body plan.
export const movementForms = [
  msg.forms.glider,
  msg.forms.flapper,
  msg.forms.sixLegged,
  msg.forms.armoured,
  msg.forms.fourWinged,
  msg.forms.flipper,
  msg.forms.upright,
  msg.forms.sail,
  msg.forms.lightTrap,
  msg.forms.balloon,
  msg.forms.yeti,
] as const;
// Slot 27 previously used 0–3. Only the new niche can decode an ice lineage.
export const iceNiche = 4;
const swimmers = ['iceSeal', 'deepSinger', 'iceWalker'] as const;
const reefAnimals = ['iceBorer', 'crystalCrab', 'lightWeaver'] as const;
export const iceForms = [...swimmers, ...reefAnimals] as const;
export type IceForm = typeof iceForms[number];

export function iceOptions(home: World, path: readonly number[]) {
  const shape = bodyForm(home, path);
  return canSpecialize(home, path) && shape !== msg.forms.segmented ? swimmers : reefAnimals;
}

export function iceForm(home: World, path: readonly number[]): IceForm | undefined {
  if (home.kind === 'icy' && path[nicheIndex] === iceNiche)
    return iceOptions(home, path)[path[nicheIndex + 1]];
}

export const specializations = [
  ...iceForms.map(id => msg.forms[id]),
  ...movementForms,
  msg.forms.halo,
  msg.forms.cloudWhale,
  msg.forms.thunder,
  msg.forms.skyReef,
  msg.forms.vortex,
  msg.forms.lightSail,
] as const;
export type Specialization = (typeof specializations)[number];
const nicheIndex = 27;

export function canSpecialize(home: World, path: readonly number[]) {
  const base = bodyForm(home, path);
  return forms[0].slice(0, 5).some((name) => name === base);
}

export function movementOptions(home: World, path: readonly number[], coldShore = false): readonly Specialization[] {
  if (!canSpecialize(home, path)) return [];
  const icy = home.kind === 'icy';
  switch (path[nicheIndex]) {
    case 1:
      if (icy) return [msg.forms.flipper, msg.forms.sixLegged, msg.forms.armoured, msg.forms.lightTrap];
      return [msg.forms.glider, msg.forms.flapper, msg.forms.fourWinged, home.kind === 'giant' ? msg.forms.balloon : msg.forms.sail];
    case 2:
      if (home.kind === 'rocky') {
        const shore = [msg.forms.sixLegged, msg.forms.fourWinged, msg.forms.armoured, msg.forms.upright];
        return coldShore ? [...shore, msg.forms.yeti] : shore;
      }
      return [msg.forms.sixLegged, icy ? msg.forms.flipper : msg.forms.fourWinged, msg.forms.armoured];
    default:
      return [];
  }
}

// The original three feeding strategies keep their indices in saved histories.
export function cloudOption(home: World, path: readonly number[]) {
  if (home.kind !== 'giant' || path[nicheIndex] !== 0) return;
  switch (bodyForm(home, path)) {
    case msg.forms.segmented:
    case msg.forms.spindle:
    case msg.forms.ribbon: return 'cloudWhale';
    case msg.forms.jellyfish:
    case msg.forms.braid:
    case msg.forms.octopus:
    case msg.forms.webbedOctopus: return 'thunder';
    case msg.forms.network:
    case msg.forms.polyp:
    case msg.forms.amoeba:
    case msg.forms.bubbles: return 'skyReef';
    case msg.forms.star:
    case msg.forms.rayDisc:
    case msg.forms.spiral:
    case msg.forms.crown: return 'vortex';
    case msg.forms.leaf:
    case msg.forms.fan:
    case msg.forms.rosette:
    case msg.forms.wing: return 'lightSail';
  }
}
export type CloudForm = NonNullable<ReturnType<typeof cloudOption>> | 'halo';

export function cloudForm(home: World, path: readonly number[]) {
  const option = cloudOption(home, path);
  const pick = path[nicheIndex + 1];
  if (pick === 4 && option === 'vortex') return 'halo';
  return pick === 3 ? option : undefined;
}

export function hasPhotosynthesis(home: World, path: readonly number[]) {
  return (home.kind !== 'icy' && path[5] === 0) || cloudForm(home, path) === 'lightSail';
}

export function specialization(home: World, path: readonly number[]): Specialization | undefined {
  const ice = iceForm(home, path);
  if (ice) return msg.forms[ice];
  if (home.kind === 'icy' && path[nicheIndex] === iceNiche &&
      iceOptions(home, path) === swimmers) return msg.forms.flipper;
  const cloud = cloudForm(home, path);
  if (cloud) return msg.forms[cloud];
  // Decode the full set of saved indices even if the star has since warmed up.
  return movementOptions(home, path, true)[path[nicheIndex + 1]];
}

export type Habitat = 'water' | 'land' | 'air';
export function creatureHabitat(home: World, choices: readonly number[], stage = 10): Habitat {
  // The new habitat starts with the niche decision, not when its question opens.
  if (home.kind === 'rocky' && stage <= 6 && choices[nicheIndex] === undefined) return 'water';
  if (home.kind === 'giant') return 'air';
  if (home.kind === 'icy') return iceForm(home, choices) === 'iceWalker' ? 'land' : 'water';
  if (choices[nicheIndex] === 0) return 'water';
  if (choices[27] === newNiche) {
    const mode = gait(home, choices);
    if (mode === 'jet') return 'water';
    if (mode === 'winged') return 'air';
    return 'land';
  }
  const form = bodyForm(home, choices),
    movement = specialization(home, choices);
  if (movement === msg.forms.sixLegged || movement === msg.forms.armoured || movement === msg.forms.upright || movement === msg.forms.yeti) return 'land';
  if (movement === msg.forms.flipper) return 'water';
  if (movement) return 'air';
  if (form === msg.forms.jellyfish || form === msg.forms.octopus || form === msg.forms.webbedOctopus) return 'water';
  if (canSpecialize(home, choices)) {
    if (choices[27] === 1) return 'air';
    if (choices[27] === 2) return 'land';
  }
  if (form === msg.forms.wing && choices.length > 27) return 'air';
  return home.water === 2 ? 'water' : 'land';
}

// The rocky shore option describes crevices only for bodies using the specialization route.
export function rockShelters(home: World, choices: readonly number[]) {
  return home.kind === 'rocky' && choices[nicheIndex] === 2 && canSpecialize(home, choices)
    && creatureHabitat(home, choices) === 'land';
}

export type HabitatScene = 'first-shore' | 'first-flight';

export function habitatScene(home: World, before: readonly number[], after: readonly number[]): HabitatScene | undefined {
  // A later choice of gait can also change the habitat, e.g. wings on a rocky shore.
  const decided = [nicheIndex, nicheIndex + 1].some(i => before[i] === undefined && after[i] >= 0);
  if (!decided) return;
  const from = creatureHabitat(home, before, 6);
  const to = creatureHabitat(home, after, 6);
  if (from === 'water' && to === 'land') return 'first-shore';
  if (from !== 'air' && to === 'air') return 'first-flight';
}

export function gaitOptions(home: World, path: readonly number[]): Gait[] {
  if (path[27] !== newNiche) return [];
  const form = bodyForm(home, path);
  if (home.kind === 'giant') return ['sail', 'jet', 'winged'];
  if (home.kind === 'icy') return ['jet', 'arms', 'piston', 'crab'];
  if (form === msg.forms.octopus || form === msg.forms.webbedOctopus) return ['arms', 'jet', 'sole'];
  if (forms[1].some(f => f === form)) return ['rays', 'crab', 'piston', 'spider', 'kamnezvon'];
  if (forms[2].some(f => f === form)) return ['sole', 'snake', 'roll', 'arms', 'echolov'];
  if (form === msg.forms.segmented || form === msg.forms.ribbon) return ['many', 'snake', 'spider', 'winged', 'climber'];
  return ['paws', 'hoof', home.gravity >= 10 ? 'upright' : 'jump', home.gravity >= 10 ? 'piston' : 'bird', 'climber'];
}

export function gait(home: World, path: readonly number[]): Gait | undefined {
  return gaitOptions(home, path)[path[28]];
}

export function creatureForm(home: World, path: readonly number[]) {
  switch (gait(home, path)) {
    case 'spider': return msg.forms.spider;
    case 'kamnezvon': return msg.forms.kamnezvon;
    case 'echolov': return msg.forms.echolov;
    case 'paws': return msg.forms.combTail;
    case 'bird': return msg.forms.fanWing;
    case 'climber': return msg.forms.climber;
  }
  return specialization(home, path) ?? bodyForm(home, path);
}

// Keep the underlying form stable: it also seeds the settlement and colour palette.
export function speciesName(form: ReturnType<typeof creatureForm>) {
  switch (form) {
    case msg.forms.octopus:
      return formatText(msg.morphology.octopusSpecies, { form });
    case msg.forms.spider:
      return msg.morphology.spiderSpecies;
    default:
      return form;
  }
}
