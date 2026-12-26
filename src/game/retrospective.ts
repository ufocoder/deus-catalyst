import type { Portrait } from './evolutionHistory.ts';
import type { Way } from './civilizations.ts';

// Only use witnessed milestones. Inherited biospheres can skip the cell chapter.
export function rememberedTurns(frames: Portrait[]) {
  const first = frames.findIndex(f => f.cell);
  const heir = frames.findIndex(f => f.heir);
  const ancestor = heir >= 0 ? heir : frames.findIndex(f => !f.cell);
  return [...new Set([first, ancestor, frames.length - 1])].filter(i => i >= 0);
}

const intervals: Record<Way, number[]> = {
  engineer: [0, 7, 12], eco: [0, 5, 9], bio: [0, 4, 9],
  sym: [0, 7, 9], info: [0, 2, 7], nomad: [0, 5, 12],
};

// The same family of intervals returns throughout the reel in different registers.
export function memoryNotes(way: Way, body: readonly number[], choices: readonly number[], shot: number) {
  const roots = [147, 165, 196, 220, 247];
  const root = roots[((body[0] ?? 0) + (body[28] ?? 0) + shot) % roots.length] ?? roots[0];
  const shift = choices.length ? Math.abs(choices[shot % choices.length]) % 3 : 0;
  return intervals[way].map((_, i, chord) => root * 2 ** (chord[(i+shift)%3] / 12));
}
