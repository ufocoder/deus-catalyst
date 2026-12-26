// node --experimental-strip-types scripts/form-balance.mjs [path to previous source tree]
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { samples, shapeTurns } from './form-samples.mjs';
import { canLaunch } from '../src/game/flightCheck.ts';

const baseline = process.argv[2] && (await import(pathToFileURL(resolve(process.argv[2], 'src/game/flightCheck.ts')))).canLaunch;
const count = 250;
const results = [];
for (const { id, home, cell, name, path } of samples) {
  let seed = 164357;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let wins = 0, gains = 0, losses = 0;
  for (let i = 0; i < count; i++) {
    const route = Array.from(path, (key, j) =>
      j >= 25 && !shapeTurns.includes(j) && random() < .1 ? 1 + Math.floor(random() * 3) : key).join('');
    const after = canLaunch(home, cell, [route], name);
    wins += Number(after);
    if (baseline) {
      const before = baseline(home, cell, [route], name);
      gains += Number(after && !before);
      losses += Number(!after && before);
    }
  }
  results.push({ id, count, wins, ...(baseline && { gains, losses }) });
}
console.table(results);
for (const key of Object.keys(results[0]).slice(1)) console.log(key, results.reduce((sum, row) => sum + row[key], 0));
