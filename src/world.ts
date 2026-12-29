import { msg, formatText } from './locales/index.ts';
import { satellites, tidalEvent } from './game/satellites.ts';
import type { Biosphere } from './game/biospheres.ts';
import { generateStar } from './game/stars.ts';
type NeighborKind = 'rocky' | 'giant' | 'icy';
type Orbit = { kind: NeighborKind; slot: number; birth: number; end: number; power: number; phase: number };

// Relative orbital radii, with the second orbit as the reference distance.
export const orbitalDistances = [0.68, 1, 1.3, 1.74, 2.17, 2.47, 2.78, 3.08] as const;
const luminosities = [0.68, 1, 1.56];

export type World = ReturnType<typeof generateWorld>;

// Height in the same units as the globe's terrain field.
export function seaLevel(world: Pick<World, 'biosphere' | 'water'>, d: readonly number[]) {
  return (world.biosphere === 'ocean' ? .055 : 0) + (world.water - 1) * 0.085 +
    ([0.48, 0.65, 0.38][d[2]] ?? 0.51) +
    ([0.01, 0.05, -0.03][d[5]] ?? 0) +
    ([-0.06, -0.12, 0.1][d[6]] ?? 0) +
    ([-0.08, 0, -0.34][d[7]] ?? 0);
}

export function generateWorld(random: () => number = Math.random) {
  const level = () => Math.floor(random() * 3);
  const orbit = (kind: NeighborKind, slot: number, birth = 0, end = Infinity): Orbit => ({
    kind,
    slot,
    birth,
    end,
    power: 1 + level(),
    phase: random() * Math.PI * 2,
  });
  const count = 3 + Math.floor(random() * 6);
  // Keep each habitat available. Only late arrivals can leave the system entirely.
  const orbits = [orbit('rocky', 0), orbit('giant', 3), orbit('icy', 4)];
  if (count >= 4) orbits.push(orbit('rocky', 1));
  orbits.push(orbit('rocky', 2, count >= 5 ? 0 : 2 + level(), 9 + level() * 3));
  if (count >= 6) orbits.push(orbit('rocky', 6));
  if (count >= 7) orbits.push(orbit('icy', 7));
  if (count === 8) orbits.push(orbit('icy', 5));
  else orbits.push(orbit('icy', 5, 5 + level(), 32 + Math.floor(random() * 38)));
  orbits.sort((a, b) => a.slot - b.slot);
  const planets = orbits
    .filter((o) => !o.birth)
    .map((o) => {
      const radius = o.kind === 'giant' ? 45000 + level() * 10000 : 4000 + 100 * Math.floor(random() * 41);
      const density =
        o.kind === 'giant' ? 1200 : (o.kind === 'icy' ? 2400 : 3600) + 100 * Math.floor(random() * 27);
      const mass = (4 / 3) * Math.PI * (radius * 1000) ** 3 * density;
      return {
        slot: o.slot,
        kind: o.kind,
        radius,
        mass,
        gravity: (6.6743e-11 * mass) / (radius * 1000) ** 2,
        water: o.kind === 'icy' ? 2 : o.slot === 0 ? Math.min(1, level()) : level(),
        volcanism: o.kind === 'giant' ? 0 : level(),
        pressure: [0.6, 2, 8][level()],
        gas: o.kind === 'giant' ? 3 : level(),
        terrainSeed: random() * 1000,
      };
    });
  const profile = generateStar(random);
  const candidates = planets.map(body => {
    const distance = orbitalDistances[body.slot];
    const flux = luminosities[profile.stellarLight] / distance ** 2;
    return { ...body, ...satellites(body, distance, flux), inhabited: false, biosphere: undefined as Biosphere | undefined };
  });
  return {
    ...profile,
    organicBonus: 0,
    ...candidates[count === 3 ? 0 : 1],
    candidates,
    orbits,
    starSeed: random() * 1000,
    scattering: random() < 0.5 ? -1 : 1,
    cycle: 6 + level() * 2,
    brightening: 12 + Math.floor(random() * 28),
  };
}

export const orbitalCollision = msg.world.collision;

