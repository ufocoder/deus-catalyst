import { msg } from '../locales/index.ts';

// Full decision indices. Preserve the sensory choice in the journal even when
// the later phenotype changes. A temporary retreat alone never removes an organ.
export function losesEyespots(path: readonly number[]) {
  return path[32] === 0 && path[35] === 2 && path[36] === 1;
}

export function escapeCaption(body: readonly number[]) {
  const c = msg.creatureLife;
  return [[c.lightCue, c.chemicalCue, c.waveCue][body[12]], [c.turn, c.memory, c.reflex][body[15]]];
}

// World coordinates for the 400 × 240 film. The hunter commits to the old
// position before the prey turns. Recognition buys time, a reflex buys speed.
export function escapeFrame(t: number, sense: number, defence: number) {
  function ease(start: number, end: number) {
    const f = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return f * f * (3 - 2 * f);
  }
  const cue = [1.32, 1.58, 1.88][sense];
  const response = cue + [.52, .16, .86][defence];
  const dodge = ease(response, response + [1.35, 1.6, .68][defence]);
  const settle = ease(4.5, 6.5);
  return {
    cue, response, dodge,
    x: 189 + 23 * ease(0, 2) + (defence === 0 ? 50 : 22) * dodge - 21 * settle,
    y: 145 - 91 * dodge + 23 * settle + 3 * Math.sin(t * 3),
    angle: -1.12 * Math.sin(Math.PI * dodge),
    hunter: -95 + 159 * ease(0, 2.45) + 477 * ease(2.6, 5.2),
  };
}
