// node --experimental-strip-types scripts/legacy-balance.mjs
// Paired runs after the exact same first three episodes. Only the inherited traits differ.
import { samples } from './form-samples.mjs';
import { replayAwakening } from '../src/game/flightCheck.ts';
import { learn, curriculum } from '../src/game/mind.ts';
import { culturalLessons } from '../src/game/culture.ts';
import { meet, socialStory, organize } from '../src/game/community.ts';
import { livingStrategies, cultureStrategy, societyStrategy } from '../src/game/preview.ts';
import { pathTrial } from './path-trial.mjs';

function trial({ home, name }, start, way, n, enabled, changes) {
  let mind = { ...start.mind };
  if (!enabled) delete mind.formLegacy;
  const pick = (index, key) => changes[index] ?? Number(key) - 1;
  const lessons = curriculum(mind.path, home.kind, mind.isolated, true, undefined, mind.habitat);
  for (const i of lessons.keys()) {
    const turn = learn(mind, culturalLessons(lessons, mind)[i], pick(i, cultureStrategy[i]), i === lessons.length - 1);
    if (turn.failure) return 4;
    mind = turn.next;
  }
  let community = meet(mind, home.terrainSeed & 3);
  for (const [i, key] of [...societyStrategy].entries()) {
    const turn = organize(community, socialStory(community, mind), pick(25 + i, key));
    if (turn.failure) return 5;
    community = turn.next;
  }
  return pathTrial({ home, name }, { ...start, mind, community }, way, n, changes).episode;
}

const results = {};
let seed = 134785;
for (const sample of samples) {
  const start = replayAwakening(sample.home, sample.cell, sample.path, sample.name);
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const scenarios = Array.from({ length: 60 }, () =>
    Array.from({ length: 75 }, () => random() < .1 ? Math.floor(random() * 3) : undefined));
  for (const way of [...Object.keys(livingStrategies), 'engineer']) {
    const row = results[way] ??= { runs: 0, before: 0, after: 0, gains: 0, losses: 0 };
    for (const [n, changes] of scenarios.entries()) {
      const before = trial(sample, start, way, n, false, changes) === 8;
      const after = trial(sample, start, way, n, true, changes) === 8;
      row.runs++;
      row.before += Number(before);
      row.after += Number(after);
      row.gains += Number(after && !before);
      row.losses += Number(before && !after);
    }
  }
}
console.table(results);
