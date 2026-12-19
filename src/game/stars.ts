import { msg, formatText } from '../locales/index.ts';
import { formatAge } from '../presentation.ts';

// Game balance, not a stellar population survey. Orbits scale with the
// habitable zone, so the flux index describes heating on comparable orbits.
export const stars = [
  { type: 'M', name: msg.stars.M.name, min: 100000, max: 900000, light: 0, uv: 0,
    hint: msg.stars.M.hint },
  { type: 'K', name: msg.stars.K.name, min: 18000, max: 45000, light: 0, uv: 0,
    hint: msg.stars.K.hint },
  { type: 'G', name: msg.stars.G.name, min: 7500, max: 11500, light: 1, uv: 0,
    hint: msg.stars.G.hint },
  { type: 'A', name: msg.stars.A.name, min: 1400, max: 2600, light: 2, uv: 1,
    hint: msg.stars.A.hint },
  { type: 'B', name: msg.stars.B.name, min: 300, max: 850, light: 2, uv: 2,
    hint: msg.stars.B.hint },
  { type: 'O', name: msg.stars.O.name, min: 4, max: 9, light: 2, uv: 3,
    hint: msg.stars.O.hint },
] as const;

export type Star = typeof stars[number];

export function generateStar(random: () => number) {
  const roll = random();
  const star = stars[[0.17, 0.39, 0.66, 0.84, 0.95, 1].findIndex(limit => roll < limit)];
  return stellarProfile(star, random(), Math.floor(random() * 3));
}

export function stellarProfile(star: Star, lifespan: number, activity: number) {
  return {
    star,
    lifetime: Math.round(star.min + lifespan * (star.max - star.min)),
    initialAge: star.type === 'O' ? 1 : 12,
    stellarLight: Number(star.light),
    flares: star.type === 'M' ? 2 : star.type === 'K' ? 0 : activity,
  };
}

export function remainingTime(millions: number) {
  if (millions < 1) return formatText(msg.time.thousands, { count: Math.max(0, Math.ceil(millions * 1000 - 1e-6)) });
  return formatAge(Math.floor(millions));
}

export function turnDuration(star: Star, duration: number, waiting: boolean, progress: number) {
  // Resolve the very early impacts in shorter intervals for the short O story.
  if (star.type === 'O') return duration / 10;
  return duration * (waiting ? 1.3 : progress >= 65 ? 0.8 : 1);
}

export function stellarEnding(star: Star, episode: number) {
  const event = star.type === 'O'
    ? msg.stars.explosion
    : msg.stars.depleted;
  return event + ' ' + [
    msg.stars.timeout.cell,
    msg.stars.timeout.organism,
    msg.stars.timeout.species,
    msg.stars.timeout.mind,
    msg.stars.timeout.community,
    msg.stars.timeout.foundation,
    msg.stars.timeout.space,
  ][episode - 1];
}
