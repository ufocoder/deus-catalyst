import { formatText, msg } from '../locales/index.ts';
import { biospheres, biosphereIds, type Biosphere } from './biospheres.ts';
import { canLaunch, type FirstCell } from './flightCheck.ts';
import { generateWorld, systemAt, startingConditions, type World } from '../world.ts';
import { planetRoutes } from '../scenarios/chemistry.ts';
import { resolveTurn } from './turn.ts';

export const chemistryStrategy = '1121111111111112131111111';

// Only explicit rerolls count. Bound the wait once the discovery becomes possible.
export function discoversLife(searches: number, random = Math.random) {
  return searches > 7 && (searches >= 14 || random() < .25);
}

export function inhabitedWorld(id: Biosphere = biosphereIds[Math.floor(Math.random() * biosphereIds.length)]): World {
  const { age, terrainSeed, water, volcanism, pressure } = biospheres[id];
  // Keep the environment reproducible so both starting histories are playable.
  const system = generateWorld(() => .5);
  const earth = {
    ...system.candidates[1], inhabited: true, biosphere: id, terrainSeed, water, volcanism, radius: 6371, mass: 5.972e24, gravity: 9.81,
    pressure, moons: [{ mass: .6, distance: 1, phase: 1.8, eccentricity: .055, ice: false }],
    tide: .6, tidalHeat: false,
  };
  system.candidates[1] = earth;
  for (const body of system.orbits) body.phase = body.slot * 2.4;
  return { ...system, initialAge: age, ...earth };
}

// Reference strategy with occasional deviations, shared by the UI and balance runs.
export function sampleRoute(random: () => number) {
  return Array.from(chemistryStrategy, key =>
    random() < 0.1 ? Math.floor(random() * 3) : Number(key) - 1,
  );
}

function simulateChemistry(home: World, choices: readonly number[]): FirstCell | undefined {
  let age = home.initialAge;
  let stats = startingConditions(systemAt(home, 0));
  let chemistry: number[] = [];
  for (const [i, step] of planetRoutes[home.kind].entries()) {
    const world = systemAt(home, i, age);
    const result = resolveTurn({ world, episode: 1, step, stats, chemistry, biology: [] }, step.choices[choices[i]]);
    age = Math.round((age + result.elapsed) * 1e6) / 1e6;
    if (result.reason || age >= home.lifetime) return;
    stats = result.stats;
    chemistry = result.chemistry;
  }
  return { age, stats, chemistry };
}

export function reachesFirstCell(home: World, choices: readonly number[]) {
  return !!simulateChemistry(home, choices);
}

// Same sample for every planet. Browsing the system never consumes game randomness.
let seed = 12345;
const routes = Array.from({ length: 1000 }, (_, index) => {
  const route = sampleRoute(() => {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  });
  // Keep the original two dilution scenarios per 24 trials.
  const source = index % 24;
  if (source < 2) route.splice(3, 7, 2, source * 2, 1, 2, 0, 0, 1);
  return route;
});

export function modelResults(chance: number) {
  return formatText(msg.planetSelection.modelResults, {
    count: Math.round(chance * routes.length / 100), total: routes.length,
  });
}

const minimumChance = 5;
const startingChance = 20;

export function difficulty(chance: number) {
  if (chance < minimumChance) return msg.lifeChance.watch;
  if (chance < startingChance) return msg.lifeChance.extreme;
  if (chance < 40) return msg.lifeChance.hard;
  if (chance <= 60) return msg.lifeChance.medium;
  return msg.lifeChance.favourable;
}

function evaluatePlanet(home: World, checkFlight: boolean) {
  if (home.star.type === 'O') return { chance: 0, playable: true };
  const cells: FirstCell[] = [];
  let successes = 0;
  for (const route of routes) {
    const cell = simulateChemistry(home, route);
    if (!cell) continue;
    successes++;
    if (checkFlight && cells.length < 16) cells.push(cell);
  }
  const chance = 100 * successes / routes.length;
  const playable = chance >= minimumChance && cells.some(cell => canLaunch(home, cell));
  return { chance, playable };
}

export function planetChance(home: World) {
  return evaluatePlanet(home, false).chance;
}

export function systemChances(system: World) {
  const planets = new Map<number, number>();
  const selectable = system.candidates.filter(body => {
    const result = evaluatePlanet({ ...system, ...body }, true);
    planets.set(body.slot, result.chance);
    return result.playable;
  });
  const total = selectable.reduce((sum, body) => sum + planets.get(body.slot)!, 0);
  const average = selectable.length ? Math.round(10 * total / selectable.length) / 10 : 0;
  return { planets, selectable, average };
}

export function lifeChance(system: World) {
  return systemChances(system).average;
}

// Reuse the same forecast across orbit changes. Offer a viable default even when some neighbours are extreme.
export function playableSystem(organicBonus = 0, generate = () => generateWorld()) {
  for (let attempt = 0; attempt < 5; attempt++) {
    // A known playable yellow system bounds retries even for a stuck generator.
    const world = { ...(attempt === 4 ? generateWorld(() => 0.5) : generate()), organicBonus };
    const forecast = systemChances(world);
    const starters = forecast.selectable.filter(body =>
      world.star.type === 'O' || forecast.planets.get(body.slot)! >= startingChance,
    );
    const home = starters.find(body => body.slot === world.slot) ?? starters[0];
    if (home) return { ...world, ...home, forecast };
  }
  throw new Error(msg.lifeChance.backup);
}
