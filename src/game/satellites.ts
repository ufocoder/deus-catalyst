import type { System } from '../world.ts';
import type { Effect } from './types.ts';

// Independent stream keeps planet generation and replay seeds stable.
export function satellites(seed: number, giant: boolean) {
  let state = Math.floor(seed * 1e6) + 1;
  const random = () => (state = state * 16807 % 2147483647) / 2147483647;
  const rings = giant && random() < 0.55;
  const count = rings ? 0 : giant ? 1 + Math.floor(seed) % 3 : Math.floor(seed) % 4;
  const moons = Array.from({ length: count }, (_, i) => ({
    mass: 0.25 + random() * 1.75,
    distance: 1 + i * 0.65 + random() * 0.5,
    eccentricity: random() * 0.25,
    phase: random() * 2 * Math.PI,
    tilt: (random() - 0.5) * 0.7,
    ice: random() < 0.4,
  }));
  // Relative gameplay indices, not absolute tide heights or heat fluxes.
  const tide = moons.reduce((sum, m) => sum + m.mass / m.distance ** 3, 0);
  const tidalHeat = moons.some(m => m.eccentricity > 0.1 && m.mass / m.distance ** 3 > 0.55);
  return { rings, moons, tide, tidalHeat };
}

export function moonSummary(w: System) {
  const count = w.moons.length;
  if (!count) return 'Спутников нет.';
  const label = ['','Один спутник','Два спутника','Три спутника'][count];
  if (w.star.type === 'O') return label + '.';
  if (w.kind === 'icy' && w.tidalHeat) return label + '. Приливный нагрев помогает сохранить воду подо льдом.';
  if (w.tide > 1.1) return label + '. Сильные приливы могут рассеять органику.';
  if (w.kind === 'rocky' && w.tide >= 0.35) return label + '. Отливы помогают накапливать органику на мелководье.';
  return label + '.';
}

export function tidalEvent(w: System) {
  if (!w.moons.length) return;
  const strong = w.tide > 1.1;
  const coast = w.kind === 'rocky';
  const ice = w.kind === 'icy';
  const exposed = coast ? 'на отмелях' : ice ? 'у кромки льда' : 'на краях облаков';
  return {
    danger: strong,
    title: w.moons.length > 1 ? 'Приливы нескольких спутников' : 'Притяжение спутника',
    summary: strong ? 'Сильное перемешивание' : w.tidalHeat ? 'Приливный нагрев' : 'Циклы приливов',
    hint: strong
      ? 'Сильные течения рассеивают органику ' + exposed + '.'
      : coast
        ? 'При отливе вода испаряется, и на отмелях накапливаются молекулы.'
        : ice
          ? 'Движение льда перемешивает воду и переносит вещества к границе со льдом.'
          : 'Приливные потоки перемешивают капли на краях облаков.',
    apply(choice: number): Effect {
      if (choice === 0 && w.tidalHeat) return { energy: 5 };
      if (choice !== 2) return {};
      if (strong) return { concentration: -8, stability: -5 };
      if (w.kind === 'giant') return { stability: -2 };
      return { concentration: w.tide >= 0.35 ? 7 : 2 };
    },
  };
}
