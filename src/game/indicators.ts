import type { Population, Stat, Step } from './types.ts';
export const descriptions: Record<Stat, string> = {
  energy:
    'Энергия запускает реакции. Если её слишком мало, сборка молекул останавливается. Избыток тепла может разрушить непрочные цепочки.',
  concentration:
    'Чем больше органики в воде, тем чаще молекулы встречаются и образуют цепочки.',
  complexity:
    'Показывает, насколько сложные цепочки удалось собрать. От этого зависит, смогут ли они хранить наследственную информацию.',
  stability:
    'Помогает цепочкам и оболочкам пережить нагрев, излучение и деление.',
  vitality:
    'Способность популяции пережить голод, болезни и катастрофы. Запасы пищи и забота о потомстве помогают виду выжить.',
  mutability:
    'Способность вида меняться вслед за средой. Освоение новых мест обитания и способов питания повышает адаптивность.',
  intellect:
    'Способность запоминать удачные приёмы и передавать их другим. Когда особи действуют вместе, молодые учатся у взрослых.',
  ecosystem:
    'Запасы пищи для твоего вида. Если популяция растёт быстрее, чем восстанавливаются запасы, ей грозит голод.',
};

export const traitEffects: Record<string, string> = {
  ТЕРМОФИЛ: 'Устойчивость к жаре даёт +10 к скорости адаптации при смене климата.',
  КРИОФИЛ:
    'Приспособленность к холоду даёт +8 к способности учиться при смене климата и при извержении супервулкана.',
  'ЛИПИДНЫЙ МАГНАТ': 'Прочная оболочка клеток даёт +20 к живучести вида во время эпидемии.',
  'УСТОЙЧИВОСТЬ К ИЗЛУЧЕНИЮ': 'Защита от излучения даёт +15 к живучести вида при всплеске радиации.',
  ГИПЕРМУТАТОР: 'Частые мутации дают +5 к адаптации за ход. С появлением нейронов они также снижают обучение на 1 за ход.',
};

// Only the current reading and its own marker determine the meter colour.
// Forecasts describe the individual choices, not the current reading.
export function statStatus(value: number, target?: number, hot = false) {
  if (hot) return 'hot';
  if (target === undefined) return 'neutral';
  return value >= target ? 'reached' : 'below';
}

export const chemistryStats: { id: Stat; label: string; short: string }[] = [
  { id: 'energy', label: 'Энергия для реакций', short: 'Энергия' },
  { id: 'concentration', label: 'Концентрация органики', short: 'Органика' },
  { id: 'complexity', label: 'Сложность молекул', short: 'Сложность' },
  { id: 'stability', label: 'Устойчивость молекул', short: 'Устойчивость' },
];
export const biologyStats: {
  id: keyof Population;
  label: string;
  short: string;
}[] = [
  { id: 'vitality', label: 'Живучесть вида', short: 'Живучесть' },
  { id: 'mutability', label: 'Скорость адаптации', short: 'Адаптация' },
  { id: 'ecosystem', label: 'Запасы пищи', short: 'Запасы пищи' },
  { id: 'intellect', label: 'Способность учиться', short: 'Обучение' },
];

const cellStats = biologyStats.filter(stat => stat.id !== 'ecosystem' && stat.id !== 'intellect');
const colonyStats = biologyStats.filter(stat => stat.id !== 'intellect');

export function biologyStatsAt(route: readonly Step[], index: number) {
  const colony = route[0]?.chapter === 2 ? 5 : route.findIndex(step => step.stage === 1 && step.phase === 1);
  const neurons = route.findIndex(step => step.stage === 3 && step.phase === 0);
  if (colony < 0 || index < colony) return cellStats;
  if (neurons < 0 || index < neurons) return colonyStats;
  return biologyStats;
}

export const planetNames = { rocky: 'Каменистая планета', icy: 'Ледяная планета', giant: 'Газовый гигант' };
