import type { Choice, Stats, Step } from './types.ts';
import type { System } from '../world.ts';

export const novaGoal = { complexity: 60, stability: 40, concentration: 35 } as const;

export const novaMission = [
  'До последней вспышки',
  'Первая клетка здесь появиться не успеет. Собери сложные молекулы и укрой их в обломках. Если они переживут взрыв, следующая система получит запас органики.',
];

export const novaSteps: Step[] = [
  {
    title: 'Углеродная пыль',
    scene: 'space',
    text: 'Вокруг молодой планеты кружат обломки. Свет голубой звезды разрушает молекулы на открытых поверхностях. Где накопить органику?',
    choices: [
      { label: 'Собрать пыль в тени обломков', effect: { concentration: 18, stability: 8 }, note: 'В тени скопилась углеродная пыль.' },
      { label: 'Смешать пыль со льдом', effect: { concentration: 8, complexity: 8, stability: 12 }, note: 'Лёд удержал небольшие молекулы рядом.' },
      { label: 'Оставить пыль на свету', effect: { energy: 15, stability: -22, complexity: 12 }, note: 'Свет ускорил реакции, но разрушил часть связей.' },
    ],
  },
  {
    title: 'Первые цепочки',
    scene: 'polymer',
    text: 'Молекулы осели на пылинках. Энергия помогает собирать цепочки, но сильное излучение рвёт слабые связи. Как поступить с молекулами?',
    choices: [
      { label: 'Облучить пыль ультрафиолетом', effect: { complexity: 30, stability: -28 }, note: 'Возникли длинные, но хрупкие цепочки.' },
      { label: 'Слегка прогреть минеральные зёрна', effect: { complexity: 22, energy: -10, concentration: -5 }, note: 'На поверхности зёрен образовались новые связи.' },
      { label: 'Сохранить вещества во льду', effect: { stability: 16, complexity: 4 }, note: 'В холоде сохранились в основном простые молекулы.' },
    ],
  },
  {
    title: 'Убежище для молекул',
    scene: 'space',
    text: 'Скоро звезда вспыхнет сверхновой. Ударная волна разметёт обломки по космосу. Как защитить цепочки?',
    choices: [
      { label: 'Запечатать их в порах камня', effect: { stability: 22, concentration: -10 }, note: 'В узких порах укрылась часть органики.' },
      { label: 'Нарастить ледяную корку', effect: { stability: 8, concentration: 5 }, note: 'Лёд принял на себя первый удар.' },
      { label: 'Оставить цепочки в облаке пыли', effect: { complexity: 10, stability: -32 }, note: 'На открытых зёрнах цепочки остались без защиты.' },
    ],
  },
];

export function novaDuration(world: System, waiting: boolean) {
  return (world.lifetime - world.initialAge) * (waiting ? 0.45 : 0.3);
}

export function novaTurn(world: System, stats: Stats, choice: Choice, waiting: boolean) {
  const duration = novaDuration(world, waiting);
  const next = { ...stats };
  const timely = duration < world.remaining;
  if (timely) {
    for (const key of ['energy', 'concentration', 'complexity', 'stability'] as const)
      next[key] = Math.max(0, Math.min(100, stats[key] + (choice.effect[key] ?? 0)));
  }
  return { stats: next, duration, timely };
}

export function novaOutcome(s: Stats) {
  if (s.complexity < novaGoal.complexity) return { bonus: 0, message: 'К моменту взрыва сложные цепочки так и не сформировались.' };
  if (s.stability < novaGoal.stability) return { bonus: 0, message: 'Вспышка разрушила непрочные связи. От цепочек остались лишь простые молекулы.' };
  if (s.concentration < novaGoal.concentration) return { bonus: 0, message: 'Ударная волна рассеяла редкие молекулы. Их не хватило, чтобы обогатить новое облако.' };
  const bonus = s.stability >= 60 && s.concentration >= 50 ? 15 : 10;
  return { bonus, message: 'Часть цепочек пережила взрыв внутри обломков. Спустя миллионы лет из обогащённого ими облака родится новая звезда.' };
}
