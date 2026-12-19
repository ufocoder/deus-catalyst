import { formatText, msg } from '../locales/index.ts';
import { bodyForm, creatureForm, forms, gait, gaitOptions, speciesName } from '../morphology.ts';
import { newNiche, type Gait } from './locomotion.ts';
import { hash } from '../render/noise.ts';
import type { Mind } from './mind.ts';
import type { Decision } from '../society.ts';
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

type Species = keyof Affinity;

// The last shared encounter precedes the food-web decision. The same saved
// shelter choice and terrain must tell the same story on reload and in portraits.
export function neighbourFate(home: World, path: readonly number[]) {
  const species: Species = hash(home.terrainSeed, home.slot + 93) < .5 ? 'singers' : 'weavers';
  const copy = msg.neighbourEvents;
  if (!isolated(home)) return { pioneer: species, story: copy.pioneer[species] };
  if (path[17] === undefined || path[17] === 0) return { story: copy.refuge };
  return { lost: species, story: copy.loss[species] };
}

export function foodWeb(step: Step, home: World, path: readonly number[]): Step {
  const fate = neighbourFate(home, path);
  const copy = msg.neighbourEvents;
  const choices = [...step.choices];
  if (fate.pioneer) {
    choices[1] = { label: copy.observe, note: copy.learned, effect: { ecosystem: -5, intellect: 6 } };
  } else if (fate.lost) {
    choices[0] = { ...choices[0], effect: { vitality: -5, ecosystem: 6 } };
  }
  const title = fate.lost ? formatText(copy.disappeared, { species: msg.species[fate.lost] })
    : fate.pioneer ? formatText(copy.pioneers, { species: msg.species[fate.pioneer] }) : step.title;
  return { ...step, title, view: 'creature', text: fate.story + ' ' + copy.food, choices };
}

// Adapt a freshly built campaign. Keep option positions stable for event
// checks, journal replays and saves that already contain a city path.
export function neighbourCampaign(story: Decision[], mind: Mind, shared: boolean) {
  if (mind.isolated) return;
  const copy = msg.neighbourEvents;
  const friend = mind.singers >= mind.weavers ? 'singers' : 'weavers';
  const other = friend === 'singers' ? 'weavers' : 'singers';
  const name = (template: string, id: Species) => formatText(template, { species: msg.species[id] });
  if (mind[other] < 0) {
    const land = copy.territory;
    story[2] = {
      title: land.title, story: name(land.story, other), question: land.question,
      options: [
        [land.deal, [5, 9, 3, 0, 0], land.agreement],
        [land.detour, [12, -4, 9, 0, -5], land.cost],
        [land.relocate, [-12, 12, 6, 0, 3], land.moved],
      ],
    };
  }
  if (mind[friend] >= 8) {
    if (shared) {
      story[4].story = name(copy.union, friend);
      story[4].options[0] = [copy.connect, [4, 6, 19, 8, -4], copy.connected];
    }
    const outage = story[9];
    outage.story += ' ' + name(copy.help, friend);
    outage.options[outage.options.length - 1] = [copy.accept, [0, 9, 0, 20, 4], copy.restored];
  }
  if (mind[other] < 8) {
    const radio = story[5];
    radio.story = name(copy.orbit, other);
    radio.options[1] = [copy.listen, [14, -3, 0, 20, -4], copy.decoded];
  }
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
    return { id, path, shape: bodyForm(home, path), name: i ? msg.species.weavers : msg.species.singers };
  });
}

const adaptations: Record<Gait, string> = msg.neighbours.adaptations;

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
