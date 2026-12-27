import { development, epoch } from './neighbourWorld.ts';
import { formatText, msg } from '../locales/index.ts';
import { creatureHabitat, bodyForm, creatureForm, forms, gait, gaitOptions, speciesName } from '../morphology.ts';
import { newNiche, type Gait } from './locomotion.ts';
import { twinTide } from './satellites.ts';
import { hash } from '../render/noise.ts';
import type { Foundation } from './foundation.ts';
import type { Mind } from './mind.ts';
import type { Decision, Society } from '../society.ts';
import type { World } from '../world.ts';
import type { Affinity, Step, Guide } from './types.ts';

export function contactZone(home: World, path: readonly number[]) {
  // Contact precedes the niche decision. On ice, both shores meet at the ice edge.
  if (home.kind === 'icy') return 'ice';
  return creatureHabitat(home, path, 6);
}

export function neighbourSighting(next?: Step, home?: World, path: readonly number[] = []) {
  if (home && next?.discovers && next.discovers !== 'guides') {
    const zone = msg.contactHabitat[contactZone(home, path)];
    return next.discovers === 'singers' ? zone.calls : zone.nets;
  }
  if (next?.discovers === 'singers') return msg.neighboursView.firstFlocks;
  if (next?.discovers === 'weavers') return msg.neighboursView.firstNets;
  const guide = next?.neighbourPlan;
  if (next?.discovers === 'guides' && guide && guide !== 'single' && guide !== 'pair')
    return msg.guides[guide].young;
}

// Discoveries belong to completed turns, even when the player chose to wait.
// Only recorded decisions carry trust, so older saves start neutral.
export function neighbourHistory(route: readonly Step[], lineage: readonly { affinity?: Affinity }[]) {
  let singers = 0, weavers = 0, guides = 0;
  let guide: Guide | undefined;
  const known = new Set<keyof Affinity>();
  for (const [i, record] of lineage.entries()) {
    const discovery = route[i]?.discovers;
    if (discovery) known.add(discovery);
    const plan = route[i]?.neighbourPlan;
    if (discovery === 'guides' && plan && plan !== 'single' && plan !== 'pair') guide = plan;
    guides += record.affinity?.guides ?? 0;
    singers += record.affinity?.singers ?? 0;
    weavers += record.affinity?.weavers ?? 0;
  }
  return { known, singers, weavers, ...(guide && { guide, guides }) };
}

// A world's other lineages survive reloads and retries, independent of turn timing.
export function isolated(home: World) {
  return hash(home.terrainSeed, home.slot + 71) < 0.25;
}

type Species = keyof Affinity;

export function neighbourName(id: Species, guide?: Guide) {
  return id === 'guides' ? msg.guides[guide!].name : msg.species[id];
}

export function diplomats(mind: Mind) {
  const ids: Species[] = ['singers', 'weavers'];
  if (mind.guide) ids.push('guides');
  const trust = (id: Species) => mind[id] ?? 0;
  ids.sort((a, b) => trust(b) - trust(a));
  const friend = ids[0], other = ids[ids.length - 1];
  return { friend, other, allied: !mind.isolated && trust(friend) >= 8, rival: trust(other) };
}

// The last shared encounter precedes the food-web decision. The same saved
// shelter choice and terrain must tell the same story on reload and in portraits.
export function neighbourFate(home: World, path: readonly number[]) {
  const species: 'singers' | 'weavers' = hash(home.terrainSeed, home.slot + 93) < .5 ? 'singers' : 'weavers';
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
    choices[1] = { label: copy.observe, why: copy.observeWhy, note: copy.learned, effect: { ecosystem: -5, intellect: 6 } };
  } else if (fate.lost) {
    choices[0] = { ...choices[0], effect: { vitality: -5, ecosystem: 6 } };
  }
  const title = fate.lost ? formatText(copy.disappeared, { species: msg.species[fate.lost] })
    : fate.pioneer ? formatText(copy.pioneers, { species: msg.species[fate.pioneer] }) : step.title;
  return { ...step, title, view: 'creature', text: fate.story + ' ' + copy.food, choices };
}

