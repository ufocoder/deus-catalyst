import { msg, formatText, eventName } from '../locales/index.ts';
import { novaSteps } from './supernova.ts';
import type { Crisis } from '../society.ts';
import type { Lesson } from './mind.ts';
import type { Step } from './types.ts';
import type { Impact } from './observation.ts';

// Saves predating the timeline have no timestamps. Never infer them from the current age.
export type JournalRecord = { text: string; age?: number; disaster?: string };

const millions = new Intl.NumberFormat(msg.meta.numberLocale, { maximumFractionDigits: 3 });
export function journalAge(age: number) {
  return formatText(msg.time.millions, { count: millions.format(age) });
}

export function evolutionDisaster(step: Step, impact?: Impact) {
  if (impact === 'comet') return msg.journal.comet;
  if (impact === 'meteor' || impact === 'fragments') return msg.journal.debris;
  if (step.era === 'radiation' || step.era === 'eruption' || step.era === 'ice' || step.era === 'extinction')
    return msg.hazards.catastrophe;
  if (step.stage === 8 && step.phase === 1) return msg.hazards.hunger;
  if (step.stage === 8 && step.phase === 3) return msg.hazards.epidemic;
}

export function mindDisaster(step: Pick<Lesson, 'event' | 'scarcity'>) {
  if (step.scarcity) return msg.hazards.hunger;
  if (step.event && step.event !== 'visitors') return msg.hazards.catastrophe;
}

export function cityDisaster(event?: Crisis) {
  if (event === 'disaster' || event === 'storm' || event === 'war') return msg.hazards.catastrophe;
}

// History strings also live in saved games and episode checkpoints.
export function journalEntry(entry: string): { event: string; action?: string } {
  const [title, ...parts] = entry.split(' · ');
  const event = eventName(title);
  const detail = parts.join(' · ');
  if (!detail) return { event };

  // Older supernova runs recorded only the choice and its outcome.
  const nova = novaSteps.find(step => step.choices.some(choice => choice.label === title));
  if (nova) return { event: nova.title, action: title };

  if (title === msg.journal.world || title === msg.journal.preparationLabel) return { event, action: detail };
  if (detail.startsWith(msg.journal.timeReserve)) return { event: entry };
  const separator = detail.indexOf(' — ');
  if (separator < 0) return { event: entry };
  return { event, action: detail.slice(0, separator) };
}
