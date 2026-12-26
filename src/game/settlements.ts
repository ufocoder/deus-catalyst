import { msg } from '../locales/index.ts';
import { bodyForm, creatureHabitat, specialization, type Habitat } from '../morphology.ts';
import type { World } from '../world.ts';
import { hash } from '../render/noise.ts';

const regions = {
  water: [msg.settlements.region.reef, msg.settlements.region.kelp, msg.settlements.region.vents, msg.settlements.region.lagoon],
  land: [msg.settlements.region.rocks, msg.settlements.region.valley, msg.settlements.region.fungi, msg.settlements.region.spikes],
  air: [msg.settlements.region.clouds, msg.settlements.region.storm, msg.settlements.region.aurora, msg.settlements.region.islands],
  ice: [msg.settlements.region.ice, msg.settlements.region.grotto, msg.settlements.region.springs, msg.settlements.region.rifts],
} as const;
const houses = {
  water: [msg.settlements.house.shell, msg.settlements.house.coral, msg.settlements.house.pearl, msg.settlements.house.fan],
  land: [msg.settlements.house.terraces, msg.settlements.house.cliffs, msg.settlements.house.trees, msg.settlements.house.clay],
  air: [msg.settlements.house.nests, msg.settlements.house.sails, msg.settlements.house.cocoons, msg.settlements.house.wings],
  ice: [msg.settlements.house.vault, msg.settlements.house.spire, msg.settlements.house.capsules, msg.settlements.house.domes],
} as const;

export type Medium = Habitat | 'ice';
export function sceneMedium(w: World, biology: readonly number[]): Medium {
  return w.kind === 'icy' ? 'ice' : creatureHabitat(w, biology);
}

export function settlementPlan(w: World, b: readonly number[], env: Habitat = creatureHabitat(w, b)) {
  const medium = w.kind === 'icy' ? 'ice' : env;
  const family = specialization(w, b) ?? bodyForm(w, b);
  const seed = w.terrainSeed + Array.from(family).reduce((n, ch) => n + ch.charCodeAt(0), 0);
  const terrain = hash(w.terrainSeed, w.slot + 11);
  const style = Math.floor(hash(seed, 37) * 4);
  // Exclude dry river valleys and inactive vents. Dense atmospheres favour storm fronts.
  const areas =
    medium === 'land' && w.water === 0
      ? [0, 2, 3]
      : (medium === 'water' || medium === 'ice') && !w.volcanism
        ? [0, 1, 3]
        : medium === 'air' && w.pressure > 2
          ? [0, 1, 1, 2, 3]
          : [0, 1, 2, 3];
  const snowy = family === msg.forms.yeti || family === msg.forms.iceWalker;
  const region = snowy ? 0 : areas[Math.floor(terrain * areas.length)];
  const place = regions[medium][region],
    architecture = houses[medium][style];
  return { medium, seed, style, region, place, architecture, snowy } as const;
}
export type SettlementPlan = ReturnType<typeof settlementPlan>;

export function cityPlan(w: World, biology: readonly number[]) {
  const plan = settlementPlan(w, biology);
  const { medium, region } = plan;
  const highlands = medium === 'land' && (region === 0 || region === 3);
  const site = highlands ? 'mountain' : medium === 'ice' ? 'water' : medium;
  return { ...plan, site } as const;
}

export type CityPlan = ReturnType<typeof cityPlan>;

// The fourth option was appended to the science city decision to keep existing saves intact.
export function isHighTechCity(path: readonly number[]) {
  return path[3] === 3;
}

export function cityName(site: CityPlan['site'], path: readonly number[]) {
  if (isHighTechCity(path)) return msg.settlements.highTech;
  const habitat = { water: msg.settlements.water, land: msg.settlements.land, air: msg.settlements.air, mountain: msg.settlements.mountain }[site];
  return habitat + (path[3] === 1 ? msg.settlements.industrial : msg.settlements.cities);
}
