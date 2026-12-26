// node --experimental-strip-types scripts/path-balance.mjs [trials per form] [seed] [redraw probability]
import { samples } from './form-samples.mjs';
import { replayCommunity } from '../src/game/flightCheck.ts';
import { livingStrategies } from '../src/game/preview.ts';
import { pathTrial } from './path-trial.mjs';

const trials = Number(process.argv[2] ?? 120);
let seed = Number(process.argv[3] ?? 74729);
const rate = Number(process.argv[4] ?? .1);
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const results = {};
for (const sample of samples) {
  const start = replayCommunity(sample.home, sample.cell, sample.path, sample.name);
  if (!start) throw Error(sample.id);
  for (let n = 0; n < trials; n++) {
    // All paths get the same perturbations, including an unchanged choice on some redraws.
    const changes = Array.from({ length: 75 }, () => random() < rate ? Math.floor(random() * 3) : undefined);
    for (const way of [...Object.keys(livingStrategies), 'engineer']) {
      const row = results[way] ??= { runs: 0, lost6: 0, lost7: 0, wins: 0, risks6: [0,0,0,0], risks7: [0,0,0,0,0] };
      const { episode, risks } = pathTrial(sample, start, way, n, changes);
      row.runs++;
      if (episode === 8) row.wins++;
      else {
        row['lost' + episode]++;
        for (const i of risks) row['risks' + episode][i]++;
      }
    }
  }
}
for (const [way, row] of Object.entries(results)) console.log(way, (100 * row.wins / row.runs).toFixed(2), JSON.stringify(row));
