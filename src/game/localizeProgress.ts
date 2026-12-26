import type ru from '../locales/ru.json';
import { formatText, msg } from '../locales/index.ts';
import type { JournalRecord } from './journal.ts';
import type { Progress } from './progress.ts';

type Dictionary = typeof ru;

export async function translateSavedGame(saved: Progress) {
  const dictionaries = import.meta.glob<{ default: Dictionary }>('../locales/*.json');
  const current = msg.prologue.storage.language;
  const previous = saved.language && dictionaries[`../locales/${saved.language}.json`];
  // With no language tag a player may have changed languages several times.
  const loaders = previous ? [previous] : Object.entries(dictionaries)
    .filter(([path]) => path !== `../locales/${current}.json`)
    .map(([, load]) => load);
  const sources = await Promise.all(loaders.map(async load => (await load()).default));
  localizeProgress(saved, sources, msg);
}

// Only the templates used in stored reports. Story prompts and UI templates
// can have the same delimiters as journal entries and must not match them.
const savedTemplates = new Set([
  'trials.membrane.journal', 'trials.colony.journal', 'trials.senses.journal',
  'trials.rescue.journal', 'trials.lesson.journal',
  'createGame.journalStar', 'createGame.journalPlanet', 'createGame.journalLegacy',
  'createGame.fading', 'createGame.nova', 'createGame.system',
  'journal.preparation', 'journal.finale', 'time.millions', 'time.billions', 'time.thousands',
  'turn.radiation', 'turn.cold', 'turn.depleted', 'turn.shape', 'survival.overheating',
  'mind.support.guides', 'mind.hostility.guides', 'awakening.skillAdvice',
  'neighbourEvents.disappeared', 'neighbourEvents.pioneers',
  'succession.survival.water', 'succession.survival.land', 'succession.survival.air',
  'community.collapse', 'foundation.failure', 'culture.purposeNote',
  'regroup.cost', 'regroup.lessonCost', 'tradition.origin', 'spaceView.advice.reserve',
  'spaceView.projectFailed', 'statMeter.unreachable', 'statMeter.incompatible',
]);

function templatePattern(source: string) {
  const pattern = source.trim().split(/(\{\w+\})/).map((part, i) => {
    if (i % 2 === 0) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const key = part.slice(1, -1);
    // A time template must never consume the entire star journal entry.
    const numeric = ['count', 'loss', 'orbit', 'bonus', 'energy', 'stability'].includes(key);
    return '(?<' + key + '>' + (numeric ? /[\d.,\s]+/.source : '.+?') + ')';
  }).join('');
  return new RegExp('^' + pattern + '$', 'u');
}

function localizeCount(value: string, from: string, to: string) {
  const number = Number(from.startsWith('ru')
    ? value.replace(/\s/g, '').replace(',', '.')
    : value.replace(/,/g, ''));
  return Number.isFinite(number) ? number.toLocaleString(to, { maximumFractionDigits: 3 }) : value;
}

