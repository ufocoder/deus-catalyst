import { novaSteps } from './supernova.ts';
import type { Crisis } from '../society.ts';
import type { Lesson } from './mind.ts';
import type { Step } from './types.ts';
import type { Impact } from './observation.ts';

// Saves predating the timeline have no timestamps. Never infer them from the current age.
export type JournalRecord = { text: string; age?: number; disaster?: string };

const millions = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 });
export function journalAge(age: number) {
  return millions.format(age) + ' млн лет';
}

export function evolutionDisaster(step: Step, impact?: Impact) {
  if (impact === 'comet') return 'Удар кометы';
  if (impact === 'meteor' || impact === 'fragments') return 'Падение обломков';
  if (step.era === 'radiation' || step.era === 'eruption' || step.era === 'ice' || step.era === 'extinction')
    return 'Катастрофа';
  if (step.stage === 8 && step.phase === 1) return 'Голод';
  if (step.stage === 8 && step.phase === 3) return 'Эпидемия';
}

export function mindDisaster(step: Pick<Lesson, 'event' | 'scarcity'>) {
  if (step.scarcity) return 'Голод';
  if (step.event && step.event !== 'visitors') return 'Катастрофа';
}

export function cityDisaster(event?: Crisis) {
  if (event === 'disaster' || event === 'storm' || event === 'war') return 'Катастрофа';
}

// History strings also live in saved games and episode checkpoints.
export function journalEntry(entry: string): { event: string; action?: string } {
  const [title, ...parts] = entry.split(' · ');
  const event = title.replace(/^Событие:\s*/i, '');
  const detail = parts.join(' · ');
  if (!detail) return { event };

  // Older supernova runs recorded only the choice and its outcome.
  const nova = novaSteps.find(step => step.choices.some(choice => choice.label === title));
  if (nova) return { event: nova.title, action: title };

  if (title === 'Выбор мира' || title === 'Подготовка') return { event, action: detail };
  if (detail.startsWith('Запас времени — ')) return { event: entry };
  const separator = detail.indexOf(' — ');
  if (separator < 0) return { event: entry };
  return { event, action: detail.slice(0, separator) };
}
