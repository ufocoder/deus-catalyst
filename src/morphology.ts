import { newNiche, type Gait } from './game/locomotion.ts';
import type { World } from './world';

export const forms = [
  [
    'Листовидное тело',
    'Сегментированное тело',
    'Ленточное тело',
    'Крыловидное тело',
    'Веретенообразное тело',
    'Восьмирукий',
    'Перепончатый восьмирукий',
  ],
  ['Звезда', 'Медуза', 'Ветвистый полип', 'Розетка', 'Лучистый диск', 'Венечник'],
  ['Амёба', 'Колония пузырьков', 'Спираль', 'Веер', 'Сеть отростков', 'Плетёнка'],
] as const;

export type Form = (typeof forms)[number][number] | 'Зачаток тела';

// The first three decisions set the growth pattern. Each habitat favours
// different shapes, while all variants remain reachable on each planet.
export function bodyForm(home: World, choices: readonly number[], symmetry = choices[3]): Form {
  if (symmetry === undefined) return 'Зачаток тела';
  const [colony, roles, shell] = choices;
  if (symmetry === 3) return shell === 0 ? 'Венечник' : 'Плетёнка';
  const habitat =
    home.kind === 'giant' ? 1 : home.kind === 'icy' ? 2 : home.water === 0 ? 3 : home.gravity >= 10 ? 4 : 0;
  const family = symmetry < 0 ? (habitat + Math.max(0, roles)) % 3 : symmetry;
  if (family === 0 && roles === 1 && shell === 1 && colony >= 0)
    return colony === 1 ? 'Восьмирукий' : 'Перепончатый восьмирукий';
  const growth = (colony === 1 ? 2 : 0) + (roles === 1 ? 1 : roles === 2 ? 3 : 0) + (shell === 1 ? 2 : 0);
  return forms[family][(growth + habitat) % 5];
}

// These are later specializations of the bilateral body plan.
export const specializations = [
  'Планер',
  'Махокрыл',
  'Шестиног',
  'Панцирник',
  'Четырёхкрыл',
  'Ластокрыл',
  'Прямоход',
  'Парусник',
  'Светолов',
  'Аэростат',
] as const;
export type Specialization = (typeof specializations)[number];
const nicheIndex = 27;

export function canSpecialize(home: World, path: readonly number[]) {
  const base = bodyForm(home, path);
  return forms[0].slice(0, 5).some((name) => name === base);
}

export function movementOptions(home: World, path: readonly number[]): readonly Specialization[] {
  if (!canSpecialize(home, path)) return [];
  const icy = home.kind === 'icy';
  switch (path[nicheIndex]) {
    case 1:
      if (icy) return ['Ластокрыл', 'Шестиног', 'Панцирник', 'Светолов'];
      return ['Планер', 'Махокрыл', 'Четырёхкрыл', home.kind === 'giant' ? 'Аэростат' : 'Парусник'];
    case 2:
      if (home.kind === 'rocky') return ['Шестиног', 'Четырёхкрыл', 'Панцирник', 'Прямоход'];
      return ['Шестиног', icy ? 'Ластокрыл' : 'Четырёхкрыл', 'Панцирник'];
    default:
      return [];
  }
}

export function specialization(home: World, path: readonly number[]): Specialization | undefined {
  return movementOptions(home, path)[path[nicheIndex + 1]];
}

export type Habitat = 'water' | 'land' | 'air';
export function creatureHabitat(home: World, choices: readonly number[], stage = 10): Habitat {
  // The new habitat starts with the niche decision, not when its question opens.
  if (home.kind === 'rocky' && stage <= 6 && choices[nicheIndex] === undefined) return 'water';
  if (home.kind === 'giant') return 'air';
  if (home.kind === 'icy') return 'water';
  if (choices[nicheIndex] === 0) return 'water';
  if (choices[27] === newNiche) {
    const mode = gait(home, choices);
    if (mode === 'jet') return 'water';
    if (mode === 'winged') return 'air';
    return 'land';
  }
  const form = bodyForm(home, choices),
    movement = specialization(home, choices);
  if (movement === 'Шестиног' || movement === 'Панцирник' || movement === 'Прямоход') return 'land';
  if (movement === 'Ластокрыл') return 'water';
  if (movement) return 'air';
  if (form === 'Медуза' || form === 'Восьмирукий' || form === 'Перепончатый восьмирукий') return 'water';
  if (canSpecialize(home, choices)) {
    if (choices[27] === 1) return 'air';
    if (choices[27] === 2) return 'land';
  }
  if (form === 'Крыловидное тело' && choices.length > 27) return 'air';
  return home.water === 2 ? 'water' : 'land';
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
  if (form === 'Восьмирукий' || form === 'Перепончатый восьмирукий') return ['arms', 'jet', 'sole'];
  if (forms[1].some(f => f === form)) return ['rays', 'crab', 'piston', 'spider'];
  if (forms[2].some(f => f === form)) return ['sole', 'snake', 'roll', 'arms'];
  if (form === 'Сегментированное тело' || form === 'Ленточное тело') return ['many', 'snake', 'spider', 'winged'];
  return ['paws', 'hoof', home.gravity >= 10 ? 'upright' : 'jump', home.gravity >= 10 ? 'piston' : 'bird'];
}

export function gait(home: World, path: readonly number[]): Gait | undefined {
  return gaitOptions(home, path)[path[28]];
}

export function creatureForm(home: World, path: readonly number[]) {
  switch (gait(home, path)) {
    case 'spider': return 'Паукообразное';
    case 'paws': return 'Гребнехвост';
    case 'bird': return 'Веерокрыл';
  }
  return specialization(home, path) ?? bodyForm(home, path);
}

// Keep the underlying form stable: it also seeds the settlement and colour palette.
export function speciesName(form: ReturnType<typeof creatureForm>) {
  switch (form) {
    case 'Восьмирукий':
    case 'Перепончатый восьмирукий':
      return form + ' вид';
    case 'Паукообразное':
      return 'Паукообразный вид';
    default:
      return form;
  }
}
