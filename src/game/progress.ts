import type { Names } from './names';
import type { JournalRecord } from './journal';
import type { MindEvents } from './mindEvents';
import type { Mind, MindEnding } from './mind';
import type { Society } from '../society';
import type { Affinity, NeighbourPlan, Difficulty, Stats } from './types';
import type { playableSystem } from './lifeChance';
import type { AftermathScene } from './aftermath';
import type { LostCity } from '../render/incident';
import type { EpisodeNumber } from './preview';
import type { Community } from './community';
import type { Fate } from './civilizations';
import type { Foundation } from './foundation';

export type Report = { early?: boolean; label: string; note: string; changes: string[]; deltas?: number[]; duration: number; advice?: string; event?: string; mode?: string };
export function report(label: string, note: string, duration: number, names: string[], before: number[], after: number[], advice?: string, event?: string): Report {
  const changes = names.flatMap((name, i) => before[i] === after[i] ? [] : [name + ' ' + before[i] + ' → ' + after[i]]);
  const deltas = names.map((_, i) => after[i] - before[i]);
  return { label, note, changes, deltas, duration, advice, event };
}

type Checkpoint = {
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
  screen: 'game' | 'legacy' | 'organism' | 'ending' | 'mind' | 'community' | 'foundation' | 'civilization' | 'stranded' | 'nova';
  goal?: Checkpoint['number'];
  run: number;
  mindEvents?: MindEvents;
  mind?: Mind;
  heritage?: Mind;
  community?: Community;
  foundation?: Foundation;
  fate?: Fate;
  city?: { society: Society; reserves: number; launch: boolean };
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
      const value = JSON.stringify(data, (_, v) =>
        v === Infinity ? { infinite: true } : v instanceof Map ? { entriesMap: [...v] } : v);
      localStorage.setItem(key, value);
      lastWritten = value;
    }
    return true;
  } catch { return false; }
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

export function readProgress(): Progress | undefined {
  try {
    const data: Progress = JSON.parse(localStorage.getItem(key) || 'null', (field, v) =>
      // Both projects have six stages with the same effects and requirements.
      field === 'horizon' && v === 'ark' ? 'machines' :
      v?.infinite === true ? Infinity : Array.isArray(v?.entriesMap) ? new Map(v.entriesMap) : v);
    if (data?.origin?.forecast?.planets instanceof Map && data.checkpoint?.stats &&
        data.origin.star && data.stats && Array.isArray(data.lineage) && Array.isArray(data.history) &&
        Array.isArray(data.biology) && Array.isArray(data.decisions) && Number.isFinite(data.age) &&
        ['game','legacy','organism','ending','mind','community','foundation','civilization','stranded','nova'].includes(data.screen)) {
      for (const snapshot of [data, data.checkpoint]) {
        if (snapshot.history) snapshot.history = snapshot.history.map(entry => {
          const record = typeof entry === 'string' ? { text: entry } : entry;
          return { ...record, text: withoutLegacyForecast(record.text) };
        });
      }
      if (data.last?.note) data.last.note = withoutLegacyForecast(data.last.note);
      // Keep the original route for saves that already made biological choices.
      if (data.splitBiology === undefined) {
        data.splitBiology = data.episode === 1;
        if (data.checkpoint.number === 4) data.checkpoint.number = 5;
        else if (data.checkpoint.number === 3) data.checkpoint.number = 4;
        if (data.goal === 4) data.goal = 5;
        else if (data.goal === 3) data.goal = 4;
      }
      // Saves already on the space route keep their choices and replay that episode.
      if (data.screen === 'civilization' || data.screen === 'stranded') {
        data.checkpoint.number = 7;
        if (data.goal !== undefined) data.goal = 7;
      }
      if (data.screen === 'community' && (!data.heritage || !data.community)) return;
      if (data.screen === 'foundation') {
        if (!data.heritage || !data.foundation) return;
        data.checkpoint.number = 6;
        if (data.goal !== undefined) data.goal = 6;
      }
      return data;
    }
  } catch { /* Storage may be disabled or contain an incomplete save. */ }
}
