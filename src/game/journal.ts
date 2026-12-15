import { novaSteps } from './supernova.ts';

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
