// Fixed environmental profiles let the two starting points share one history.
// The age is the beginning of that history, before the first cells appear.
export const biospheres = {
  young:    { terrainSeed: 112, water: 1, volcanism: 2, pressure: 1.3, age: 12,   vitality: 5, ecosystem: 0, mutability: 0 },
  ocean:    { terrainSeed: 369, water: 2, volcanism: 1, pressure: 1.1, age: 350,  vitality: 2, ecosystem: 5, mutability: 0 },
  green:    { terrainSeed: 574, water: 1, volcanism: 1, pressure: 1.2, age: 820,  vitality: 0, ecosystem: 8, mutability: 0 },
  glacier:  { terrainSeed: 715, water: 2, volcanism: 0, pressure: 0.8, age: 1250, vitality: 8, ecosystem: -3, mutability: 0 },
  recovery: { terrainSeed: 823, water: 1, volcanism: 1, pressure: 1,   age: 2480, vitality: 0, ecosystem: -3, mutability: 9 },
  ancient:  { terrainSeed: 946, water: 1, volcanism: 1, pressure: 0.9, age: 7500, vitality: 3, ecosystem: 0, mutability: 4 },
} as const;
export type Biosphere = keyof typeof biospheres;
export const biosphereIds = Object.keys(biospheres) as Biosphere[];
