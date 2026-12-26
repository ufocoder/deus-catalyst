import { hash } from './noise.ts';
import { pixelBrush } from './specimen.ts';

function glow(c: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  const halo = c.createRadialGradient(x, y, 0, x, y, radius);
  halo.addColorStop(0, color);
  halo.addColorStop(1, color + '00');
  c.fillStyle = halo;
  c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

// Aim the bright part of each expanding front at the moving home world.
export function drawFlare(c: CanvasRenderingContext2D, cx: number, cy: number, radius: number, home: number[], time: number) {
  const { atan2, cos, sin, hypot } = Math;
  const angle = atan2(home[1] - cy, home[0] - cx);
  const distance = hypot(home[0] - cx, home[1] - cy);
  const phase = time / 3.8 % 1;
  const { box } = pixelBrush(c);
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = .4 + .45 * (1 - phase) ** 4;
  glow(c, cx + cos(angle) * radius, cy + sin(angle) * radius, radius * 1.45, '#ff944a');
  for (let i = 0; i < 2; i++) {
    const progress = (phase + i * .5) % 1;
    const r = radius + (distance + 19 - radius) * progress;
    const fade = Math.min(1, (1 - progress) * 5);
    for (let j = -80; j <= 80; j++) {
      const a = angle + j * .008;
      const intensity = fade * (1 - (j / 80) ** 2) ** 2;
      const front = r + sin(j * .17 + time * 3) * 1.2 + hash(j, i) * 2;
      for (let k = 0; k < 4; k++) {
        const d = front - k * (2 + 5 * hash(j, 2));
        if (d < radius) continue;
        c.globalAlpha = intensity * (k ? .14 : .65);
        box(cx + d * cos(a), cy + d * sin(a), 2, 2, k ? '#ff6339' : '#ffc476');
      }
    }
    c.globalAlpha = fade * Math.max(0, 1 - Math.abs(r - distance) / 22);
    glow(c, home[0], home[1], 29, '#ffb452');
  }
  c.restore();
}

// Hot debris falls back to the vent while fine ash spreads downwind.
export function drawPlume(c: CanvasRenderingContext2D, radius: number, time: number, icy: boolean) {
  const scale = radius / 50 * .55;
  const { box, oval } = pixelBrush(c, scale);
  const { round, sin, cos } = Math;
  c.save();
  c.translate(round(c.canvas.width / 2 - 15 * radius / 50), round(c.canvas.height / 2 - 29 * radius / 50));
  for (let i = 0; i < 58; i++) {
    const age = (time * .17 + hash(i, 1)) % 1;
    const spread = age ** 2;
    const x = 38 * spread + (hash(i, 3) - .5) * 34 * age + 2 * sin(age * 11);
    const y = -29 * Math.sin(age * 2) + (hash(i, 4) - .5) * 15 * age;
    const r = 2 + age * (5 + hash(i, 5) * 8);
    c.globalAlpha = .83 * (1 - spread);
    oval(x, y, r, r * .74, icy ? '#315170' : '#33293d');
    oval(x - 1, y - r * .3, r * .88, r * .48, icy ? '#87badd' : '#826978');
    oval(x - 2, y - r * .55, r * .59, r * .21, icy ? '#afe6ef' : '#ad8990');
  }
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = .58 + .12 * cos(time * 5);
  glow(c, 0, -2 * scale, 15 * scale, '#ff5021');
  for (let i = 0; i < 25; i++) {
    const t = (time * .68 + hash(i, 2)) % 1;
    const x = (hash(i, 4) - .5) * 25 * t;
    const y = -4 * t * (1 - t) * (4 + 10 * hash(i, 7));
    box(x, y, 1, 2, t < .45 ? '#ffe678' : '#ff7134');
  }
  oval(0, 0, 5, 1, '#ffc35d');
  c.restore();
}
