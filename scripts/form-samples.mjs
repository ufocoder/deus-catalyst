import { generateWorld, systemAt, startingConditions } from '../src/world.ts';
import { resolveTurn } from '../src/game/turn.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { chemistryStrategy } from '../src/game/lifeChance.ts';
import { msg } from '../src/locales/index.ts';
import { examples, formPath } from '../src/testing/formPaths.ts';
export { shapeTurns } from '../src/testing/formPaths.ts';
export function firstCell(home) {
  let age = home.initialAge;
  let stats = startingConditions(systemAt(home, 0, age));
  let chemistry = [];
  for (const [i, step] of planetRoutes[home.kind].entries()) {
    const turn = resolveTurn({ world: systemAt(home, i, age), episode: 1, step, stats, chemistry, biology: [] },
      step.choices[Number(chemistryStrategy[i]) - 1]);
    age = Math.round((age + turn.elapsed) * 1e6) / 1e6;
    if (turn.reason || age >= home.lifetime) return;
    stats = turn.stats;
    chemistry = turn.chemistry;
  }
  return { age, stats, chemistry };
}

// Six choices define the ancestor, symmetry, niche and final specialization.
const system = generateWorld(() => .5);
export const samples = Object.entries(examples).map(([id, [slot, code]]) => {
  const home = { ...system, ...system.candidates.find(body => body.slot === slot) };
  return { id, name: msg.forms[id], home, cell: firstCell(home), path: formPath(code) };
});
