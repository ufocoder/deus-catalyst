import type { OriginFilm } from '../game/originFilms';
import type { AppearanceFrame } from './visualChange';
import { draw } from './planet';
import { paintMotion } from './colonyMotion';
import { drawCell } from './cell';
import { ease, light } from './hazardLight';
import { hash } from './noise';
import { pixelBrush, tau } from './specimen';

export function originPainter(ctx: CanvasRenderingContext2D, scene: OriginFilm | 'colony-motion', frame: AppearanceFrame, motion?: number) {
  const { world, stats, specimen } = frame;
  const choices = specimen.chemistry;
  const basins = choices.slice(0, 2);
  const cell = { ...specimen, moment: scene };
  const { dot, box } = pixelBrush(ctx);
  const side = scene === 'ocean' ? 200 : 180;
  ctx.canvas.width = ctx.canvas.height = side;
  return (t: number) => {
    ctx.clearRect(0, 0, side, side);
    if (scene === 'ocean') {
      // Continue the last rainfall, then interpolate from pools to the chosen sea level.
      const raining = t < 1.6;
      const progress = raining ? .66 + .34 * ease(t / 1.6) : ease((t - 1.6) / 1.65);
      draw(ctx, side, side, raining ? basins : choices, stats, 'origins', world, false, [],
        t * .065, progress, true, true, undefined, undefined, undefined, undefined, undefined, undefined, 0,
        world.rings ? 55 : 68);
      return;
    }
    const glow = world.kind === 'icy' ? '#85e9ff' : world.kind === 'giant' ? '#c298ff' : '#53dfc7';
    light(ctx, 90, 90, 86, glow, .13);
    for (let i = 0; i < 68; i++) {
      const r = 78 * Math.sqrt(hash(i, 11)), angle = i * 2.4 + t * .04;
      box(90 + Math.sin(angle) * r, 90 + Math.cos(angle) * r, 1, 1, i % 4 ? '#265479' : '#569cb6');
    }
    if (scene === 'colony-motion' && motion !== undefined) return paintMotion(ctx, choices, motion, t);
    if (scene === 'shell' || scene === 'division' || scene === 'birth') {
      if (scene === 'birth') {
        const pulse = (t / 2) % 1;
        light(ctx, 90, 90, 35 + pulse * 55, '#7bffdb', .42 * (1 - pulse));
      }
      drawCell(ctx, cell, scene === 'division' ? t : t * .72, 'normal');
      return;
    }
    // Fragments drift in from different directions. Bonds appear as neighbours meet.
    const chain = scene === 'chains';
    const count = chain ? 11 : 9;
    const spread = choices[5] === 1 ? 1.25 : 1;
    const atoms = Array.from({ length: count }, (_, i) => {
      const a = i * tau / count + t * .16;
      const radius = 62 + 7 * Math.sin(i + t);
      const f = ease((t - i * .12) / 1.15);
      const x = chain ? 12 * (i - 5) : (i % 3 - 1) * 31 * spread;
      const y = chain ? 20 * Math.sin(i * .84 + t * .7) : (Math.floor(i / 3) - 1) * 30;
      return { x: 90 + x * f + radius * Math.cos(a) * (1 - f),
        y: 90 + y * f + radius * Math.sin(a) * (1 - f) + 2 * Math.sin(a * 3), f };
    });
    if (chain) atoms.forEach(({ x, y, f }, i) => {
      if (!i || f < .8) return;
      const prev = atoms[i - 1];
      for (let n = 0; n <= 24; n++) box(x + (prev.x - x) * n / 24, y + (prev.y - y) * n / 24, 2, 2, '#91eafa');
    });
    atoms.forEach(({ x, y, f }, i) => {
      const color = i % 3 ? glow : '#ffba6b';
      light(ctx, x, y, 15, color, .3 + .55 * Math.sin(f * Math.PI));
      dot(x, y, 5, '#0c2848');
      dot(x, y - 1, 4, color);
      dot(x - 1, y - 3, 1, '#eaffff');
      if (!chain) {
        const angle = i + t * 1.8;
        const distance = 10 + 5 * Math.sin(angle);
        dot(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, 2, '#ffde9a');
      }
    });
  };
}
