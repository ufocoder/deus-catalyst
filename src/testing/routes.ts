import { generateWorld, systemAt } from '../world.ts';
import { chemistryStrategy, playableSystem, simulateChemistry } from '../game/lifeChance.ts';
import { replayCommunity } from '../game/flightCheck.ts';
import { evolvedForm } from '../game/formTraits.ts';
import { examples, formPath } from './formPaths.ts';
import { ambitions, civilizationStory, type Way } from '../game/civilizations.ts';
import { firstSettlement, foundationStory, settle } from '../game/foundation.ts';
import { settlementPlan } from '../game/settlements.ts';
import { legacyEnding } from '../game/civilizationLegacy.ts';
import { alternateEnding } from '../game/alternateEndings.ts';
import { projects, routes } from '../game/horizons.ts';
import { foundationStrategy, previewVictory, type Preview, type TestRoute } from '../game/preview.ts';
import { msg } from '../locales/index.ts';

// Use only orbits offered by the real picker, including the cold outer rocky planet.
export function testPlanets() {
  const system = playableSystem(0, () => generateWorld(() => .5));
  return system.forecast.selectable.map(body => ({ ...system, ...body }));
}

export function planetForms(home: TestRoute['home']) {
  const cell = simulateChemistry(home, Array.from(chemistryStrategy, key => Number(key) - 1));
  if (!cell) return [];
  const found = new Map<string, TestRoute>();
  for (const code of new Set(Object.values(examples).map(([, code]) => code))) {
    const path = formPath(code);
    const start = replayCommunity(home, cell, path);
    if (!start) continue;
    const form = evolvedForm(home, start.body);
    // A forced succession must not be mistaken for a selectable form.
    if (form && !found.has(form) && replayCommunity(home, cell, path, msg.forms[form]))
      found.set(form, { home, path, form });
  }
  return [...found.values()].sort((a,b) => msg.forms[a.form].localeCompare(msg.forms[b.form]));
}

export type Ending = { label: string; preview: Pick<Preview, 'result' | 'alternate' | 'destiny'> };
export function endings(route: TestRoute, way: Way): Ending[] {
  if (way !== 'engineer') return ambitions[way].map(destiny =>
    ({ label: msg.culture.destinies[destiny].title, preview: { destiny } }));
  const { home, path, form } = route;
  const cell = simulateChemistry(home, Array.from(chemistryStrategy, key => Number(key) - 1));
  const start = cell && replayCommunity(home, cell, path, msg.forms[form]);
  if (!start) return [];
  const { mind, community, body, stats, index } = start;
  let age = start.age;
  let town = firstSettlement(mind, community);
  const story = foundationStory(settlementPlan(home, body).medium, mind, town.charter, msg.forms[form]);
  for (const key of foundationStrategy) {
    const step = settle(town, civilizationStory(story, mind, town), Number(key) - 1);
    if (step.failure) return [];
    age += step.duration;
    town = step.next;
  }
  const world = systemAt(home, index, age);
  const list: Ending[] = [];
  for (const result of routes.flat()) {
    const { society } = previewVictory(world, stats, body, mind, result, town);
    list.push({ label: (legacyEnding(town, result) ?? projects[result]).title, preview: { result } });
    const alternate = alternateEnding(society, stats.ecosystem, town);
    if (alternate) list.push({ label: msg.alternate[alternate].title, preview: { result, alternate } });
  }
  // The council must actually offer surrender; a machine project alone is insufficient.
  try {
    previewVictory(world, stats, body, mind, 'machines', town, 'lastOrder');
    list.push({ label: msg.alternate.lastOrder.title, preview: { result: 'machines', alternate: 'lastOrder' } });
  } catch (error) {
    if (!(error instanceof Error && error.message === 'Unreachable last order in preview')) throw error;
  }
  return list;
}