// Adapt a freshly built campaign. Keep option positions stable for event
// checks, journal replays and saves that already contain a city path.
export function neighbourCampaign(story: Decision[], mind: Mind, foundation?: Foundation) {
  if (mind.isolated) return;
  const copy = msg.neighbourEvents;
  const { friend, other, allied, rival } = diplomats(mind);
  const name = (template: string, id: Species) => formatText(template, { species: neighbourName(id, mind.guide) });
  if (rival < 0) {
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
  if (allied) {
    if (foundation?.charter?.kind === 'symbiosis') {
      story[4].story = name(copy.union, friend);
      story[4].options[0] = [copy.connect, [4, 6, 19, 8, -4], copy.connected];
    }
    const outage = story[9];
    outage.story += ' ' + name(copy.help, friend);
    outage.options[outage.options.length - 1] = [copy.accept, [0, 9, 0, 20, 4], copy.restored];
  }
  if (rival < 8) {
    const radio = story[5];
    radio.story = name(copy.orbit, other);
    if (rival < 0) {
      const truce = msg.neighbourProgress;
      radio.afterTreaty = [truce.exchange, [8, 8, 0, 20, -2], truce.cooperate];
    }
    radio.options[1] = [copy.listen, [14, -3, 0, 20, -4], copy.decoded];
  }
  if (workshopPartner(mind, foundation)) {
    const progress = msg.neighbourProgress;
    const radio = story[5];
    radio.story += ' ' + name(progress[friend].orbit, friend);
    radio.beaconChoice = 2;
    radio.options[radio.beaconChoice] = [progress.link, [-4, 10, 0, 19, -6], progress.linked];
  }
}

function workshopPartner(mind: Mind, foundation?: Foundation) {
  const { friend } = diplomats(mind);
  if (!mind.isolated && (mind[friend] ?? 0) >= 0 && (!foundation?.way || foundation.way === 'engineer') && foundation?.choices?.[6] === 0) return friend;
}

// Use the same choices as the campaign, so the record rewinds with a retry.
export function neighbourProgress(mind: Mind, id: Species, social?: readonly number[],
  foundation?: Foundation, town?: Pick<Society, 'path' | 'beacons'>, final?: number) {
  if (mind.isolated || (id === 'guides' && !mind.guide)) return;
  const copy = msg.neighbourProgress;
  const line = copy[id];
  const { friend, other, allied, rival } = diplomats(mind);
  const trust = mind[id] ?? 0;
  const relation = trust >= 8 ? copy.allied : trust < 0 ? copy.hostile : copy.neutral;
  const people = mind.peoples?.find(p => p.id === id);
  const event = people && development(people, epoch(mind, social?.length, foundation?.choices.length, final ?? town?.path.length));
  const summary = event && event.story + ' ' + relation;
  const joint = id === workshopPartner(mind, foundation);
  if (town) {
    const city = town.path;
    if (joint && town.beacons) return city[9] !== undefined ? copy.sharedOrbit : copy.linked;
    if (joint && city.length >= 5) return line.station;
    if (other === id && rival < 0 && city[2] === 0)
      return city[5] === 1 ? copy.cooperate : city.length >= 5 ? copy.invitation : copy.passage;
    if (other === id && rival < 8 && city.length >= 5) return copy.satellite;
    if (other === id && rival < 0 && city.length >= 2) return copy.border;
    return summary ?? line.cities + ' ' + relation;
  }
  if (foundation) {
    if (joint) return line.workshop;
    if ((!foundation.way || foundation.way === 'engineer') && id === friend && trust >= 0 && (foundation.choices[6] === 1 || foundation.choices[6] === 2))
      return foundation.choices[6] === 1 ? copy.trade : copy.separate;
    return summary ?? line.craft + ' ' + relation;
  }
  if (social) {
    if (allied && friend === id && social[9] === 1) return copy.council;
    return summary ?? line.groups + ' ' + relation;
  }
  return summary ?? line.learning + ' ' + relation;
}

export function neighbours(home: World, player: readonly number[], guide?: Guide) {
  const shape = bodyForm(home, player);
  const family = forms.findIndex(group => group.some(form => form === shape));
  const order = hash(home.terrainSeed, home.slot + 81) < .5 ? [1, 2] : [2, 1];
  const ids: Species[] = ['singers', 'weavers'];
  if (guide) ids.push('guides');
  return ids.map((id, i) => {
    const path = Array.from({ length: 53 }, (_, j) =>
      Math.floor(hash(home.terrainSeed + i * 97, home.slot + j) * 3));
    path[0] %= 2;
    path[2] %= 2;
    if (id === 'guides') {
      // The third lineage has a crown or a braid, outside the three
      // regular families. Never repeat the player's own symmetry.
      path[3] = 3;
      path[2] = shape === msg.forms.crown ? 1 : shape === msg.forms.braid || guide === 'sail' || guide === 'shell' ? 0 : 1;
    } else path[3] = (family + order[i]) % 3;
    path[12] = i ? 0 : 2;
    path[17] = id === 'guides' && guide === 'swarm' ? 0 : 2;
    path[27] = newNiche;
    const options = gaitOptions(home, path);
    // Keep distinct silhouettes even when the habitat limits both to the same gaits.
    path[28] = home.kind === 'giant' ? options.indexOf(i ? 'sail' : 'jet')
      : Math.floor(hash(home.terrainSeed + i * 97, home.slot + 28) * options.length);
    if (id === 'singers' && home.kind === 'rocky' && home.water > 0 && player[27] !== undefined &&
        (player[27] === 1 || hash(home.terrainSeed, home.slot + 351) < .5)) {
      // On some wet worlds the whistlers keep their aquatic niche.
      path[27] = 0;
      path[28] = 0;
    }
    if (id === 'guides') {
      const gait = guide === 'sail' ? 'winged' : guide === 'lights' ? 'jet' : guide === 'shell' ? 'piston' : 'snake';
      const index = options.indexOf(gait);
      if (index >= 0) path[28] = index;
    }
    return { id, path, shape: bodyForm(home, path), name: neighbourName(id, guide) };
  });
}

// Roll once per world, after the last shared feeding-ground decision.
export type Successor = { id: 'singers' | 'weavers'; path: number[]; tidal: boolean; previousName?: string };
export function survivingLineage(home: World, player: readonly number[], known: ReadonlySet<Species>) {
  if (home.kind !== 'rocky' || hash(home.terrainSeed, home.slot + 347) >= .15) return;
  const lost = known.has('weavers') ? neighbourFate(home, player).lost : undefined;
  const from = creatureHabitat(home, player);
  for (const { id, path, name } of neighbours(home, player)) {
    if (id === 'guides' || !known.has(id) || id === lost) continue;
    const { biology, title } = neighbourStage(home, path, player);
    const to = creatureHabitat(home, biology);
    if (from === to) continue;
    const copy = msg.succession;
    const tidal = from === 'land' && twinTide(home);
    const story = (tidal ? copy.tidalLoss : copy.loss[from]) + ' ' + formatText(copy.survival[to], { name: name.toLowerCase() });
    return { successor: { id, path, tidal } satisfies Successor, biology, title, story, name };
  }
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