// Old saves contain rendered strings, sometimes in several languages. Index
// corresponding dictionary leaves once per load, never on a turn or a redraw.
function savedText(sources: Dictionary[], target: Dictionary) {
  const phrases = new Map<string, string>();
  const templates: { pattern: RegExp; translation: string; locale: string; path: string }[] = [];

  function index(from: unknown, to: unknown, path: string, locale: string) {
    if (path === 'naming') return;
    if (typeof from === 'string' && typeof to === 'string') {
      if (savedTemplates.has(path)) {
        templates.push({ pattern: templatePattern(from), translation: to.trim(), locale, path });
      } else if (from && !from.includes('{') && !phrases.has(from)) {
        phrases.set(from, to);
        if (path.startsWith('species.') || (path.startsWith('culture.destinies.') && path.endsWith('.label'))) {
          if (from !== from.toLowerCase()) phrases.set(from.toLowerCase(), to.toLowerCase());
        }
      }
      return;
    }
    if (!from || !to || typeof from !== 'object' || typeof to !== 'object') return;
    for (const [key, value] of Object.entries(from)) {
      index(value, (to as Record<string, unknown>)[key], path ? path + '.' + key : key, locale);
    }
  }

  for (const source of sources) {
    // A hazard and its corresponding story title may share a translation.
    index(source.hazards, target.hazards, 'hazards', source.meta.numberLocale);
    index(source, target, '', source.meta.numberLocale);
  }

  function translate(text: string): string {
    if (!text || typeof text !== 'string') return text;
    const exact = phrases.get(text);
    if (exact !== undefined) return exact;

    for (const { pattern, translation, locale, path } of templates) {
      const slots = pattern.exec(text)?.groups;
      if (!slots) continue;
      if (slots.species && !phrases.has(slots.species)) continue;
      for (const [key, value] of Object.entries(slots)) {
        slots[key] = key === 'count' ? localizeCount(value, locale, target.meta.numberLocale) : translate(value);
        if (key === 'name' || key === 'goal' || (key === 'skill' && path === 'awakening.skillAdvice')) {
          slots[key] = slots[key].toLowerCase();
        }
      }
      return formatText(translation, slots);
    }

    // Reports join whole messages with spaces, including outcomes that
    // contain several sentences. Prefer the longest complete message.
    for (let end = text.lastIndexOf(' '); end > 0; end = text.lastIndexOf(' ', end - 1)) {
      const separator = text.startsWith(' · ', end) || text.startsWith(' — ', end) ? 3 : 1;
      if (separator === 1 && !/[.!?。！？:：]/.test(text[end - 1])) continue;
      const prefix = phrases.get(text.slice(0, end));
      if (prefix !== undefined) return prefix + text.slice(end, end + separator) + translate(text.slice(end + separator));
    }

    // Journal records, changes like "Energy 30 → 35" and crisis summaries.
    for (const separator of [' · ', ' — ', '», «', ', ', '. ']) {
      if (text.includes(separator)) return text.split(separator).map(translate).join(separator);
    }
    const change = /^(.+?)( [+-]?\d+(?: → \d+)?\.?)$/.exec(text);
    if (change) return translate(change[1]) + change[2];
    if (text.endsWith('.') && !text.endsWith('..')) return translate(text.slice(0, -1)) + '.';
    return text;
  }

  return translate;
}

// Translate display fields only. In particular, never walk player names,
// internal route identifiers, choices, stats or the planet forecast.
export function localizeProgress(saved: Progress, sources: Dictionary[], target: Dictionary) {
  const translate = savedText(sources, target);
  function journal(entries: JournalRecord[]) {
    for (const entry of entries) {
      entry.text = (entry.chapter && target.createGame.chapter[entry.chapter]) || translate(entry.text);
      if (entry.disaster) entry.disaster = translate(entry.disaster);
      if (entry.legacy) entry.legacy = translate(entry.legacy);
    }
  }
  journal(saved.history);
  if (saved.checkpoint.history) journal(saved.checkpoint.history);
  for (const item of saved.lineage) item.choice = translate(item.choice);
  const last = saved.last;
  if (last) {
    last.label = translate(last.label);
    last.note = translate(last.note);
    if (Array.isArray(last.changes)) last.changes = last.changes.map(translate);
    if (last.advice) last.advice = translate(last.advice);
    if (last.event) last.event = translate(last.event);
    if (last.mode) last.mode = translate(last.mode);
  }
  if (saved.death) saved.death = translate(saved.death);
  for (const state of [saved.foundation, saved.fate]) {
    if (state?.charter) state.charter.name = target.community.governments[state.charter.kind] ?? state.charter.name;
  }
  for (const city of [saved.city, saved.lost]) {
    if (city?.society?.failure) city.society.failure = translate(city.society.failure);
  }
  const star = saved.origin.star;
  if (star.type in target.stars) Object.assign(star, target.stars[star.type]);
  saved.language = target.prologue.storage.language;
}
