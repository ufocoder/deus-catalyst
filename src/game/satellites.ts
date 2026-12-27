import { msg, formatText } from '../locales/index.ts';
import type { System } from '../world.ts';
import type { Effect } from './types.ts';

type Host = {
  kind: 'giant' | 'rocky' | 'icy';
  mass: number;
  terrainSeed: number;
};

const earthMass = 5.972e24;
const smallMass = 0.5 * earthMass;

// Gameplay limits for the major satellites shown on the map.
function moonLimit(host: Host, distance: number) {
  if (host.kind === 'giant') return 5;
  const limit = host.mass < smallMass ? 1 : host.mass < 1.3 * earthMass ? 2 : 3;
  return distance < 1 ? 1 : limit;
}

// Independent stream keeps planet generation and replay seeds stable.
export function satellites(host: Host, distance: number, flux: number) {
  let state = Math.floor(host.terrainSeed * 1e6) + 1;
  const random = () => (state = state * 16807 % 2147483647) / 2147483647;
  const giant = host.kind === 'giant';
  const rings = giant && random() < 0.55;
  const min = giant ? 1 : 0;
  const count = rings ? 0 : min + Math.floor(host.terrainSeed) % (moonLimit(host, distance) - min + 1);
  const iceChance = host.kind === 'rocky' || flux >= 0.7 ? 0 : host.kind === 'icy' ? 0.8 : 0.45;
  const phase = (host.terrainSeed % 1) * 2 * Math.PI;
  const moons = Array.from({ length: count }, (_, i) => ({
    mass: 0.25 + random() * (host.mass < smallMass ? 0.5 : 1.75),
    distance: (1 + random() * 0.2) * 1.65 ** i,
    eccentricity: random() * 0.12,
    phase: phase + i * 2 * Math.PI / count,
    ice: random() < iceChance,
  }));
  // Relative gameplay indices, not absolute tide heights or heat fluxes.
  const tide = moons.reduce((sum, m) => sum + m.mass / m.distance ** 3, 0);
  const tidalHeat = moons.some(m => m.eccentricity > 0.1 && m.mass / m.distance ** 3 > 0.55);
  return { rings, moons, tide, tidalHeat };
}

const moderateTideThreshold = 0.35;
export const strongTideThreshold = 1.1;

// Peak forcing when the two major moons align along the same axis.
export function twinTide(world: Pick<System, 'kind' | 'moons' | 'tide' | 'water'>) {
  return world.kind === 'rocky' && world.water > 0 && world.moons.length === 2 && world.tide > strongTideThreshold;
}

export function tideLabel(tide: number) {
  if (tide === 0) return msg.satellites.none;
  if (tide > strongTideThreshold) return msg.satellites.strong;
  return tide >= moderateTideThreshold ? msg.satellites.moderate : msg.satellites.weak;
}

export function climateWithTides(w: System, climate: { summary: string; risk?: string }, tidalEvent = false) {
  const text = climate.summary;
  if (tidalEvent || !w.moons.length || w.star.type === 'O') return text;
  if (w.kind === 'icy' && w.tidalHeat) return formatText(msg.satellites.warming, { description: text });
  if (w.tide > strongTideThreshold) {
    return w.kind === 'rocky' && !climate.risk
      ? msg.satellites.warmEnough
      : formatText(msg.satellites.dispersion, { description: text });
  }
  if (w.kind === 'rocky' && w.tide >= moderateTideThreshold) return formatText(msg.satellites.concentration, { description: text });
  return text;
}

export function tidalEvent(w: System) {
  if (!w.moons.length) return;
  const strong = w.tide > strongTideThreshold;
  const coast = w.kind === 'rocky';
  const ice = w.kind === 'icy';
  const exposed = coast ? msg.satellites.shoals : ice ? msg.satellites.iceEdge : msg.satellites.clouds;
  return {
    tidal: true,
    danger: strong,
    title: w.moons.length > 1 ? msg.satellites.multiple : msg.satellites.pull,
    summary: strong ? msg.satellites.mixing : w.tidalHeat ? msg.satellites.heating : msg.satellites.cycles,
    hint: strong
      ? formatText(msg.satellites.currents, { location: exposed })
      : coast
        ? msg.satellites.ebb
        : ice
          ? msg.satellites.iceMovement
          : msg.satellites.tidalFlows,
    apply(choice: number): Effect {
      if (choice === 0 && w.tidalHeat) return { energy: 5 };
      if (choice !== 2) return {};
      if (strong) return { concentration: -8, stability: -5 };
      if (w.kind === 'giant') return { stability: -2 };
      return { concentration: w.tide >= moderateTideThreshold ? 7 : 2 };
    },
  };
}
