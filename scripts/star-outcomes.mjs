// Run with node --experimental-strip-types scripts/star-outcomes.mjs.
// Use the same planets and choices across classes. Only the star changes.
import { generateWorld } from '../src/world.ts';
import { reachesFirstCell, sampleRoute } from '../src/game/lifeChance.ts';
import { stars, stellarProfile } from '../src/game/stars.ts';

let seed = 12345;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const count = 5000;
const successes = stars.map(() => 0);

for (let i = 0; i < count; i++) {
  const system = generateWorld(random);
  const body = system.candidates[Math.floor(random() * system.candidates.length)];
  const choices = sampleRoute(random);
  const lifespan = random();
  const activity = Math.floor(random() * 3);
  stars.forEach((star, index) => {
    const home = { ...system, ...body, ...stellarProfile(star, lifespan, activity) };
    if (reachesFirstCell(home, choices)) successes[index]++;
  });
}
stars.forEach((star, i) => console.log(star.type, successes[i], '/', count, Math.round(100 * successes[i] / count) + '%'));
