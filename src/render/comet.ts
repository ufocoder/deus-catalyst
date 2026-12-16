import type { Impact } from '../game/observation';
import { hash } from './noise.ts';

type Encounter = Impact | 'approach';

// Positions are in a 160-pixel square centred on the planet. Stop each
// fragment at its own contact point before expanding the shock front.
export function trajectory(radius: number, progress: number, kind: Encounter, i: number) {
  const offset = [0, -0.39, 0.63, -0.72, 0.32][i];
  const angle = 3.93 + offset;
  const distance = radius * (kind === 'approach' ? 1.17 : 0.76 - 0.07 * (i % 3));
  const contact = 0.39 + i * 0.065;
  const elapsed = progress - contact;
  const travel = kind === 'approach'
    ? 56 * (1 - progress) ** 3
    : 68 * (1 - Math.min(1, Math.max(0, 1 + elapsed / 0.39)) ** 1.45);
  return {
    x: Math.cos(angle) * distance - travel,
    y: Math.sin(angle) * distance - travel * (0.78 + offset * 0.16),
    angle, elapsed,
  };
}

export function drawComet(ctx: CanvasRenderingContext2D, radius: number, progress: number, kind: Encounter) {
  const scale = Math.min(ctx.canvas.width, ctx.canvas.height) / 160;
  const r = radius / scale;
  const ice = kind === 'approach' || kind === 'comet';
  const shower = kind === 'fragments';
  ctx.save();
  ctx.translate(Math.floor(ctx.canvas.width / 2), Math.floor(ctx.canvas.height / 2));
  ctx.scale(scale, scale);

  function dot(x: number, y: number, color: string, alpha: number, size = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), size, size);
  }
  function glow(x: number, y: number, size: number, alpha: number, cold = false) {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, size);
    halo.addColorStop(0, '#fffddd');
    halo.addColorStop(.24, cold ? '#81eaffaa' : '#ffb452ed');
    halo.addColorStop(1, cold ? '#437aff00' : '#ff510000');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = halo;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }

  for (let i = 0; i < (shower ? 5 : 1); i++) {
    const { x, y, angle, elapsed } = trajectory(r, progress, kind, i);
    const k = shower ? 0.42 + hash(3, i) * 0.2 : 1;
    if (elapsed < 0 || kind === 'approach') {
      const fade = kind === 'approach' ? Math.min(1, (1 - progress) * 5) : 1;
      glow(x, y, 16 * k, fade, ice);
      for (let j = 0; j < 46; j++) {
        const strength = (1 - j / 46) * fade;
        const tx = x - j * k, ty = y - j * k * (0.78 + (angle - 3.93) * 0.16);
        const drift = (hash(j, i) - .5) * (4 + j * .35) * k;
        dot(tx + drift, ty - drift, ice ? '#85ddff' : '#ff6a30', strength);
        dot(tx, ty, ice ? '#76caff' : '#ff9236', strength * .7, Math.ceil(4 * k * strength));
        dot(tx, ty, '#fffbe6', strength);
      }
      const size = Math.round(4 * k);
      for (let j = -size; j <= size; j++)
        for (let l = -size; l <= size; l++) {
          const d = Math.hypot(j, l) / size;
          if (d <= 1) dot(x + j, y + l, d < .66 ? '#ffffed' : ice ? '#a9efff' : '#ffc456', fade);
        }
      continue;
    }

    const u = Math.min(1, elapsed / (shower ? .35 : .61));
    if (u === 1) continue;
    const fade = 1 - u;
    // Hot core and a shock wave foreshortened towards the planet's limb.
    glow(x, y, k * (11 + 42 * Math.exp(-u * 7)), fade);
    const wave = k * r * 0.84 * Math.sqrt(u);
    for (let j = 0; j < 144; j++) {
      const a = j * Math.PI / 72;
      const along = Math.cos(a) * wave, across = Math.sin(a) * wave * .6;
      const px = x + along + across, py = y - along + across;
      if (px * px + py * py < r * r) {
        dot(px, py, j % 3 ? '#ffb352' : '#fffad4', fade ** 2, u < .16 ? 2 : 1);
      }
    }
    // Ballistic ejecta fan out from the impact normal and fall back under gravity.
    for (let j = 0; j < (shower ? 31 : 94); j++) {
      const a = angle + (hash(j, i + 23) - .5) * 3.35;
      const speed = k * (35 + hash(j, i + 12) * 130);
      const age = u / (.55 + .45 * hash(j, 17));
      if (age >= 1) continue;
      const fall = k * 72 * age * age;
      const px = x + Math.cos(a) * speed * age - Math.cos(angle) * fall;
      const py = y + Math.sin(a) * speed * age - Math.sin(angle) * fall;
      dot(px, py, age < .14 ? '#fffade' : j % 4 ? '#ff963e' : '#ff5037', 1 - age, j % 6 ? 1 : 2);
    }
    for (let j = 0; j < 24; j++) {
      const a = angle + (hash(j, 91) - .5) * 1.9;
      const distance = k * (5 + hash(j, 18) * 28) * Math.sqrt(u);
      const px = x + Math.cos(a) * distance, py = y + Math.sin(a) * distance;
      const size = Math.ceil(k * (2 + 6 * u));
      dot(px - size / 2, py - size / 2, u < .24 ? '#fff1aa' : '#934641', fade * .42, size);
    }
    glow(x, y, 13 * k, fade);
  }
  ctx.restore();
}
