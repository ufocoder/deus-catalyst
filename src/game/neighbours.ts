import { bodyForm, creatureForm, forms, gait, gaitOptions, speciesName } from '../morphology.ts';
import { newNiche, type Gait } from './locomotion.ts';
import { hash } from '../render/noise.ts';
import type { World } from '../world.ts';
import type { Affinity, Step } from './types.ts';

// Discoveries belong to completed turns, even when the player chose to wait.
// Only recorded decisions carry trust, so older saves start neutral.
export function neighbourHistory(route: readonly Step[], lineage: readonly { affinity?: Affinity }[]) {
  let singers = 0, weavers = 0;
  const known = new Set<keyof Affinity>();
  for (const [i, record] of lineage.entries()) {
    const discovery = route[i]?.discovers;
    if (discovery) known.add(discovery);
    singers += record.affinity?.singers ?? 0;
    weavers += record.affinity?.weavers ?? 0;
  }
  return { known, singers, weavers };
}

// A world's other lineages survive reloads and retries, independent of turn timing.
export function isolated(home: World) {
  return hash(home.terrainSeed, home.slot + 71) < 0.25;
}

export function neighbours(home: World, player: readonly number[]) {
  const shape = bodyForm(home, player);
  const family = forms.findIndex(group => group.some(form => form === shape));
  const order = hash(home.terrainSeed, home.slot + 81) < .5 ? [1, 2] : [2, 1];
  return (['singers', 'weavers'] as const).map((id, i) => {
    const path = Array.from({ length: 53 }, (_, j) =>
      Math.floor(hash(home.terrainSeed + i * 97, home.slot + j) * 3));
    path[0] %= 2;
    path[2] %= 2;
    path[3] = (family + order[i]) % 3;
    path[12] = i ? 0 : 2;
    path[17] = 2;
    path[27] = newNiche;
    const options = gaitOptions(home, path);
    // Keep distinct silhouettes even when the habitat limits both to the same gaits.
    path[28] = home.kind === 'giant' ? options.indexOf(i ? 'sail' : 'jet')
      : Math.floor(hash(home.terrainSeed + i * 97, home.slot + 28) * options.length);
    return { id, path, shape: bodyForm(home, path), name: i ? 'Ткачи' : 'Певцы' };
  });
}

const adaptations: Record<Gait, string> = {
  sail: 'Воздушный парус', winged: 'Мембранные крылья', jet: 'Реактивное движение',
  arms: 'Хватательные щупальца', rays: 'Подвижные лучи', sole: 'Мускулистая подошва',
  roll: 'Катящийся панцирь', snake: 'Гибкое тело', many: 'Ряды коротких ног',
  crab: 'Парные клешни', piston: 'Опорные конечности', jump: 'Прыжковые ноги',
  hoof: 'Копыта', upright: 'Прямая стойка', spider: 'Восемь ног', paws: 'Четыре лапы', bird: 'Когтистые ноги',
};

export function neighbourStage(home: World, lineage: readonly number[], player: readonly number[]) {
  // Anatomy slots open out of order. Mirror only unlocked slots, never the player's choices.
  const biology = player.map((_, slot) => lineage[slot]);
  const movement = gait(home, biology);
  const form = creatureForm(home, biology);
  const name = speciesName(form);
  const title = movement && form === bodyForm(home, biology)
    ? name + ' · ' + adaptations[movement].toLowerCase() : name;
  return { biology, title };
}
