import { msg } from '../locales/index.ts';
import { bodyForm, creatureForm } from '../morphology.ts';
import { alternates } from './alternateEndings.ts';
import { projects, routes } from './horizons.ts';
import { discoveryIds } from './rareEvents.ts';
import { legacyEnding } from './civilizationLegacy.ts';
import type { Game } from './createGame.ts';

const storage = 'deus.discoveries.v1';
export const catalogue = {
  forms: Object.entries(msg.forms).filter(([id]) => id !== 'embryo'),
  neighbours: [...Object.entries(msg.species), ...Object.entries(msg.guides).map(([id, g]) => [id, g.name])],
  governments: Object.entries(msg.community.governments),
  events: discoveryIds.map(id => [id, msg.rare[id].title]),
  endings: [...routes.flat().map(id => [id, projects[id].title]),
    ...Object.entries(msg.endings).map(([id, e]) => ['legacy-' + id, e.title]),
    ...alternates.map(id => [id, msg.alternate[id].title])],
};
export type Group = keyof typeof catalogue;
export const groups = Object.keys(catalogue) as Group[];

export function hasVictory(items: ReadonlySet<string>) {
  return catalogue.endings.some(([id]) => items.has('endings.' + id));
}

export function readCollection(): Set<string> {
  try {
    const data = JSON.parse(localStorage.getItem(storage) ?? '[]');
    if (Array.isArray(data)) return new Set(data.filter(id => typeof id === 'string'));
  } catch { /* Storage is optional. */ }
  return new Set();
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
    keys.push('endings.' + (g.alternate() ?? (legacyEnding(g.foundation(), route) ? 'legacy-' : '') + route));
  }
  return keys;
}
