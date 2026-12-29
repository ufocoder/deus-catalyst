import { novaOutcome } from './supernova.ts';
import { neighbours, neighbourStage, neighbourFate } from './neighbours.ts';
import { anatomyPath, successionTurn } from '../scenarios/evolution.ts';
import { ambition } from './civilizations.ts';
import { msg } from '../locales/index.ts';
import { bodyForm, creatureForm, creatureHabitat, forms } from '../morphology.ts';
import { alternates } from './alternateEndings.ts';
import { projects, routes } from './horizons.ts';
import { discoveryAt, discoveryIds, nextDiscovery, type Discovery } from './rareEvents.ts';
import { episodeNumbers, type EpisodeNumber } from './types.ts';
import { legacyEnding } from './civilizationLegacy.ts';
import type { Game } from './createGame.ts';

const storage = 'deus.discoveries.v1';
const goalKey = 'deus.discoveries.goal';
const unreadKey = 'deus.discoveries.unread';
const observations = {
  blueStar: msg.collection.blueStar, greenWorld: msg.biospheres.green.title,
  succession: msg.succession.title, twinTide: msg.succession.tidalTitle,
  current: msg.mindEvents.current.title, flood: msg.mindEvents.flood.title, visitors: msg.mindEvents.visitors.title,
};
type EventId = Discovery | keyof typeof observations;
export const catalogue = {
  forms: Object.entries(msg.forms).filter(([id]) => id !== 'embryo'),
  neighbours: [...Object.entries(msg.species), ...Object.entries(msg.guides).map(([id, g]) => [id, g.name])],
  governments: Object.entries(msg.community.governments),
  ways: Object.entries(msg.culture.ways).map(([id, way]) => [id, way.name]),
  events: [
    ...discoveryIds.map((id): [EventId, string] => [id, msg.rare[id].title]),
    ...Object.entries(observations) as [EventId, string][],
  ],
  endings: [...Object.entries(msg.culture.destinies).filter(([id]) => !['garden','planetMind','seeds'].includes(id)).map(([id,e]) => [id, e.title]),
    ...routes.flat().map(id => [id, projects[id].title]),
    ...Object.entries(msg.endings).map(([id, e]) => ['legacy-' + id, e.title]),
    ...Object.entries(msg.futures).map(([id,e]) => [id, e.title]),
    ...alternates.map(id => [id, msg.alternate[id].title])],
};
export type Group = keyof typeof catalogue;
export const groups = Object.keys(catalogue) as Group[];

export function hasVictory(items: ReadonlySet<string>) {
  return catalogue.endings.some(([id]) => items.has('endings.' + id));
}

export function replayTip(current: readonly string[], collected: ReadonlySet<string>) {
  const alternatives = Object.entries(msg.voyageResult.tips).filter(([id]) => !current.includes(id));
  const unseen = alternatives.filter(([id]) => !collected.has(id));
  const pool = unseen.length ? unseen : alternatives;
  return pool[Math.floor(Math.random() * pool.length)][1];
}

const eventChapter: Record<EventId, EpisodeNumber> = {
  brine: 3, fragments: 3, relic: 3, lagoon: 5, iceWall: 5, calendar: 5, meteor: 5, decipher: 5, sanctuary: 5,
  blueStar: 1, greenWorld: 1,
  stoneArt: 5,
  manyHands: 5,
  ownTrail: 5,
  windHomes: 5,
  privateMind: 5,
  fossil: 6,
  refound: 6,
  birthplace: 6,
  remains: 6,
  allyReturns: 6,
  orbitalView: 7,
  oldSun: 7,
  deepSignal: 7,
  succession: 3, twinTide: 3, current: 4, flood: 4, visitors: 4,
  tracks: 5, crossing: 5, kinMarks: 5,
  store: 6, vault: 6, parcel: 6,
  pulse: 7, stormWatch: 7, silentZone: 7,
  stardust: 1, shadow: 1, spectrum: 1, lightTrap: 1,
  parasite: 2, reserve: 2, bridge: 2, partnership: 2,
  rival: 3, migration: 3, nursery: 3, trail: 3,
  echo: 4, aurora: 4, dialect: 4, call: 4,
  split: 5, meeting: 5, surplus: 5, refuge: 5,
  ruins: 6, shells: 6, seal: 6, blueprint: 6,
  silence: 7, sail: 7, relay: 7, thirdVoice: 7,
};
const bodyShapes = new Set(forms.flat());
const earlyForms = catalogue.forms.filter(([, name]) => bodyShapes.has(name));

