import { total } from './ecosystem.ts';
import { evolvedForm } from './formTraits.ts';
import { creatureHabitat } from '../morphology.ts';
import { neighbourFate, neighbourStage, neighbours } from './neighbours.ts';
import { habitatState } from './wildlife.ts';
import type { Game } from './createGame.ts';
import type { Mind } from './mind.ts';

// Visits require actual contact and a shared habitat. Do not reveal undiscovered
// body plans, a lost lineage, or the player's own successor as a neighbour.
export function observedHabitat(game: Game, stage: number, event?: string, mind?: Mind) {
  const home = game.origin(), body = game.biology(), contacts = game.neighbours();
  const env = habitatState(game.planet(), body, game.decisions(), game.stats(), stage, event);
  if (!env) return;
  const census = game.ecosystem?.()?.species;
  if (census) {
    const diversity = census.filter(s => total(s) > 0).length / census.length;
    env.food = Math.round(env.food * (.65 + .35 * diversity));
    if (env.food < 32 && env.weather === 'calm') env.weather = 'hunger';
  }
  if (mind?.isolated || game.successor() || !contacts.known.size) return env;
  const lost = body[44] === undefined || !contacts.known.has('weavers') ? undefined : neighbourFate(home, body).lost;
  const visitors = neighbours(home, body, contacts.guide).filter(n => n.id !== lost && contacts.known.has(n.id));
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
