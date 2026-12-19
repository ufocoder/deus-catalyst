import { settlementStart } from './mindPeriods.ts';
import type { Era, Step, View, Stats, Stat } from './types';
import type { Report } from './progress';

import type { World } from '../world';

export type Impact = 'comet' | 'meteor' | 'fragments';

export function impactFor(kind: World['kind'], episode: 1 | 2, step: number, era: Era | undefined, choice: number): Impact | undefined {
  if (episode === 2) {
    if (era !== 'comet') return;
    if (choice === 1) return 'fragments';
    if (choice === 2) return 'comet';
    return;
  }
  if (step === 0 && choice === 2 && kind !== 'giant') return 'meteor';
  if (step === 3 && choice === 0) return 'comet';
  if (step === 3 && choice === 1 && kind === 'rocky') return 'fragments';
}

type ObservationMode = View | 'star';

export function hasCellScene(step?: Step) {
  return step?.scene === 'cell' || step?.scene === 'lineage';
}

export function turnFocus<T extends string>(tabs: readonly T[], source?: T, completed?: string) {
  return source ?? tabs.find(tab => tab === completed);
}

export function evolutionFocus(
  episode: 1 | 2, steps: readonly Step[], index: number,
  target?: ObservationMode, news?: ObservationMode,
): ObservationMode | undefined {
  // The new tab takes priority even when a system event occurs on the same turn.
  const cell = episode === 1 ? hasCellScene(steps[index]) : steps[index]?.view === 'cell';
  if (episode === 1 && cell && !hasCellScene(steps[index - 1])) return 'cell';
  return target ?? (cell ? 'cell' : news);
}

const hazards = {
  debris: { tab: 'star', title: 'Поток обломков' },
  escape: { tab: 'planet', title: 'Потеря атмосферы' },
  freeze: { tab: 'planet', title: 'Похолодание' },
  impurities: { tab: 'cell', title: 'Вредные примеси' },
  competition: { tab: 'cell', title: 'Конкуренция за пищу' },
  predator: { tab: 'cell', title: 'Нападение хищника' },
  tear: { tab: 'cell', title: 'Разрыв колонии' },
  epidemic: { tab: 'creature', title: 'Эпидемия' },
} as const;

// Use the same event for the warning, focus and animation, even if
// a neighbouring planet also affects the current decision.
export function observationHazard(
  step: Step,
  influence?: { danger: boolean; debris?: boolean },
  warning?: { title: string; escape?: boolean; freeze?: boolean },
) {
  const effect = step.hazard ?? (warning?.escape ? 'escape' : warning?.freeze ? 'freeze'
    : influence?.debris ? 'debris' : undefined);
  if (!effect) return;
  const {tab,title} = hazards[effect];
  return {effect, tab, title: step.hazard === 'freeze' ? step.title : title};
}

export function lifeStage(steps: readonly Step[], index: number) {
  // Environmental events temporarily change the subject, not the organism.
  for (let i = index; i >= 0; i--) {
    const mode = steps[i]?.view;
    if (mode === 'cell' || mode === 'creature') return mode;
  }
  return 'cell' as const;
}

// The next prompt may concern a different subject even though nothing happened to it.
export function animationSubject(completed: View, life: 'cell' | 'creature', era: Era): View | undefined {
  // A new hazard belongs to its observation tab, never to the preceding choice's cutscene.
  if (era === 'comet' || era === 'eruption' || era === 'radiation') return undefined;
  return completed === 'planet' ? 'planet' : life;
}

export function canBlendFrames(previous: View, next: View) {
  // Every frame has planet data, but only matching life stages can crossfade.
  return next === 'planet' || previous === next;
}

export function eventMode(era?: Era): ObservationMode | undefined {
  if (era === 'radiation') return 'star';
  if (era) return 'planet';
}

// A flare or eruption is observed at its source, but the response changes the species.
export function decisionMode(episode: 1 | 2, era: Era | undefined, subject: View): ObservationMode {
  if (episode === 2 && (era === 'radiation' || era === 'eruption')) return 'creature';
  return eventMode(era) ?? subject;
}

export function observationEra(era: Era, view: ObservationMode): Era {
  if (era === 'comet' || era === 'eruption' || era === 'radiation') {
    return view === eventMode(era) ? era : 'biosphere';
  }
  return era;
}

export function eventSource(era?: Era, influence?: { danger: boolean }, planetWarning?: boolean) {
  const event = eventMode(era);
  if (event) return event;
  if (influence?.danger) return 'tidal' in influence ? 'planet' : 'star';
  if (planetWarning) return 'planet';
}

export function mindMode(index: number, scarcity?: boolean, expanded = true) {
  if (scarcity) return 'Группа';
  return index >= (expanded ? settlementStart : 8) ? 'Поселение' : index >= 2 ? 'Группа' : 'Существо';
}

export function crisisMode(event?: string) {
  switch (event) {
    case 'disaster': return 'Планета';
    case 'storm': return 'Система';
    case 'coalition':
    case 'council': return 'Общины';
    case 'war':
    case 'blackout': return 'Города';
  }
}

// A skipped turn has no authored outcome. Describe the largest actual change,
// including the effects of the environment and limits on each stat.
const drift: Record<Stat, [string, string]> = {
  energy: ['Реакциям стало не хватать энергии.', 'Появилось больше энергии для реакций.'],
  concentration: ['Органические вещества рассеялись.', 'В одном месте скопилось больше органики.'],
  complexity: ['Часть сложных молекул распалась.', 'Молекулы соединились в более длинные цепочки.'],
  stability: ['Молекулярные связи стали хрупче.', 'Уцелели самые прочные связи.'],
  vitality: ['Популяция ослабла.', 'Потомки оказались выносливее предков.'],
  mutability: ['Виду всё труднее приспособиться к переменам.', 'Потомки быстрее привыкают к новым условиям.'],
  ecosystem: ['Корма осталось меньше.', 'Запасы пищи успели восстановиться.'],
  intellect: ['Часть привычных навыков забылась.', 'Молодые переняли опыт старших.'],
};

export function driftText(before: Stats, after: Stats, visible: readonly { id: Stat }[]) {
  let largest = 0;
  let text = 'За это время мало что изменилось.';
  for (const { id } of visible) {
    const delta = after[id] - before[id];
    if (Math.abs(delta) <= largest) continue;
    largest = Math.abs(delta);
    text = drift[id][delta > 0 ? 1 : 0];
  }
  return text;
}

export function decisionText(turn: Pick<Report, 'note'>) {
  // Older saves can include numerical bonuses after the narrative.
  const sentences = turn.note.match(/[^.!?]+[.!?]*/g) ?? [];
  return sentences.filter(sentence => !/\d/.test(sentence)).join('').trim();
}
