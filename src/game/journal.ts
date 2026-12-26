import { msg, formatText, eventName } from '../locales/index.ts';
import { novaSteps } from './supernova.ts';
import type { Crisis } from '../society.ts';
import type { Encounter } from './rareEvents.ts';
import type { Lesson } from './mind.ts';
import type { Step } from './types.ts';
import type { Impact } from './observation.ts';

// Saves predating the timeline have no timestamps. Never infer them from the current age.
export type Milestone = 'evolution' | 'decision';
export type JournalRecord = {
  text: string;
  age?: number;
  disaster?: string;
  loss?: number;
  milestone?: Milestone;
  legacy?: string;
  encounter?: Encounter;
  trialWon?: boolean;
  trial?: import('./evolutionTrials.ts').Trial;
  tradition?: import('./tradition.ts').Tradition;
  skippedTradition?: boolean;
  chapter?: keyof typeof msg.createGame.chapter;
};
// Only count drops, so a gain in another resource cannot hide the cost of a crisis.
export function losses(before: readonly number[], after: readonly number[]) {
  return before.reduce((sum, value, i) => sum + Math.max(0, value - after[i]), 0);
}

export type JournalFilter = 'all' | 'disaster' | Milestone;
const chapters = Object.entries(msg.createGame.chapter);
// Earlier saves recorded ejections as ordinary system news.
const legacyEjection = formatText(msg.createGame.system, { event: msg.world.encounter });

// Read the original text markers too, so saves made before chapter IDs still group correctly.
export function journalChapters(entries: readonly JournalRecord[], filter: JournalFilter, nova = false) {
  const groups: { title: string; items: JournalRecord[] }[] = [];
  let title = nova ? msg.journalView.nova : msg.missions.origins.title;
  let group: (typeof groups)[number] | undefined;
  for (const record of entries) {
    const entry = !record.disaster && record.text === legacyEjection
      ? { ...record, disaster: msg.hazards.catastrophe } : record;
    const chapter = entry.chapter ? msg.createGame.chapter[entry.chapter]
      : chapters.find(([, heading]) => heading === entry.text)?.[1];
    if (chapter) {
      title = chapter.split(' · ').at(-1)!;
      group = undefined;
      continue;
    }
    if (filter === 'disaster' ? !entry.disaster : filter !== 'all' && entry.milestone !== filter) continue;
    if (!group) {
      group = { title, items: [] };
      groups.push(group);
    }
    group.items.push(entry);
  }
  return groups;
}

// Indices follow the chemistry and anatomy routes, including the original combined episode.
export function evolutionMilestone(step: Step, episode: number, index: number): Milestone | undefined {
  if (step.discovers) return 'decision';
  const changes = episode === 1 ? [15, 18, 21, 22, 24] : step.chapter
    ? [8, 10, 15, 18, 20, 22, 24, 31, 32, 33, 37, 38, 44, 52]
    : [0, 1, 3, 11, 12, 13, 27, 28];
  return changes.includes(index) ? 'evolution' : undefined;
}

const millions = new Intl.NumberFormat(msg.meta.numberLocale, { maximumFractionDigits: 3 });
export function journalAge(age: number) {
  return formatText(msg.time.millions, { count: millions.format(age) });
}

export function evolutionDisaster(step: Step, impact?: Impact) {
  if (step.hazard) return msg.hazards[step.hazard];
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

export function cityDisaster(event?: Crisis, blackout?: string) {
  if (blackout) return blackout;
  if (event === 'shortage') return msg.hazards.hunger;
  if (event === 'migration' || event === 'disaster' || event === 'storm' || event === 'war') return msg.hazards.catastrophe;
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

// Prefer one decision from each era. Older saves may only have a partial timeline.
export function chronicle(history: readonly JournalRecord[]) {
  const eras: JournalRecord[][] = [[], [], []];
  let era = 0;
  let crisis: JournalRecord | undefined;
  for (const item of history) {
    if (item.chapter === 'creatures' || item.chapter === 'mind') era = 1;
    if (item.chapter === 'society' || item.chapter === 'civilization' || item.chapter === 'space') era = 2;
    if (item.disaster && (!crisis || (item.loss ?? -1) > (crisis.loss ?? -1))) crisis = item;
    if (item.milestone && !item.disaster && journalEntry(item.text).action) eras[era].push(item);
  }
  const highlights = eras.flatMap((entries, i) => {
    const preferred = i === 2 ? entries.find(e => e.text.startsWith(msg.community.government.title + ' · '))
      : entries.filter(e => e.milestone === 'evolution').at(-1);
    return preferred ?? entries[0] ?? [];
  });
  return { highlights, crisis };
}
