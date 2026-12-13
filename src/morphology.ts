import type { World } from './world';

export const forms = [
  [
    'Листовидное тело',
    'Сегментированное тело',
    'Ленточное тело',
    'Крыловидное тело',
    'Веретенообразное тело',
  ],
  ['Звезда', 'Медуза', 'Ветвистый полип', 'Розетка', 'Лучистый диск'],
  ['Амёба', 'Колония пузырьков', 'Спираль', 'Веер', 'Сеть отростков'],
] as const;

export type Form = (typeof forms)[number][number] | 'Зачаток тела';

// The first three decisions set the growth pattern. Each habitat favours
// different shapes, while all five variants remain reachable on each planet.
export function bodyForm(home: World, choices: readonly number[], symmetry = choices[3]): Form {
  if (symmetry === undefined) return 'Зачаток тела';
  const [colony, roles, shell] = choices;
  const habitat =
    home.kind === 'giant' ? 1 : home.kind === 'icy' ? 2 : home.water === 0 ? 3 : home.gravity >= 10 ? 4 : 0;
  const family = symmetry < 0 ? (habitat + Math.max(0, roles)) % 3 : symmetry;
  const growth = (colony === 1 ? 2 : 0) + (roles === 1 ? 1 : roles === 2 ? 3 : 0) + (shell === 1 ? 2 : 0);
  return forms[family][(growth + habitat) % 5];
}
