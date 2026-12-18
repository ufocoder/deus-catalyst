import type { System } from '../world.ts';

export type FlightSky = Pick<System, 'moons' | 'sunlight'>;

// Keep each satellite clear of the launch path, tracking dishes and solar panels.
// The inner moon fills the telescope view. The others recede in orbital order.
const positions = {
  bay: [
    [264, 93, 22],
    [224, 56, 10],
    [117, 65, 8],
    [295, 64, 6],
    [90, 83, 5],
  ],
  transit: [
    [201, 83, 56],
    [286, 65, 12],
    [118, 51, 9],
    [313, 84, 6],
    [92, 72, 5],
  ],
  orbit: [
    [97, 56, 11],
    [315, 59, 8],
    [76, 80, 6],
    [115, 34, 5],
    [279, 35, 4],
  ],
} as const;

export function flightMoons(world: FlightSky, view: keyof typeof positions) {
  return world.moons.map((moon, index) => {
    const [x, y, size] = positions[view][index];
    const radius = Math.round(size * (0.7 + 0.3 * Math.cbrt(moon.mass)));
    return { x, y, radius, icy: moon.ice && world.sunlight === 0 };
  });
}
