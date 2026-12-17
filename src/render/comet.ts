import type { Impact } from '../game/observation';
import { hash } from './noise.ts';

// The preview has no fixed end time. Slow the head near the limb while the
// tail keeps streaming, so only the player's choice can trigger an impact.
export function approachPath(width: number, height: number, radius: number, seconds: number) {
  const cx = Math.floor(width / 2), cy = Math.floor(height / 2);
  const scale = Math.min(width, height) / 160;
  const dx = -.92, dy = -.392;
  const gap = radius + 6 * scale;
  const x = cx - gap * .66, y = cy - gap * .752;
  // Intersect the incoming ray with the soft elliptical edge of the viewport.
  const a = (dx / cx) ** 2 + (dy / cy) ** 2;
  const b = (x - cx) * dx / (cx * cx) + (y - cy) * dy / (cy * cy);
  const c = ((x - cx) / cx) ** 2 + ((y - cy) / cy) ** 2 - .94 ** 2;
  const distance = Math.max(0, Math.sqrt(Math.max(0, b * b - a * c)) - b) / a;
  const remaining = distance * .84 / (1 + seconds * .22);
  return { x: x + dx * remaining, y: y + dy * remaining, dx, dy };
}

export function drawApproach(ctx: CanvasRenderingContext2D, radius: number, seconds: number) {
  const { width, height } = ctx.canvas;
  const { x, y, dx, dy } = approachPath(width, height, radius, seconds);
  const scale = Math.min(width, height) / 160;
  const pulse = Math.sin(seconds * 4);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  function halo(px: number, py: number, r: number, brightness: number) {
    const glow = ctx.createRadialGradient(px, py, 0, px, py, r);
    glow.addColorStop(0, '#9ffbff');
    glow.addColorStop(.28, '#35bfff99');
    glow.addColorStop(1, '#285bff00');
    ctx.globalAlpha = brightness;
    ctx.fillStyle = glow;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);
  }
  function pixel(along: number, across: number, size: number, color: string, alpha: number) {
    const px = x + (dx * along - dy * across) * scale;
    const py = y + (dy * along + dx * across) * scale;
    const side = Math.max(1, Math.round(size * scale));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(px - side / 2), Math.round(py - side / 2), side, side);
  }
  // A narrow ion tail and a broader curved fan of ice dust.
  for (let i = 0; i < 10; i++) {
    const d = i * 4 * scale;
    halo(x + dx * d, y + dy * d, (10 + i * .6) * scale, .24 * (1 - i / 10));
  }
  for (let j = 0; j < 56; j++) {
    const t = j / 56, strength = (1 - t) ** 2;
    pixel(j, 0, 2, '#56cfff', strength * .64);
    pixel(j, 2 + t * t * 11, 3, '#517cff', strength * .30);
    pixel(j, -2 - t * 3, 1, '#94dcff', strength * .42);
  }
  for (let j = 0; j < 96; j++) {
    const t = (hash(j, 4) + seconds * (.38 + .29 * hash(j, 8))) % 1;
    const spread = (hash(j, 2) - .5) * (4 + 16 * t) + 6 * t * t;
    pixel(t * 48, spread, 1, j % 3 ? '#67ceff' : '#fef1d4', .70 * (1 - t));
  }
  halo(x, y, (13 + pulse) * scale, .78);
  pixel(0, 0, 5, '#78dbff', .54);
  pixel(-1, 0, 4, '#fffddc', 1);
  pixel(1, 1, 3, '#efffff', .92);
  ctx.restore();
}

// Positions are in a 160-pixel square centred on the planet. Stop each
// fragment at its own contact point before expanding the shock front.
export function trajectory(radius: number, progress: number, i: number) {
  const offset = [0, -0.39, 0.63, -0.72, 0.32][i];
  const angle = 3.93 + offset;
  const distance = radius * (0.76 - 0.07 * (i % 3));
  const contact = 0.39 + i * 0.065;
  const elapsed = progress - contact;
  const travel = 68 * (1 - Math.min(1, Math.max(0, 1 + elapsed / 0.39)) ** 1.45);
  return {
    x: Math.cos(angle) * distance - travel,
    y: Math.sin(angle) * distance - travel * (0.78 + offset * 0.16),
    angle, elapsed,
  };
}

export function drawComet(ctx: CanvasRenderingContext2D, radius: number, progress: number, kind: Impact) {
  const scale = Math.min(ctx.canvas.width, ctx.canvas.height) / 160;
  const r = radius / scale;
  const ice = kind === 'comet';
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
    const { x, y, angle, elapsed } = trajectory(r, progress, i);
    const k = shower ? 0.42 + hash(3, i) * 0.2 : 1;
    if (elapsed < 0) {
      glow(x, y, 16 * k, 1, ice);
      for (let j = 0; j < 46; j++) {
        const strength = 1 - j / 46;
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
          if (d <= 1) dot(x + j, y + l, d < .66 ? '#ffffed' : ice ? '#a9efff' : '#ffc456', 1);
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
