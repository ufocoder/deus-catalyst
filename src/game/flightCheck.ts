import { crisis } from '../crises.ts';
import { advance, campaign, founding, readiness, repair } from '../society.ts';
import { biologyRoutes } from '../scenarios/biology.ts';
import { movementStep } from '../scenarios/movement.ts';
import { systemAt, type World } from '../world.ts';
import { initialPopulation, resolveTurn } from './turn.ts';
import type { Stats } from './types.ts';

export type FirstCell = { age: number; stats: Stats; chemistry: number[] };

// A successful replay proves reachability. Failed probes do not prove impossibility.
const strategies = [
  '21212133122232232113322212111123312222213231321121121',
  '22212133122232232113322212111123312222213231321121121',
];

export function canLaunch(home: World, cell: FirstCell) {
  return strategies.some(strategy => {
    let age = cell.age;
    let stats = { ...cell.stats, ...initialPopulation(cell.stats) };
    let biology: number[] = [];
    const route = biologyRoutes[home.kind];
    for (const [i, base] of route.entries()) {
      const world = systemAt(home, cell.chemistry.length + i, age);
      const step = movementStep(base, home, biology);
      const choice = step.choices[Number(strategy[i]) - 1];
      if (!choice) return false;
      const result = resolveTurn({ world, episode: 2, step, stats, chemistry: cell.chemistry, biology }, choice);
      age = Math.round((age + result.elapsed) * 1e6) / 1e6;
      if (result.reason || age >= home.lifetime) return false;
      stats = result.stats;
      biology = result.biology;
    }

    const index = cell.chemistry.length + route.length - 1;
    const story = campaign(systemAt(home, index, age));
    let society = founding(stats.intellect, stats.ecosystem, biology[17] === 0);
    let reserves = 2;
    while (age < home.lifetime) {
      const decision = crisis(systemAt(home, index, age), society) ?? story[society.path.length];
      // Every decision, repair and launch costs ten thousand years.
      age = Math.round((age + 0.01) * 1e6) / 1e6;
      if (age >= home.lifetime) return false;
      if (decision) {
        const conserveEnergy = !decision.event && [3, 12].includes(society.path.length);
        society = advance(society, decision, conserveEnergy ? 1 : 0);
        if (society.failure) return false;
      } else {
        const [missing] = readiness(society.levels);
        if (missing === undefined) return true;
        if (!reserves) return false;
        society = repair(society, missing);
        reserves--;
      }
    }
    return false;
  });
}
