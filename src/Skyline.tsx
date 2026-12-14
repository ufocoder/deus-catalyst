import type { Incident } from './render/incident';
import { cityscape } from './render/city';
import { createEffect, onCleanup } from 'solid-js';
import type { System } from './world';

export default function Skyline(props: {
  levels: readonly number[];
  biology: number[];
  incident?: Incident;
  final?: boolean;
  world: System;
  path: number[];
  rocket?: boolean;
  launch?: () => void;
}) {
  let canvas!: HTMLCanvasElement;
  createEffect(() => {
    const w = props.world,
      path = props.path,
      levels = props.levels,
      launch = props.launch;
    const c = canvas.getContext('2d')!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const paint = cityscape(c, w, path, levels, props.biology, props.incident, props.final);
    const { floor, sin } = Math;
    const warm = '#ff985d',
      pale = '#a5eaff';
    const rand = (n: number) => {
      const a = sin(n * 173.7 + w.terrainSeed) * 6237;
      return a - floor(a);
    };
    function rect(x: number, y: number, width: number, height: number, color: string) {
      c.fillStyle = color;
      c.fillRect(floor(x), floor(y), width, height);
    }
    function disk(x: number, y: number, r: number, color: string) {
      for (let j = -r; j <= r; j++) {
        const span = floor(Math.sqrt(r * r - j * j));
        rect(x - span, y + j, 2 * span + 1, 1, color);
      }
    }
    function draw(t: number) {
      const ascent = launch ? Math.min(1, Math.max(0, (t - 0.45) / 2.9)) : 0;
      const offset = floor(270 * ascent ** 2);
      c.fillStyle = '#030609';
      c.fillRect(0, 0, 320, 260);
      c.save();
      c.translate(0, offset);
      paint(t);
      if (props.rocket !== false && path.length >= 11) {
        rect(125, 194, 70, 14, '#09162d');
        rect(125, 193, 70, 2, pale);
        for (const x of [133, 184]) {
          rect(x, 139, 4, 54, '#243759');
          for (let j = 0; j < 7; j++) rect(x, 143 + j * 7, 4, 2, warm);
        }
      }
      c.restore();
      if (offset > 0)
        for (let i = 0; i < 200; i++) {
          const y = (rand(i + 168) * 260 + offset * 0.12) % 260;
          if (y < offset) rect(rand(i) * 320, y, 1, 1, i % 4 ? '#677994' : pale);
        }
      c.save();
      c.translate(40, 50);
      if (props.rocket !== false && path.length >= 12 && props.incident !== 'grounded') {
        const y = 121 - floor(65 * ascent + 145 * ascent ** 5);
        if (launch)
          for (let i = 0; i < 30; i++) {
            const length = 8 + floor(rand(i + floor(t * 15)) * 28);
            rect(115 + (i % 11), y + 20, 1, length, i % 3 ? warm : '#ffdd90');
          }
        for (let j = 0; j < 43; j++) {
          const r = Math.min(7, 1 + floor(j * 0.45)) + (j > 26 ? floor((j - 26) * 0.55) : 0);
          rect(120 - r, y - 21 + j, 2 * r + 1, 1, j > 37 ? warm : '#abcad5');
          rect(120, y - 21 + j, r, 1, '#42668d');
        }
        disk(120, y - 4, 5, '#13253c');
        disk(120, y - 4, 3, pale);
      }
      c.restore();
    }
    const start = performance.now();
    draw(0);
    if (reduced) {
      launch?.();
      return;
    }
    const timer = window.setInterval(() => {
      const t = (performance.now() - start) / 1000;
      draw(t);
      if (launch && t >= 3.55) {
        clearInterval(timer);
        launch();
      }
    }, 65);
    onCleanup(() => clearInterval(timer));
  });
  return (
    <canvas
      class="skyline"
      ref={canvas}
      width="320"
      height="260"
      role="img"
      aria-label={props.launch ? 'Отлёт экспедиции' : 'Панорама поселений'}
    />
  );
}
