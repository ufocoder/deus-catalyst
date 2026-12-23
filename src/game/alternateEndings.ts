import type { Horizon } from './horizons.ts';
import type { Society } from '../society.ts';
import type { Foundation } from './foundation.ts';
import type { JournalRecord } from './journal.ts';

export const alternateRoutes = {
  planetMind: 'digital', garden: 'wanderers', engineers: 'flight', heirs: 'machines', lastOrder: 'machines', cycle: 'seeds', network: 'contact',
} as const satisfies Record<string, Horizon>;
export type Alternate = keyof typeof alternateRoutes;
export const alternates = Object.keys(alternateRoutes) as Alternate[];
export function isAlternate(id: string | null): id is Alternate {
  return !!id && Object.hasOwn(alternateRoutes, id);
}

// Each project still offers its original launch. Only the second action
// depends on earlier strategy, once the project's own goals have been met.
export function alternateEnding(city: Society, food: number, foundation?: Foundation, history: readonly JournalRecord[] = []): Alternate | undefined {
  const { horizon, path, technology, course, levels } = city;
  switch (horizon) {
    case 'contact':
      if (history.some(({ encounter: e }) => e?.id === 'thirdVoice' && e.choice === 0)) return 'network';
      break;
    case 'digital':
      if (course === 'union' || foundation?.charter?.kind === 'symbiosis' || levels[3] >= 90) return 'planetMind';
      break;
    case 'wanderers':
      if (technology === 2 || (food >= 55 && path[8] === 0)) return 'garden';
      break;
    case 'flight':
      if (path[6] === 1 || technology === 2) return 'engineers';
      break;
    case 'machines':
      if (technology === 1 || path[3] === 1 || levels[0] >= 75) return 'heirs';
      break;
    case 'seeds':
      if (foundation?.choices.at(-1) === 0 || food >= 65) return 'cycle';
  }
}
