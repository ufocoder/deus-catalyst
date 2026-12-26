import type { Names } from './names';
import type { JournalRecord } from './journal';
import type { MindEvents } from './mindEvents';
import type { Mind, MindEnding } from './mind';
import type { City } from './cityTurn';
import type { Affinity, NeighbourPlan, Difficulty, EpisodeNumber, Stats } from './types';
import type { playableSystem } from './lifeChance';
import type { AftermathScene } from './aftermath';
import type { LostCity } from '../society';
import type { Community } from './community';
import type { Fate } from './civilizations';
import type { Foundation } from './foundation';
import type { Report } from './turnReport.ts';

const savedScreens = [
  'game', 'legacy', 'organism', 'ending', 'mind', 'community', 'foundation', 'civilization', 'stranded', 'nova',
] as const;

type Checkpoint = {
  ecosystem?: import('./ecosystem.ts').Ecosystem;
  number: EpisodeNumber;
  stats: Stats;
  age: number;
  history: JournalRecord[];
  decisions: number[];
  biology: number[];
  index: number;
};
export type Progress = Omit<Checkpoint, 'number'> & {
  // Absent in older saves, which may contain a mix of languages.
  language?: string;
  checkpoint: Checkpoint;
  names?: Partial<Names>;
  origin: ReturnType<typeof playableSystem>;
  episode: 1 | 2;
  splitBiology?: boolean;
  difficulty?: Difficulty;
  screen: typeof savedScreens[number];
  goal?: Checkpoint['number'];
  run: number;
  mindEvents?: MindEvents;
  mind?: Mind;
  heritage?: Mind;
  community?: Community;
  foundation?: Foundation;
  fate?: Fate;
  city?: City;
  civilTurns: number;
  last?: Report;
  death: string | null;
  survived: boolean;
  art?: AftermathScene;
  mindEnding?: MindEnding;
  lost?: LostCity;
  lineage: { age: number; intellect: number; choice: string; affinity?: Affinity; neighbourPlan?: NeighbourPlan; successor?: import('./neighbours').Successor }[];
};

const key = 'deus.story.v1';
let lastWritten: string | undefined;

// Another tab can replace the shared save while this one is still playing.
export function currentSave() {
  try { return !!lastWritten && localStorage.getItem(key) === lastWritten; }
  catch { return false; }
}

export function saveProgress(data?: Progress) {
  try {
    lastWritten = undefined;
    if (!data) localStorage.removeItem(key);
    else {
      const value = JSON.stringify(data, encodeValue);
      localStorage.setItem(key, value);
      lastWritten = value;
    }
    return true;
  } catch { return false; }
}

export function readProgress(): Progress | undefined {
  try {
    const value = localStorage.getItem(key);
    if (!value) return;
    return parseProgress(value);
  } catch { /* Storage may be disabled or contain an incomplete save. */ }
}

function encodeValue(_field: string, value: unknown) {
  if (value === Infinity) return { infinite: true };
  if (value instanceof Map) return { entriesMap: [...value] };
  return value;
}

function decodeValue(field: string, value: unknown) {
  // Both projects have six stages with the same effects and requirements.
  if (field === 'horizon' && value === 'ark') return 'machines';
  if (!value || typeof value !== 'object') return value;
  if ('infinite' in value && value.infinite === true) return Infinity;
  if ('entriesMap' in value && Array.isArray(value.entriesMap)) return new Map(value.entriesMap);
  return value;
}

function parseProgress(value: string): Progress | undefined {
  const data: Progress | null = JSON.parse(value, decodeValue);
  if (!data || !savedScreens.includes(data.screen)) return;
  if (!data.origin?.star || !(data.origin.forecast?.planets instanceof Map)) return;
  if (!data.stats || !data.checkpoint?.stats || !Number.isFinite(data.age)) return;
  if (![data.lineage, data.history, data.biology, data.decisions].every(Array.isArray)) return;
  if (data.screen === 'community' && (!data.heritage || !data.community)) return;
  if (data.screen === 'foundation' && (!data.heritage || !data.foundation)) return;

  data.history = restoreJournal(data.history);
  if (data.checkpoint.history) data.checkpoint.history = restoreJournal(data.checkpoint.history);
  if (data.last?.note) data.last.note = withoutLegacyForecast(data.last.note);
  migrateEpisodes(data);
  return data;
}

function restoreJournal(history: (JournalRecord | string)[]): JournalRecord[] {
  return history.map(entry => {
    const record = typeof entry === 'string' ? { text: entry } : entry;
    return { ...record, text: withoutLegacyForecast(record.text) };
  });
}

// In older runs biology was one episode. Keep the route once the player
// has made a biological choice, but use current numbers for retries and goals.
function afterBiologySplit(number: EpisodeNumber): EpisodeNumber {
  if (number === 3) return 4;
  if (number === 4) return 5;
  return number;
}

function migrateEpisodes(data: Progress) {
  if (data.splitBiology === undefined) {
    data.splitBiology = data.episode === 1;
    data.checkpoint.number = afterBiologySplit(data.checkpoint.number);
    if (data.goal !== undefined) data.goal = afterBiologySplit(data.goal);
  }

  // Later episodes were inserted before the space route. The screen
  // identifies those runs even when their saved episode number is obsolete.
  const { screen } = data;
  if (screen !== 'foundation' && screen !== 'civilization' && screen !== 'stranded') return;
  const number = screen === 'foundation' ? 6 : 7;
  data.checkpoint.number = number;
  if (data.goal !== undefined) data.goal = number;
}

// Legacy saves contain rendered Russian journal entries, including forecast
// sentences. Match those old suffixes only, preserving the recorded event.
function withoutLegacyForecast(text: string) {
  return text
    .replace(/ В эпизоде «Путь к звёздам» (?:связь|наука|единство) получит \+\d+\./g, '')
    .replace(' Если выбрать «Первый контакт», после установления связи можно будет открыть сеть для других миров.', '')
    .replace(' Результат станет известен через несколько ходов.', '')
    .replace(/ (?:Ремонт городов|Пополнение накопителей) даст \d+ очков вместо 15\./g, '');
}
