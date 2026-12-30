import { drawCreature } from '../creature';
import { silhouette } from '../habitat';
import { trackSteps } from '../steps';
import type { SpecimenState } from '../specimen';
import { layer } from './landscape';

export function filmCreature(ctx: CanvasRenderingContext2D, specimen: SpecimenState) {
  const sprite = layer(180, 180);
  const actor = { ...specimen, solitary: true };
  const steps = trackSteps();
  let lastTime = -1, index = 0;
  let edge: ReturnType<typeof silhouette>;
  let cached = false;
  return (t: number, x: number, y: number, scale: number, angle: number, grounded: boolean, mirror = false) => {
    if (t !== lastTime) {
      index = 0;
      cached = false;
      lastTime = t;
    }
    const phase = grounded ? steps(index++, x, scale, mirror ? -1 : 1) : undefined;
    const walking = phase !== undefined;
    if (!cached || walking) {
      sprite.clearRect(0, 0, 180, 180);
      drawCreature(sprite, { ...actor, walking, stepPhase: phase }, t);
      edge = silhouette(sprite);
      cached = !walking;
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    ctx.translate(x, grounded ? Math.round(y) : y);
    ctx.rotate(angle);
    ctx.scale(mirror ? -scale : scale, scale);
    const anchor = grounded ? edge.bottom : 90;
    ctx.drawImage(sprite.canvas, -90, -anchor);
    ctx.restore();
    const dy = (edge.headY - anchor) * scale;
    return { x: x - Math.sin(angle) * dy, y: y + Math.cos(angle) * dy };
  };
}
