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

export function traitEffects(traits: readonly string[], kind: keyof typeof planetNames) {
  const effects: [number, string][] = [];
  if (traits.includes('ТЕРМОФИЛ')) effects.push([10, 'к адаптации при смене климата']);
  if (traits.includes('КРИОФИЛ')) effects.push([8, kind === 'giant'
    ? 'к обучению при смене климата'
    : 'к обучению при смене климата и при извержении супервулкана']);
  if (traits.includes('ЛИПИДНЫЙ МАГНАТ')) effects.push([20, 'к живучести во время эпидемии']);
  if (traits.includes('УСТОЙЧИВОСТЬ К ИЗЛУЧЕНИЮ')) effects.push([15, 'к живучести при всплеске радиации']);
  if (traits.includes('ГИПЕРМУТАТОР')) {
    effects.push([5, 'к адаптации каждый ход'], [-1, 'к обучению каждый ход после появления нейронов']);
  }
  return effects;
}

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