// Derive progress from actual discoveries so old saves and replays keep the same access.
export function visibleCatalogue(items: ReadonlySet<string>) {
  if (hasVictory(items)) return catalogue;
  const found = (group: Group) => catalogue[group].some(([id]) => items.has(group + '.' + id));
  const advanced = catalogue.forms.some(([id, name]) => !bodyShapes.has(name) && items.has('forms.' + id));
  const stage = Math.max(
    ...catalogue.events.filter(([id]) => items.has('events.' + id)).map(([id]) => eventChapter[id]),
    found('ways') ? 6 : 0,
    found('governments') ? 5 : 0,
    found('neighbours') || advanced ? 3 : 0,
    found('forms') ? 2 : 0,
  );
  return {
    forms: stage >= 3 ? catalogue.forms : found('forms') ? earlyForms : [],
    neighbours: stage >= 4 || found('neighbours') ? catalogue.neighbours : [],
    governments: stage >= 6 || found('governments') ? catalogue.governments : [],
    ways: stage >= 6 ? catalogue.ways : [],
    events: catalogue.events.filter(([id]) => eventChapter[id] <= stage),
    endings: [],
  };
}

export function pendingGoal(key: string | null, items: ReadonlySet<string>) {
  if (!key || items.has(key)) return;
  const visible = visibleCatalogue(items);
  return groups.some(group => visible[group].some(([id]) => group + '.' + id === key)) ? key : undefined;
}

export function readGoal(items: ReadonlySet<string>) {
  try { return pendingGoal(localStorage.getItem(goalKey), items); }
  catch { return undefined; }
}

export function saveGoal(key?: string) {
  try {
    if (key) localStorage.setItem(goalKey, key);
    else localStorage.removeItem(goalKey);
    return true;
  } catch { return false; }
}

// Recover paths recorded before the collection had a separate tab for them.
export function includeVisitedWays(items: Set<string>, visits: readonly { way?: string }[]) {
  for (const { way } of visits) {
    if (way && Object.hasOwn(msg.culture.ways, way)) items.add('ways.' + way);
  }
  return items;
}

export function readCollection(): Set<string> {
  try {
    const data = JSON.parse(localStorage.getItem(storage) ?? '[]');
    if (Array.isArray(data)) return new Set(data.filter(id => typeof id === 'string'));
  } catch { /* Storage is optional. */ }
  return new Set();
}

export function unreadDiscovery(items: ReadonlySet<string>) {
  try {
    const id = localStorage.getItem(unreadKey);
    if (id && items.has(id)) return id;
  } catch { /* Storage is optional. */ }
}

export function markDiscovery(id: string, viewed = false) {
  try {
    if (!viewed) localStorage.setItem(unreadKey, id);
    else if (localStorage.getItem(unreadKey) === id) localStorage.removeItem(unreadKey);
  } catch { /* Keep the indicator in memory when storage is unavailable. */ }
}

// Preview replays skip encounters. Sample one per chapter without changing the journal or rewards.
export function previewCollection(g: Game, episode: EpisodeNumber) {
  const items = new Set<string>();
  const world = g.origin();
  const airborne = creatureHabitat(world, g.biology()) === 'air';
  for (const chapter of episodeNumbers) {
    if (chapter > episode) break;
    const choices = chapter === 2 ? g.biologyChoices() : g.biology();
    const id = discoveryAt(world, chapter, nextDiscovery(world, chapter, 0), choices, [], airborne);
    if (id) items.add('events.' + id);
  }
  return items;
}

export function recordCollection(items: Set<string>) {
  try {
    localStorage.setItem(storage, JSON.stringify([...new Set([...readCollection(), ...items])]));
    return true;
  } catch { return false; }
}

export function discoveries(g: Game) {
  return [...observationsInGame(g).keys()];
}

