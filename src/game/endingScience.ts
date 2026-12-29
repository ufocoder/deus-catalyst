import { msg } from '../locales/index.ts';
import type { Destiny } from './civilizations.ts';
import type { Alternate } from './alternateEndings.ts';
import type { Horizon } from './horizons.ts';
import type { Future } from './heritage.ts';

const s = msg.scienceVII;
const living: Record<Destiny, string> = {
  sleep: s.sleep, seeds: s.seeds, watch: s.watch, merge: s.network, planetMind: s.network,
  garden: s.ecology, living: s.ecology, alliance: s.alliance, arks: s.arks, starborn: s.orbital,
};
const projects: Record<Horizon, string> = {
  flight: s.flight, seeds: s.capsules, digital: s.digital, machines: s.machines,
  contact: s.contact, wanderers: s.orbital,
};
const variants: Record<Alternate, string> = {
  planetMind: s.network, network: s.contact, engineers: s.collectors, garden: s.orbital,
  heirs: s.machines, cycle: s.capsules, lastOrder: s.control,
};
const futures: Record<Future, string> = {
  observers: s.observers, rewild: s.ecology, wardens: s.ecology, peers: s.alliance, dawn: s.dawn,
};

// 'seeds' on the home planet and 'seeds' carried by spacecraft are distinct stories.
export function endingScience(route: Horizon, destiny?: Destiny, alternate?: Alternate, future?: Future) {
  if (future) return futures[future];
  if (alternate) return variants[alternate];
  return destiny ? living[destiny] : projects[route];
}
