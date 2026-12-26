import { drawCreature } from '../creature';
import { silhouette } from '../habitat';
import type { SpecimenState } from '../specimen';
import { layer } from './landscape';

// Keep the player's anatomy and markings when the scene has no dedicated movement for that species.
export function filmCreature(ctx: CanvasRenderingContext2D, specimen: SpecimenState) {
  const sprite = layer(180, 180);
  const actor = { ...specimen, solitary: true };
  let lastTime = -1;
  let bottom = 0;
  return (t: number, x: number, y: number, scale: number, angle: number, grounded: boolean, mirror = false) => {
    if (t !== lastTime) {
      sprite.clearRect(0, 0, 180, 180);
      drawCreature(sprite, actor, t);
      if (grounded) bottom = silhouette(sprite).bottom;
      lastTime = t;
    }
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.scale(mirror ? -scale : scale, scale);
    ctx.drawImage(sprite.canvas, -90, grounded ? -bottom : -90);
    ctx.restore();
  };
}
