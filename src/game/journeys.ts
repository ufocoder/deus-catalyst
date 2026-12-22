// The young follow five landmarks, always from the left edge to the right.
const paths = [
  [3, 0, 1, 4, 5], [3, 6, 7, 8, 5], [3, 4, 1, 2, 5],
  [3, 4, 7, 8, 5], [3, 0, 1, 2, 5], [3, 6, 7, 4, 5],
];
export function lessonPath(random = Math.random): readonly number[] {
  return paths[Math.floor(random() * paths.length)];
}

// Open lanes at the instant the group reaches each column. Distant
// hazards drift one lane per move. The player can undo a blocked route.
const openings = [[0, 2], [0], [1], [2], [1, 2]];
export const crossingLength = openings.length;
export function isPassage(column: number, lane: number, turn: number, mirror: boolean) {
  const row = mirror ? 2 - lane : lane;
  return openings[column]?.includes((row + turn - column + 6) % 3) ?? false;
}

export function crossingMove(route: readonly number[], lane: number, mirror: boolean) {
  const turn = route.length - 1;
  if (lane < 0 || lane > 2 || Math.abs(lane - route[turn]) > 1 || !isPassage(turn, lane, turn, mirror))
    return 'danger';
  if (turn + 1 === crossingLength) return 'safe';
  return [lane - 1, lane, lane + 1].some(row =>
    row >= 0 && row <= 2 && isPassage(turn + 1, row, turn + 1, mirror)) ? 'advance' : 'blocked';
}
