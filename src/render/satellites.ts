import type { System } from '../world';
import { hash } from './noise.ts';

// Orthographic projection of a circular ring. Positive depth faces the viewer.
export const ringRadius = (radius: number) => radius * 1.68;
export const ringLight = [-.65, -.27, .70] as const;
const tilt = Math.atan(.34);
const cosTilt = Math.cos(tilt), sinTilt = Math.sin(tilt);
const aspect = .25, depthScale = Math.sqrt(1 - aspect ** 2);
const bands = ['#71556a', '#b48a7d', '#dbb38e', '#f4dbae', '#d2a080', '#987070', '', '#bb8d7b', '#efc99c', '#906876'];
const shadow = ['#302740', '#544156', '#72596a', '#907283', '#665064', '#46364a', '', '#584459', '#836578', '#40324d'];

export function drawRings(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number,
  front: boolean, light: readonly [number, number, number] = ringLight) {
  const outer = ringRadius(radius), inner = radius * 1.19;
  const halfHeight = Math.ceil(outer * Math.hypot(sinTilt, aspect * cosTilt));
  const length = Math.hypot(...light);
  for (let y = -halfHeight; y <= halfHeight; y++) {
    for (let x = -Math.floor(outer); x <= outer; x++) {
      const along = x * cosTilt - y * sinTilt;
      const across = (x * sinTilt + y * cosTilt) / aspect;
      if ((across >= 0) !== front) continue;
      const r2 = along * along + across * across;
      if (r2 < inner * inner || r2 >= outer * outer) continue;
      const band = Math.floor(bands.length * (Math.sqrt(r2) - inner) / (outer - inner));
      if (!bands[band]) continue;
      // The ray towards the star must pass through the globe to be in shadow.
      const z = across * depthScale;
      const dot = (x * light[0] + y * light[1] + z * light[2]) / length;
      const shaded = dot < 0 && r2 - dot * dot < radius * radius;
      ctx.fillStyle = (shaded ? shadow : bands)[band];
      ctx.fillRect(cx + x, cy + y, 1, 1);
    }
  }
}

const stone = ['#fff0c9', '#dcb49a', '#998090', '#594c69', '#28243e'];
const frost = ['#e1ffff', '#9fd8ee', '#6398bc', '#30527a', '#18213e'];

export function drawMoons(ctx: CanvasRenderingContext2D, world: System, radius: number, seconds: number, tides = false) {
  const { width, height } = ctx.canvas;
  const scale = Math.min(width, height) / 160;
  const cx = Math.floor(width / 2), cy = Math.floor(height / 2);
  // Compress orbital distances into the available frame, preserving their order.
  const outer = 72 * scale;
  const inner = radius + 10 * scale;
  const gap = world.moons.length > 1 ? (outer - inner) / (world.moons.length - 1) : 0;
  const pull = (moon: System['moons'][number]) => moon.mass / moon.distance ** 3;
  const dominant = tides && world.moons.reduce<typeof world.moons[number] | undefined>(
    (best, moon) => !best || pull(moon) > pull(best) ? moon : best, undefined);
  for (const [index, moon] of world.moons.entries()) {
    const a = moon.phase + seconds * 0.065 / moon.distance ** 1.5;
    if (moon === dominant) {
      // Paired tidal bulges follow the moon on the near and far sides.
      for (const side of [a, a + Math.PI]) {
        for (let wave = 0; wave < 3; wave++) {
          const cycle = seconds * .55 + wave / 3;
          const phase = cycle - Math.floor(cycle);
          ctx.fillStyle = `rgba(133,239,255,${.85 * Math.sin(phase * Math.PI)})`;
          for (let i = -32; i <= 32; i++) {
            const angle = side + i / 80;
            const distance = radius + (1 + phase * 7) * scale * Math.cos(i * Math.PI / 64);
            ctx.fillRect(cx + Math.round(distance * Math.cos(angle)), cy + Math.round(distance * Math.sin(angle)), 2, 2);
          }
        }
      }
    }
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

// Polar orbit outside the atmosphere. Draw the solar wings at native pixel size.
export function drawStation(ctx: CanvasRenderingContext2D, radius: number, time: number) {
  const { width, height } = ctx.canvas;
  const orbit = Math.min(radius + 12, Math.min(width, height) / 2 - 7);
  const a = time * .24 - .8;
  const x = Math.round(width / 2 + Math.cos(a) * orbit);
  const y = Math.round(height / 2 + Math.sin(a) * orbit);
  ctx.fillStyle = '#0b152d';
  ctx.fillRect(x - 7, y - 2, 15, 5);
  ctx.fillStyle = '#97b2d8';
  ctx.fillRect(x - 6, y, 13, 1);
  for (const side of [-6, -4, 3, 5]) {
    ctx.fillStyle = '#4082df';
    ctx.fillRect(x + side, y - 1, 2, 3);
    ctx.fillStyle = '#80e9ff';
    ctx.fillRect(x + side, y - 1, 2, 1);
  }
  ctx.fillStyle = '#fff7ce';
  ctx.fillRect(x - 1, y - 3, 3, 6);
  ctx.fillStyle = Math.sin(time * 4) > .3 ? '#ff614d' : '#ffad67';
  ctx.fillRect(x, y - 4, 1, 1);
}