export function systemAt(origin: World, age: number, years = origin.initialAge) {
  const phase = (age * 2 * Math.PI) / origin.cycle;
  const flares = Math.max(0, Math.min(2, origin.flares + Math.round(Math.sin(phase))));
  const stellarLight = Math.min(2, origin.stellarLight + Number(age >= origin.brightening));
  const home = origin.slot;
  const distance = orbitalDistances[home];
  const remaining = Math.max(0, origin.lifetime - years);
  const late = remaining <= origin.lifetime * 0.2;
  const initialFlux = luminosities[origin.stellarLight] / distance ** 2;
  const flux = luminosities[stellarLight] * (late ? 1.35 : 1) / distance ** 2;
  const sunlight = flux < 0.7 ? 0 : flux > 1.4 ? 2 : 1;
  const neighbors = { rocky: 0, giant: 0, icy: 0 };
  const bodies = origin.orbits
    .filter((o) => o.slot !== home && age >= o.birth && age < o.end)
    .map((o) => {
      const strength = Math.min(
        3,
        Math.max(1, o.power + Math.round(Math.sin(phase * 0.5 + o.phase) - Math.sin(o.phase))),
      );
      neighbors[o.kind] = Math.min(3, neighbors[o.kind] + strength);
      return { ...o, strength };
    });
  neighbors.giant *= origin.scattering;
  const events: string[] = [];
  let planetLoss: { text: string; before: number; after: number } | undefined;
  let merger: { incoming: Orbit; survivor: Orbit } | undefined;
  for (const o of origin.orbits) {
    // The selected world keeps its orbit even if it was scheduled to merge into the innermost planet.
    if (o.slot === home) continue;
    if (o.kind === 'rocky' && age >= o.end) {
      // Only a rocky neighbour already present at impact can absorb the incoming planet.
      const survivor = bodies.find(b => b.kind === 'rocky' && b.birth < o.end);
      if (survivor) merger = { incoming: o, survivor };
    }
    if (age && o.birth === age)
      events.push(
        o.kind === 'rocky'
          ? msg.world.newPlanet
          : msg.world.outerPlanet,
      );
    if (o.end === age) {
      const text = o.kind === 'icy' ? msg.world.encounter : merger ? orbitalCollision : msg.world.ejection;
      // The home world is separate from bodies. Count actual orbits on both sides of the turn.
      const before = 1 + origin.orbits.filter(b => b.slot !== home && b.birth < age && b.end >= age).length;
      planetLoss = { text, before, after: bodies.length + 1 };
      events.push(text);
    }
  }
  if (age === origin.brightening && stellarLight > origin.stellarLight) events.push(msg.world.brighter);
  return { ...origin, remaining, late, home, merged: !!merger, mergedInto: merger?.survivor.slot,
    merger: merger?.incoming.end === age ? merger : undefined, baseFlares: origin.flares, stellarLight, age, flares, distance, initialFlux, flux, sunlight, neighbors, bodies, events, planetLoss };
}

export type System = ReturnType<typeof systemAt>;

// A simplified atmosphere for the current playthrough, derived from player decisions.
export function atmosphere(w: System, choices: readonly number[]) {
  // Persistent gas loss after the atmosphere forms, independent of the current flare cycle.
  const activity = w.star.type === 'M' ? 3 : w.star.type === 'K' ? 0 : w.baseFlares;
  const erosion = w.kind === 'rocky' && choices.length >= 3
    ? Math.min(0.85, activity / (w.gravity * orbitalDistances[w.slot] ** 2))
    : 0;
  const pressure = w.pressure * ([1.5, 2, 0.25][choices[1]] ?? 1) * (1 - erosion);
  const gas = w.kind === 'giant' ? 3 : choices[1] === 1 ? 2 : w.gas;
  return { pressure, gas };
}

export function startingConditions(world: System) {
  return {
    energy: 48 + Math.round(8 * (Math.sqrt(world.flux) - 1)) + (world.kind === 'giant' ? 0 : (world.volcanism - 1) * 5),
    concentration: 48 + world.organicBonus + (1 - world.water) * 8,
    stability: 55 + Math.round((world.gravity - 9) * 0.8) - (world.flares - 1) * 5 - (world.kind === 'icy' ? 0 : world.star.uv * 4),
    complexity: 38,
    vitality: 0,
    mutability: 0,
    intellect: 0,
    ecosystem: 0,
  };
}

