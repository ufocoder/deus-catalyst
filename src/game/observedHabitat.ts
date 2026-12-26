import { total } from './ecosystem.ts';
import { evolvedForm } from './formTraits.ts';
import { creatureHabitat } from '../morphology.ts';
import { neighbourFate, neighbourStage, neighbours } from './neighbours.ts';
import { habitatState, instincts } from './wildlife.ts';
import type { Game } from './createGame.ts';
import type { Mind } from './mind.ts';

// Visits require actual contact and a shared habitat. Do not reveal undiscovered
// body plans, a lost lineage, or the player's own successor as a neighbour.
export function observedHabitat(game: Game, stage: number, event?: string, mind?: Mind) {
  const home = game.origin(), body = game.biology(), contacts = game.neighbours();
  const env = habitatState(game.planet(), body, game.decisions(), game.stats(), stage, event);
  if (!env) return;
  const census = game.ecosystem?.()?.species;
  if (census?.length) {
    const local = census.find(s => s.id === env.id);
    env.migration = local?.migrants ?? 0;
    env.competitors = census.filter(s => s.id !== env.id && !s.extinct &&
      s.counts.some((n, i) => n > 0 && (local?.counts[i] ?? 0) > 0) &&
      instincts[s.id][0] === instincts[env.id][0]).length;
    const diversity = census.filter(s => total(s) > 0).length / census.length;
    env.food = Math.round(env.food * (.65 + .35 * diversity));
    if (env.food < 32 && env.weather === 'calm') env.weather = 'hunger';
  }
  if (mind?.isolated || game.successor() || !contacts.known.size) return env;
  const lost = body[44] === undefined || !contacts.known.has('weavers') ? undefined : neighbourFate(home, body).lost;
  const visitors = neighbours(home, body, contacts.guide).filter(n => n.id !== lost && contacts.known.has(n.id));
  // During scarcity, a known competitor returns first. Keep diplomatic trust intact.
  if (env.food < 40 && env.competitors) {
    const rival = (n: typeof visitors[number]) => {
      const id = evolvedForm(home, neighbourStage(home, n.path, body).biology);
      return Number(!!id && instincts[id][0] === instincts[env.id][0]);
    };
    visitors.sort((a,b) => rival(b) - rival(a));
  }
  for (const other of visitors) {
    const { biology } = neighbourStage(home, other.path, body);
    if (creatureHabitat(home, biology, stage) !== env.habitat) continue;
    if (census?.find(s => s.id === evolvedForm(home, biology))?.extinct) continue;
    const trust = (mind ?? contacts)[other.id] ?? 0;
    env.visitor = { biology, name: other.name, trust };
    break;
  }
  return env;
}
