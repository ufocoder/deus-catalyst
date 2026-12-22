import { formatText, msg } from '../locales/index.ts';
import type { JournalRecord } from './journal.ts';
import type { Future } from './heritage.ts';

export type Tradition =
  | { kind: 'call'; rhythm: string }
  | { kind: 'meeting'; site: number }
  | { kind: 'answer'; rhythm: string }
  | { kind: 'reserve'; shares: number[] };

const copy = msg.tradition;
export const reserveIndices = (living: boolean) => living ? [0, 1, 2] : [2, 0, 3];

export function distributeReserve(scores: number[], shares: number[], living: boolean) {
  const next = scores.slice();
  reserveIndices(living).forEach((index, i) => { next[index] = Math.min(100, next[index] + 2 * shares[i]); });
  return next;
}

// Each of the three groups can be sent only once. Keep the order stable:
// the forecast maps each allocation back to the response that unlocked it.
const reserveShares: number[][] = [];
for (let first = 0; first <= 3; first++) {
  for (let second = 0; second <= 3 - first; second++) {
    reserveShares.push([first, second, 3 - first - second]);
  }
}
export const reserveOutcomeCount = 1 + reserveShares.length; // Includes skipping the allocation.

export function reserveOutcomes(scores: number[], living = true) {
  return [scores, ...reserveShares.map(shares => distributeReserve(scores, shares, living))];
}

export function nextTradition(history: readonly JournalRecord[]) {
  const entry = history.at(-1);
  if (!entry?.encounter || entry.skippedTradition) return;
  const { episode, turn } = entry.encounter;
  if (episode === 4 && turn === 5) return 'call';
  if (episode === 5 && turn === 7) return 'meeting';
  if (episode === 6 && turn === 7 && familyMemory(history).rhythm) return 'answer';
  if (episode === 7 && (turn === 7 || turn === 20)) return 'reserve';
}
export function familyMemory(history: readonly JournalRecord[]) {
  const call = history.find(e => e.tradition?.kind === 'call')?.tradition;
  const place = history.find(e => e.tradition?.kind === 'meeting')?.tradition;
  const response = history.find(e => e.tradition?.kind === 'answer')?.tradition;
  const rhythm = call?.kind === 'call' && /^[01]{3}$/.test(call.rhythm) ? call.rhythm : undefined;
  const site = place?.kind === 'meeting' && [0, 1, 2].includes(place.site) ? place.site : undefined;
  return { rhythm, site, answered: !!rhythm && response?.kind === 'answer' && response.rhythm === rhythm };
}

export function rhythmText(rhythm: string) {
  return Array.from(rhythm, bit => bit === '1' ? copy.long : copy.short).join(' · ');
}

export function traditionEffect(action: Tradition, history: readonly JournalRecord[], living: boolean) {
  const memory = familyMemory(history);
  if (history.some(e => e.tradition?.kind === action.kind)) return;
  switch (action.kind) {
    case 'call':
      if (!/^[01]{3}$/.test(action.rhythm)) return;
      return { text: formatText(copy.origin, { pattern: rhythmText(action.rhythm) }) };
    case 'meeting':
      if (![0, 1, 2].includes(action.site)) return;
      return { text: copy.sites[action.site].note };
    case 'answer':
      if (!memory.rhythm || action.rhythm !== memory.rhythm) return;
      return { text: copy.restored };
    case 'reserve': {
      if (action.shares.length !== 3 || !action.shares.every(n => Number.isInteger(n) && n >= 0)
        || action.shares.reduce((n, k) => n + k, 0) !== 3) return;
      const indices = reserveIndices(living);
      const labels = living ? copy.living : copy.cities;
      const changes = action.shares.map((n, i) => ({ index: indices[i], gain: n * 2, label: labels[i] }));
      return { text: copy.assigned, changes };
    }
  }
}

export function traditionBonus(history: readonly JournalRecord[], episode: number, living = false) {
  const { site, answered } = familyMemory(history);
  if (episode === 6 && site !== undefined) return { index: [0, 2, 3][site], gain: 4, note: copy.sites[site].note };
  if (episode === 7 && answered) return { index: living ? 2 : 3, gain: 4, note: copy.restored };
}

export function closingMemory(history: readonly JournalRecord[], living: boolean) {
  const { rhythm, site, answered } = familyMemory(history);
  if (!rhythm) return;
  return formatText(answered ? copy.reunion : living ? copy.families : copy.council, {
    place: site === undefined ? copy.home : copy.sites[site].place, pattern: rhythmText(rhythm),
  });
}

export function futureEpilogue(future: Future, history: readonly JournalRecord[], living: boolean) {
  const story = msg.futures[future].text;
  // In Second Dawn the signal survives its senders only as an inscription.
  if (future === 'dawn') {
    const { rhythm } = familyMemory(history);
    return rhythm ? story + ' ' + formatText(copy.inscription, { pattern: rhythmText(rhythm) }) : story;
  }
  return [closingMemory(history, living), story].filter(Boolean).join(' ');
}
