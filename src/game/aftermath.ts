import type { Stat, Step } from './types.ts';

export const captions = {
  storm: 'Буря разрывает обитаемый слой облаков',
  uniform: 'Одинаковые клетки не пережили перемену условий',
  climate: 'Холодное течение вытесняет тёплые воды',
  heat: 'Жар разрывает связи в молекулярной цепочке',
  dilute: 'Течение уносит отдельные молекулы далеко друг от друга',
  fragments: 'В растворе остались короткие обрывки цепочек',
  energy: 'В остывшем растворе погасли последние очаги реакций',
  vapor: 'Капли падают в горячие слои облаков и испаряются',
  frost: 'Вместо капель в верхних облаках образуются кристаллы льда',
  escape: 'Звёздный ветер уносит сорванную атмосферу',
  drought: 'Горячее светило над растрескавшимся дном озера',
  greenhouse: 'Раскалённая поверхность под плотным слоем пара',
  empty: 'Пустые оболочки без наследственного материала',
  leak: 'Из разрыва оболочки уходят молекулы',
  division: 'При делении фрагменты цепочки оказались в разных пузырьках',
  mutation: 'В копии наследственной цепочки появились пропуски и ошибки',
  starvation: 'Внутри оболочки иссяк запас питательных веществ',
  deep: 'Свет не доходит до колонии в глубине',
  cloudFamine: 'В облаках остались лишь пустые оболочки планктона',
  famine: 'Опустевшие кормовые угодья и погибший риф',
  infection: 'Очаг инфекции в колонии',
  rupture: 'Осколки клеточных оболочек',
  impact: 'Падение кометы',
  eruption: 'Извержение вулкана',
  radiation: 'Звёздная вспышка',
  ice: 'Замёрзшие водоёмы',
  extinction: 'Опустевшие места обитания',
  nova: 'Взрыв сверхновой',
  expansion: 'Расширение звезды',
};
export type AftermathScene = keyof typeof captions;

export function loss(art: AftermathScene, reason: string, ...critical: Stat[]) {
  return { art, reason, critical };
}

export function populationScene(step: Pick<Step, 'stage' | 'phase' | 'era'>, fallback: AftermathScene): AftermathScene {
  if (step.era === 'comet') return 'impact';
  if (step.era === 'radiation' || step.era === 'eruption') return step.era;
  if (step.stage === 8 && step.phase === 3) return 'infection';
  if (step.stage === 8 && step.phase === 0) return 'climate';
  if (step.stage === 8 && step.phase === 1) return 'famine';
  return fallback;
}

const depleted: Record<Stat, AftermathScene> = {
  energy: 'energy', concentration: 'dilute', complexity: 'fragments', stability: 'fragments',
  ecosystem: 'famine', vitality: 'extinction', mutability: 'extinction', intellect: 'extinction',
};

export function depletionScene(id: Stat, step: Step, stress: boolean): AftermathScene {
  if (stress && id === 'stability') return 'radiation';
  if (id === 'stability' && (step.scene === 'cell' || step.scene === 'lineage')) return 'rupture';
  return populationScene(step, depleted[id]);
}

export function cloudScene(cause: AftermathScene): AftermathScene {
  if (cause === 'famine') return 'cloudFamine';
  if (cause === 'eruption' || cause === 'climate') return 'storm';
  return cause;
}
