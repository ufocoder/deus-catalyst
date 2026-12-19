import { bodyForm, creatureHabitat, specialization, type Habitat } from '../morphology.ts';
import type { World } from '../world.ts';
import { hash } from '../render/noise.ts';

const regions = {
  water: ['Коралловый риф', 'Лес водорослей', 'Глубоководные источники', 'Светящаяся лагуна'],
  land: ['Красные скалы', 'Речная долина', 'Грибной лес', 'Каменные шпили'],
  air: ['Золотые облака', 'Грозовой фронт', 'Полярное сияние', 'Парящие острова'],
  ice: ['Ледяной свод', 'Кристальные гроты', 'Тёплые ключи', 'Голубые разломы'],
} as const;
const houses = {
  water: ['Спиральные раковины', 'Коралловые башни', 'Жемчужные купола', 'Раковины-веера'],
  land: ['Ярусные дома', 'Скальные залы', 'Дома на деревьях', 'Башни из глины'],
  air: ['Воздушные гнёзда', 'Парусные платформы', 'Связки коконов', 'Крылатые дома'],
  ice: ['Залы в своде', 'Ледяные шпили', 'Подвесные капсулы', 'Купола у дна'],
} as const;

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
  const region = areas[Math.floor(terrain * areas.length)];
  const place = regions[medium][region],
    architecture = houses[medium][style];
  return { medium, seed, style, region, place, architecture } as const;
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

// The fourth option was appended to «Научный город» to keep existing saves intact.
export function isHighTechCity(path: readonly number[]) {
  return path[3] === 3;
}

export function cityName(site: CityPlan['site'], path: readonly number[]) {
  if (isHighTechCity(path)) return 'Города в стиле хай-тек';
  const habitat = { water: 'Подводные', land: 'Наземные', air: 'Воздушные', mountain: 'Горные' }[site];
  return habitat + (path[3] === 1 ? ' промышленные города' : ' города');
}
