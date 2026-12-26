// A nine-cell path alternates colours on the checkerboard, so both endpoints
// must belong to the five even squares. Every distinct pair has a solution.
export const cells = Array.from({ length: 9 }, (_, i) => i);
const ends = cells.filter(i => i % 2 === 0);
export const boards = ends.flatMap(start => ends.filter(end => end !== start).map(end => ({ start, end })));

export function neighbours(a: number, b: number) {
  return Math.abs(a % 3 - b % 3) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) === 1;
}

export function link(path: readonly number[], next: number, end: number) {
  if (!cells.includes(next) || path.includes(next) || !neighbours(path[path.length - 1], next)) return 'invalid';
  if (next === end) return path.length === cells.length - 1 ? 'complete' : 'early';
  return 'advance';
}
