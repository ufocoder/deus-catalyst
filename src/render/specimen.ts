import type { FormId } from '../game/formTraits.ts';
import type { World } from '../world';
export type SpecimenState = {
  home: World;
  kind: 'cell' | 'creature';
  title: string;
  chemistry: readonly number[];
  biology: readonly number[];
  stage: number;
  cellTurn?: number;
  reinforced?: boolean;
  hazard?: 'impurities' | 'tear' | 'epidemic' | 'split';
  phase: number;
  intellect: number;
  solitary?: boolean;
  victory?: boolean;
  portrait?: boolean;
  stellar?: boolean;
  smallPortrait?: boolean; // Keep features legible when epilogues sample a small sprite.
  historyBranch?: FormId;
  wind?: number;
  walking?: boolean;
  stepPhase?: number;
  grip?: number; // Closing or dipping motion during the feeding demonstration.
  backView?: boolean;
  reach?: { x: number; y: number }; // Target in canvas coordinates.
  growth?: number;
  adaptation?: number;
  maturity?: number; // Fractional age between two recorded portraits.
  moment?: string;
  onRuptureEnd?: () => void;
};

export const ice = '#99efff',
  fire = '#ff814b',
  deep = '#041329';
// Small group members otherwise lose their eyes and limbs when composited.
export const groupScale = 3;
export const tau = 2 * Math.PI;

export function pixelBrush(c: CanvasRenderingContext2D, scale = 1) {
  const { round } = Math;
  function box(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    const left = round(x), top = round(y);
    if (scale === 1) return c.fillRect(left, top, round(w), round(h));
    // Adjacent scanlines must share the same rounded boundary.
    const u = round(left * scale), v = round(top * scale);
    c.fillRect(u, v, round((left + round(w)) * scale) - u, round((top + round(h)) * scale) - v);
  }
  function oval(x: number, y: number, r: number, h: number, color: string) {
    if (h === 0) return box(x - r, y, 2 * r + 1, 1, color);
    for (let i = -Math.floor(h); i <= h; i++) {
      const span = round(r * Math.sqrt(1 - (i * i) / (h * h)));
      box(x - span, y + i, 2 * span + 1, 1, color);
    }
  }
  function dot(x: number, y: number, r: number, color: string) {
    oval(x, y, r, r, color);
  }

  return { box, dot, oval };
}
