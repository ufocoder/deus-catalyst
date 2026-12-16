import type { Population, Stat, Step } from './types.ts';
export const descriptions: Record<Stat, string> = {
  energy:
    'Энергия запускает реакции. Если её слишком мало, сборка молекул останавливается. Избыток тепла может разрушить непрочные цепочки.',
  concentration:
    'Чем больше органики в воде, тем чаще встречаются молекулы. Для сборки первых цепочек нужно хотя бы 34 единицы органики.',
  complexity:
    'Показывает, насколько сложные цепочки удалось собрать. Чтобы сохранить наследственную информацию на этапе отбора цепочек, нужно хотя бы 50.',
  stability:
    'Помогает цепочкам и оболочкам пережить нагрев, излучение и деление. При сильном нагреве раствора после хода должно остаться хотя бы 45.',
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

export const chemistryStats: { id: Stat; label: string; short: string; color: string }[] = [
  { id: 'energy', label: 'Энергия для реакций', short: 'Энергия', color: 'cyan' },
  { id: 'concentration', label: 'Концентрация органики', short: 'Органика', color: 'blue' },
  { id: 'complexity', label: 'Сложность молекул', short: 'Сложность', color: 'orange' },
  { id: 'stability', label: 'Устойчивость молекул', short: 'Устойчивость', color: 'ice' },
];
export const biologyStats: {
  id: keyof Population;
  label: string;
  short: string;
  color: string;
}[] = [
  { id: 'vitality', label: 'Живучесть вида', short: 'Живучесть', color: 'cyan' },
  { id: 'mutability', label: 'Скорость адаптации', short: 'Адаптация', color: 'blue' },
  { id: 'ecosystem', label: 'Запасы пищи', short: 'Ресурсы', color: 'ice' },
  { id: 'intellect', label: 'Способность учиться', short: 'Обучение', color: 'orange' },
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