export type DiscoveryNotice = {
  key: string;
  group: Group;
  id: string;
  label: string;
  achieved?: boolean;
  biology?: readonly number[];
};

export function newDiscoveries(g: Game, collected: ReadonlySet<string>) {
  const notices: DiscoveryNotice[] = [];
  for (const [key, biology] of observationsInGame(g)) {
    if (collected.has(key)) continue;
    const [group, id] = key.split('.') as [Group, string];
    const label = catalogue[group].find(([name]) => name === id)?.[1];
    if (label) notices.push({ key, group, id, label, biology });
  }
  return notices;
}

// Keep the anatomy at the moment of discovery, even if the player advances while notices queue.
function observationsInGame(g: Game) {
  const keys = new Map<string, readonly number[] | undefined>();
  function add(key: string, biology?: readonly number[]) {
    if (!keys.has(key)) keys.set(key, biology);
  }
  const home = g.origin();
  // Search reveals the biosphere before the player commits to a planet.
  if (home.inhabited && home.biosphere === 'green') add('events.greenWorld');
  if (g.selecting()) return keys;
  if (g.screen() === 'nova' && home.star.type === 'O' && novaOutcome(g.stats()).bonus > 0) {
    add('events.blueStar');
  }
  const path = g.biology();
  function addBody(body: readonly number[]) {
    if (body[3] === undefined) return;
    for (const shape of [bodyForm(home, body), creatureForm(home, body)]) {
      const match = catalogue.forms.find(([, label]) => label === shape);
      if (match) add('forms.' + match[0], body);
    }
  }
  addBody(path);
  const others = g.neighbours();
  const known = new Set(others.known);
  let guide = others.guide;
  const successor = g.successor?.();
  const disaster = g.catastrophe?.();
  const active = !g.goal?.() && !g.deathCause?.() && !g.scene?.();
  const rare = g.rare?.();
  if (active && !rare && !successor && !disaster && g.screen() === 'game' && g.current?.().chapter === 3) {
    // The observation directly preceding contact already names the neighbour.
    for (const step of [g.current(), g.sighting()]) {
      if (!step?.discovers) continue;
      known.add(step.discovers);
      const plan = step.neighbourPlan;
      if (step.discovers === 'guides' && plan && plan !== 'single' && plan !== 'pair') guide = plan;
    }
  }
  const original = successor ? anatomyPath(g.biologyChoices().slice(0, successionTurn)) : path;
  if (successor) addBody(original);
  const lost = original[44] !== undefined && known.has('weavers') ? neighbourFate(home, original).lost : undefined;
  const refound = rare?.id === 'refound' || g.history().some(e => e.encounter?.id === 'refound');
  if (known.size) for (const other of neighbours(home, original, guide)) {
    if (!known.has(other.id)) continue;
    const { biology } = neighbourStage(home, other.path, original);
    if (other.id !== lost || refound) addBody(biology);
    add('neighbours.' + (other.id === 'guides' ? guide : other.id), biology);
  }
  if (successor || disaster) add('events.succession');
  if (successor?.tidal || disaster?.successor.tidal) add('events.twinTide');
  if (active && !rare && g.screen() === 'mind') {
    const mind = g.mind() ?? g.initialMind();
    const step = g.mindCurriculum(mind)[mind.choices.length];
    if (step?.event === 'current' || step?.event === 'visitors' || step?.event === 'flood')
      add('events.' + (step.title === msg.succession.tidalTitle ? 'twinTide' : step.event));
  }
  const foundation = g.foundation();
  const pact = foundation?.charter;
  if (pact) add('governments.' + pact.kind);
  if (foundation?.way) add('ways.' + foundation.way);
  for (const entry of g.history()) if (entry.encounter) add('events.' + entry.encounter.id);
  if (rare) add('events.' + rare.id);
  if (g.screen() === 'flight') {
    const route = g.horizon();
    const fate = g.fate?.();
    add('endings.' + (g.future?.() ?? (fate ? ambition(fate) : g.alternate() ?? (legacyEnding(g.foundation(), route) ? 'legacy-' : '') + route)));
  }
  return keys;
}
