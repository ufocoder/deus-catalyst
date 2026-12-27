// Paired runs isolate the first discovery affected by the new rule in chapters 6 and 7.
// Earlier chapters use the same proven route, without optional rewards, in both arms.
import { samples } from './form-samples.mjs';
import { pathTrial } from './path-trial.mjs';
import { replayCommunity } from '../src/game/flightCheck.ts';
import { livingStrategies } from '../src/game/preview.ts';
import { encounterAt, encounterOptions } from '../src/game/encounterPlan.ts';
import { nextDiscovery, heritageTurn, rewardedScores } from '../src/game/rareEvents.ts';
import { climate, cellLegacy } from '../src/game/livingWorlds.ts';

let seed = 74729;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const results = {};
for (const sample of samples) {
  const { home, cell, path, name } = sample;
  const start = replayCommunity(home, cell, path, name);
  if (!start) throw Error(sample.id);
  for (let n = 0; n < 30; n++) {
    const changes = Array.from({ length: 75 }, () => random() < .1 ? Math.floor(random() * 3) : undefined);
    for (const way of [...Object.keys(livingStrategies), 'engineer']) {
      const row = results[way] ??= { runs: 0, before: 0, after: 0 };
      row.runs++;
      for (const mode of ['before','after']) {
        const trial = pathTrial(sample, start, way, n, changes, (episode, turn, scores, choices) => {
          const living = episode === 7 && way !== 'engineer';
          if (turn !== (living ? heritageTurn(7, true) : nextDiscovery(home, episode, 0))) return scores;
          const plan = { episode, world: home, airborne: start.mind.habitat === 'air', living };
          if (mode === 'after') {
            plan.climate = climate(home);
            plan.inherited = cellLegacy(true, [...path].map(key => Number(key) - 1));
          }
          const id = encounterAt(plan, turn, choices, []);
          const options = encounterOptions(plan, turn, id, scores, []);
          return rewardedScores(scores, options[n % 2]);
        });
        if (trial.episode === 8) row[mode]++;
      }
    }
  }
}
console.table(results);
