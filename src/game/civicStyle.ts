import type { Government } from './community.ts';

// The charter survives a change in foreign policy during the space programme.
const styles = {
  crown: 'capital',
  presidency: 'forum',
  guild: 'spires',
  vote: 'forum',
  league: 'forum',
  experts: 'spires',
  commune: 'forum',
  solitary: 'outposts',
  memory: 'network',
  collective: 'network',
  symbiosis: 'twin',
} as const satisfies Record<Government, string>;

export type CivicStyle = typeof styles[Government];

export function civicStyle(kind?: Government) {
  return kind && styles[kind];
}

// Retain local materials, even when a second species builds its own districts.
export function districtStyle(style: CivicStyle | undefined, local: number, district: number) {
  return style === 'twin' && district % 2 === 1 ? (local + 2) % 4 : local;
}
