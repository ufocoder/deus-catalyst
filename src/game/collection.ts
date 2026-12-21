import { ambition } from './civilizations.ts';
import { msg } from '../locales/index.ts';
import { bodyForm, creatureForm, creatureHabitat, forms } from '../morphology.ts';
import { alternates } from './alternateEndings.ts';
import { projects, routes } from './horizons.ts';
import { discoveryAt, discoveryIds, nextDiscovery, type Discovery } from './rareEvents.ts';
import { episodeNumbers, type EpisodeNumber } from './preview.ts';
import { legacyEnding } from './civilizationLegacy.ts';
import type { Game } from './createGame.ts';

const storage = 'deus.discoveries.v1';
const unreadKey = 'deus.discoveries.unread';
export const catalogue = {
  forms: Object.entries(msg.forms).filter(([id]) => id !== 'embryo'),
  neighbours: [...Object.entries(msg.species), ...Object.entries(msg.guides).map(([id, g]) => [id, g.name])],
  governments: Object.entries(msg.community.governments),
  events: discoveryIds.map((id): [Discovery, string] => [id, msg.rare[id].title]),
  endings: [...Object.entries(msg.culture.destinies).filter(([id]) => !['garden','planetMind','seeds'].includes(id)).map(([id,e]) => [id, e.title]),
    ...routes.flat().map(id => [id, projects[id].title]),
    ...Object.entries(msg.endings).map(([id, e]) => ['legacy-' + id, e.title]),
    ...alternates.map(id => [id, msg.alternate[id].title])],
};
export type Group = keyof typeof catalogue;
export const groups = Object.keys(catalogue) as Group[];

export function hasVictory(items: ReadonlySet<string>) {
  return catalogue.endings.some(([id]) => items.has('endings.' + id));
}

const eventChapter: Record<Discovery, EpisodeNumber> = {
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
    ...discoveryIds.filter(id => items.has('events.' + id)).map(id => eventChapter[id]),
    found('governments') ? 5 : 0,
    found('neighbours') || advanced ? 3 : 0,
    found('forms') ? 2 : 0,
  );
  return {
    forms: stage >= 3 ? catalogue.forms : found('forms') ? earlyForms : [],
    neighbours: stage >= 4 || found('neighbours') ? catalogue.neighbours : [],
    governments: stage >= 6 || found('governments') ? catalogue.governments : [],
    events: catalogue.events.filter(([id]) => eventChapter[id] <= stage),
    endings: [],
  };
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
  const keys: string[] = [];
  if (g.selecting()) return keys;
  const path = g.biology();
  if (path[3] !== undefined) {
    for (const shape of [bodyForm(g.origin(), path), creatureForm(g.origin(), path)]) {
      const match = catalogue.forms.find(([, label]) => label === shape);
      if (match) keys.push('forms.' + match[0]);
    }
  }
  const others = g.neighbours();
  for (const id of others.known) {
    const key = id === 'guides' ? others.guide : id;
    if (key) keys.push('neighbours.' + key);
  }
  const pact = g.foundation()?.charter;
  if (pact) keys.push('governments.' + pact.kind);
  for (const entry of g.history()) if (entry.encounter) keys.push('events.' + entry.encounter.id);
  if (g.screen() === 'flight') {
    const route = g.horizon();
    const fate = g.fate?.();
    keys.push('endings.' + (fate ? ambition(fate) : g.alternate() ?? (legacyEnding(g.foundation(), route) ? 'legacy-' : '') + route));
  }
  return keys;
}