// Signed giant strength models two scattering regimes, not a physical orbit solver.
export function systemNotes(w: System) {
  const { rocky, giant, icy } = w.neighbors;
  return {
    rocky: [msg.world.rocky.mild, msg.world.rocky.moderate, msg.world.rocky.extreme][rocky - 1],
    giant: giant < 0 ? msg.world.giant.protects : msg.world.giant.diverts,
    icy: [msg.world.ice.rare, msg.world.ice.moderate, msg.world.ice.frequent][icy - 1],
  };
}

export function orbitalEvent(w: System, chemistryStep: number, era?: string) {
  const { rocky, giant, icy } = w.neighbors;
  if (chemistryStep === 5) return tidalEvent(w);
  const notes = systemNotes(w);
  if (w.kind === 'giant' && (chemistryStep === 0 || chemistryStep === 3 || era === 'comet')) {
    if (!icy || chemistryStep === 0) return;
    return {
      danger: true,
      title: msg.world.iceStream.title,
      summary: msg.world.iceStream.summary,
      hint: msg.world.iceStream.hint,
      apply: (choice: number) =>
        era === 'comet'
          ? choice === 1
            ? { vitality: -3 * icy }
            : {}
          : choice === 0
            ? { stability: -3 * icy, concentration: 3 * icy }
            : {},
    };
  }
  if (chemistryStep === 0)
    return {
      danger: giant > 0,
      debris: giant > 0,
      title: giant < 0 ? msg.world.shield : msg.world.debris,
      summary: giant < 0 ? msg.world.fewerHits : msg.world.moreHits,
      hint: giant < 0
        ? msg.world.giantNeighbour
        : msg.world.giantRisk,
      apply: (choice: number) => (choice === 2 ? { stability: -4 * giant, energy: 2 * giant } : {}),
    };
  if (chemistryStep === 2 && rocky)
    return {
      danger: rocky >= 3,
      title: msg.world.orbitChange,
      summary: msg.world.heatChange,
      hint:
        w.kind !== 'rocky'
          ? msg.world.nearby
          : formatText(msg.world.shallowEffect, { effect: notes.rocky }),
      apply: (choice: number) => (choice === 1 ? {} : { stability: -3 * rocky }),
    };
  if (chemistryStep === 3)
    return {
      danger: icy >= 3 || giant > 0,
      title: icy ? msg.world.bombardment : msg.world.gravity,
      summary: icy ? msg.world.minerals : giant < 0 ? msg.world.lessDebris : msg.world.moreDebris,
      hint: icy
        ? msg.world.distantOrbits
        : formatText(msg.world.giantAlone, { effect: notes.giant.toLowerCase() }),
      apply: (choice: number) =>
        choice === 0
          ? { stability: -3 * icy - 2 * giant, concentration: 3 * icy }
          : choice === 1
            ? { stability: -2 * giant }
            : {},
    };
  if (chemistryStep === 7 && rocky)
    return {
      danger: true,
      title: msg.world.temperature,
      summary: w.kind === 'rocky' ? msg.world.dry : msg.world.freeze,
      hint:
        w.kind !== 'rocky'
          ? msg.world.temperatureRisk
          : msg.world.influence,
      apply: (choice: number) => (choice === 2 ? { stability: -4 * rocky } : {}),
    };
  if (era === 'comet')
    return {
      danger: true,
      title: msg.world.cometTrail,
      summary: icy ? msg.world.cometIce : giant < 0 ? msg.world.lessDebris : msg.world.moreDebris,
      hint:
        formatText(msg.world.cometGiant, { ice: (icy ? msg.world.iceTail : ''), effect: notes.giant.toLowerCase() }),
      apply: (choice: number) => (choice === 1 ? { vitality: -3 * (icy + giant), ecosystem: -2 * icy } : {}),
    };
  if (chemistryStep === -1 && era === 'climate' && rocky)
    return {
      danger: true,
      title: msg.world.climate,
      summary: msg.world.sedentary,
      hint: msg.world.neighbour,
      apply: (choice: number) => (choice === 2 ? { vitality: -5 * rocky } : {}),
    };
}
