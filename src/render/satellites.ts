import type { System } from '../world';
import { hash } from './noise';

// Draw the same inclined annulus at both map and surface scales.
export function drawRings(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, front: boolean) {
  const bands = ['#71556a', '#b48a7d', '#dbb38e', '#f4dbae', '#d2a080', '#987070', '', '#bb8d7b', '#efc99c', '#906876'];
  const outer = radius * 1.68;
  const inner = radius * 1.19;
  const limit = Math.ceil(outer);
  for (let x = -limit; x <= limit; x++) {
    const tilt = -0.34 * x;
    const maxY = Math.sqrt(Math.max(0, outer * outer - x * x)) * 0.26;
    const minY = Math.sqrt(Math.max(0, inner * inner - x * x)) * 0.26;
    const start = Math.ceil(tilt + (front ? minY : -maxY));
    const end = Math.floor(tilt + (front ? maxY : -minY));
    for (let y = start; y <= end; y++) {
      const distance = Math.hypot(x, (y - tilt) / 0.26);
      const band = Math.floor(bands.length * (distance - inner) / (outer - inner));
      if (!bands[band]) continue;
      ctx.fillStyle = !front && x > 0 && x < radius * 1.12 ? '#564057' : bands[band];
      ctx.fillRect(cx + x, cy + y, 1, 1);
    }
  }
}

const stone = ['#fff0c9', '#dcb49a', '#998090', '#594c69', '#28243e'];
const frost = ['#e1ffff', '#9fd8ee', '#6398bc', '#30527a', '#18213e'];

export function drawMoons(ctx: CanvasRenderingContext2D, world: System, radius: number, seconds: number) {
  const { width, height } = ctx.canvas;
  const scale = Math.min(width, height) / 160;
  const cx = Math.floor(width / 2), cy = Math.floor(height / 2);
  // Compress orbital distances into the available frame, preserving their order.
  const outer = 72 * scale;
  const inner = radius + 10 * scale;
  const gap = world.moons.length > 1 ? (outer - inner) / (world.moons.length - 1) : 0;
  for (const [index, moon] of world.moons.entries()) {
    const a = moon.phase + seconds * 0.065 / moon.distance ** 1.5;
    const orbit = world.moons.length === 1 ? (inner + outer) / 2 : inner + gap * index;
    const x = Math.round(orbit * Math.cos(a));
    const y = Math.round(orbit * Math.sin(a));
    const size = 3.5 * Math.cbrt(moon.mass);
    const r = Math.max(2, Math.floor(Math.min(size * scale, gap ? gap / 2 - scale : 4 * scale)));
    const palette = moon.ice && world.sunlight === 0 ? frost : stone;
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        const d = (i * i + j * j) / (r * r);
        if (d > 1) continue;
        const light = (i + j) / r - Math.sqrt(1 - d);
        const rock = hash(Math.floor(i / 2) + moon.phase, Math.floor(j / 2));
        const tone = Math.floor(2.6 + light * 1.5 + rock * 1.3);
        ctx.fillStyle = palette[Math.max(0, Math.min(4, tone))];
        ctx.fillRect(cx + x + i, cy + y + j, 1, 1);
      }
    }
  }
}
