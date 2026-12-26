// node --experimental-strip-types scripts/ice-balance.mjs
import { generateWorld, systemAt, startingConditions } from '../src/world.ts';
import { resolveTurn } from '../src/game/turn.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { chemistryStrategy } from '../src/game/lifeChance.ts';
import { iceForms, iceNiche } from '../src/morphology.ts';
import { canLaunch, iceStrategy } from '../src/game/flightCheck.ts';

let seed = 252517;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const results = Object.fromEntries(iceForms.map(id => [id, { previous: 0, ice: 0, changed: 0 }]));

function firstCell(home) {
  let age = home.initialAge;
  let stats = startingConditions(systemAt(home, 0, age));
  let chemistry = [];
  for (const [i, step] of planetRoutes.icy.entries()) {
    const turn = resolveTurn({ world: systemAt(home, i, age), episode: 1, step, stats, chemistry, biology: [] },
      step.choices[Number(chemistryStrategy[i]) - 1]);
    age = Math.round((age + turn.elapsed) * 1e6) / 1e6;
    if (turn.reason || age >= home.lifetime) return;
    stats = turn.stats;
    chemistry = turn.chemistry;
  }
  return { age, stats, chemistry };
}

// Compare launch outcomes, including succession. Keep the niche and diet fixed.
let count = 0;
for (let i = 0; i < 800 && count < 500; i++) {
  const system = generateWorld(random);
  if (system.star.type === 'O') continue;
  for (const candidate of system.candidates) {
    if (candidate.kind !== 'icy' || count >= 500) continue;
    const home = { ...system, ...candidate };
    const cell = firstCell(home);
    if (!cell) continue;
    count++;
    const changes = Array.from({ length: iceStrategy(iceForms[0]).creatures.length },
      () => random() < .1 ? 1 + Math.floor(random() * 3) : 0);
    changes[12] = changes[13] = 0;
    for (const id of iceForms) {
      const { cells, creatures } = iceStrategy(id);
      const path = [...creatures].map((c, j) => changes[j] || c);
      const launch = niche => canLaunch(home, cell, [cells + path.with(12, niche + 1).join('')]);
      const previous = launch(0);
      const ice = launch(iceNiche);
      results[id].previous += Number(previous);
      results[id].ice += Number(ice);
      results[id].changed += Number(previous !== ice);
    }
  }
}
console.log({ count, results });
