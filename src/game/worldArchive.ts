import { bodyForm } from '../morphology.ts';
import { msg } from '../locales/index.ts';
import { climate, climates, type Climate } from './livingWorlds.ts';
import { catalogue, discoveries } from './collection.ts';
import type { Game } from './createGame.ts';
import { evolvedForm, type FormId } from './formTraits.ts';
import type { Way } from './civilizations.ts';
import { settlementPlan, type SettlementPlan } from './settlements.ts';

// Keep the most recent histories plus a representative of every discovered
// lineage, civilization and planet trait. A new game must never relock them.
export const historyLimit = 60;
function compact(rows: Visit[]) {
  const represented = new Set<string>();
  return rows.filter((row, i) => {
    const keys = [row.type, row.root + '/' + row.form, row.way ?? ''];
    const keep = i < historyLimit || keys.some(k => !represented.has(k));
    for (const k of keys) represented.add(k);
    return keep;
  });
}
export const archiveKey = 'deus.worlds.v1';
export type Visit = {
  key: string; name: string; type: Climate; seed: number;
  root?: FormId; form?: FormId; way?: Way; village?: SettlementPlan;
  events: string[]; responses: number[]; ending?: string;
};

export function readVisits(): Visit[] {
  try {
    const rows = JSON.parse(localStorage.getItem(archiveKey) ?? '[]');
    return Array.isArray(rows) ? rows.filter(v => v && typeof v.name === 'string' &&
      climates.includes(v.type) && Array.isArray(v.events) && Array.isArray(v.responses) && Number.isFinite(v.seed) &&
      (!v.way || Object.hasOwn(msg.culture.ways, v.way)) &&
      (!v.village || ['land','air','water','ice'].includes(v.village.medium) &&
        Number.isFinite(v.village.seed) && [0,1,2,3].includes(v.village.style) &&
        [0,1,2,3].includes(v.village.region)) &&
      [v.root,v.form].every(id => !id || Object.hasOwn(msg.forms, id))) : [];
  } catch { return []; }
}

export function visit(g: Game): Visit | undefined {
  if (g.selecting()) return;
  const w = g.origin(), path = g.biology(), way = g.foundation()?.way;
  const root = catalogue.forms.find(([, name]) => name === bodyForm(w, path))?.[0] as FormId | undefined;
  const events = g.history().flatMap(h => h.encounter ? [h.encounter.id] : []);
  return {
    key: [w.starSeed, w.slot, w.terrainSeed].join('/'), seed: w.terrainSeed,
    name: g.names().planet, type: climate(w), events, root,
    responses: g.history().flatMap(h => h.encounter ? [h.encounter.choice] : []),
    form: root && evolvedForm(w, path), way,
    village: way && settlementPlan(w, path),
    ending: g.screen() === 'flight' ? discoveries(g).find(k => k.startsWith('endings.'))?.slice(8) : undefined,
  };
}

// A rewind can produce another ending on the same planet. Keep completed branches.
export function saveVisit(v: Visit) {
  try {
    const previous = readVisits().filter(x => x.key !== v.key || (x.ending && (x.ending !== v.ending || x.form !== v.form || x.way !== v.way)));
    localStorage.setItem(archiveKey, JSON.stringify(compact([v, ...previous])));
    return true;
  } catch { return false; }
}
