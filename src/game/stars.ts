import { formatAge } from '../presentation.ts';

// Game balance, not a stellar population survey. Orbits scale with the
// habitable zone, so the flux index describes heating on comparable orbits.
export const stars = [
  { type: 'M', name: 'Красная', min: 100000, max: 900000, light: 0, uv: 0,
    hint: 'У звезды мало тепла, но вспышки часты. На близкой орбите ищи планету, где вода защитит молекулы от излучения.' },
  { type: 'K', name: 'Оранжевая', min: 18000, max: 45000, light: 0, uv: 0,
    hint: 'Звезда светит ровно и редко вспыхивает. На ближних орбитах у жизни есть миллиарды лет, чтобы развиться.' },
  { type: 'G', name: 'Жёлтая', min: 7500, max: 11500, light: 1, uv: 0,
    hint: 'Вблизи звезды вода испаряется, вдали замерзает. На средних орбитах у океанов больше шансов сохраниться.' },
  { type: 'A', name: 'Белая', min: 1400, max: 2600, light: 2, uv: 1,
    hint: 'Яркий свет быстро прогревает планеты. На мелководье ультрафиолет разрушает органику, а на глубине она лучше защищена.' },
  { type: 'B', name: 'Бело-голубая', min: 300, max: 850, light: 2, uv: 2,
    hint: 'Звезда быстро расходует топливо и излучает много ультрафиолета. Ищи укрытие для первых молекул под водой или льдом.' },
  { type: 'O', name: 'Голубая', min: 4, max: 9, light: 2, uv: 3,
    hint: 'Звезде осталось всего несколько миллионов лет. Она вспыхнет сверхновой раньше, чем на планетах появится первая клетка.' },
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
  if (millions < 1) return Math.max(0, Math.ceil(millions * 1000 - 1e-6)) + ' тыс. лет';
  return formatAge(Math.floor(millions));
}

export function turnDuration(star: Star, duration: number, waiting: boolean, progress: number) {
  // Resolve the very early impacts in shorter intervals for the short O story.
  if (star.type === 'O') return duration / 10;
  return duration * (waiting ? 1.3 : progress >= 65 ? 0.8 : 1);
}

export function stellarEnding(star: Star, episode: number) {
  const event = star.type === 'O'
    ? 'Звезда вспыхнула сверхновой. Ударная волна сорвала атмосферу планеты.'
    : 'Звезда исчерпала водород в ядре и расширилась. Сильный нагрев уничтожил пригодную для жизни среду.';
  return event + ' ' + [
    'Первая клетка так и не появилась.',
    'Клетки не успели образовать единый организм.',
    'Вид исчез, не успев создать цивилизацию.',
    'Группы не успели основать первое поселение.',
    'Поселения не успели объединиться в цивилизацию.',
    'Последний сигнал с космодрома оборвался до старта.',
  ][episode - 1];
}
