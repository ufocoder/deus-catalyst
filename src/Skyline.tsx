import { createEffect, onCleanup } from 'solid-js';
import type { System } from './world';

export default function Skyline(props: { world: System; path: number[]; city: number; launch?: () => void }) {
  let canvas!: HTMLCanvasElement;
  createEffect(() => {
    const w = props.world,
      path = props.path,
      city = props.city,
      launch = props.launch;
    const c = canvas.getContext('2d')!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gas = w.kind === 'giant',
      ice = w.kind === 'icy';
    const { sin, cos, floor } = Math;
    const seed = w.terrainSeed;
    const rand = (n: number) => {
      const a = sin(n * 173.7 + seed) * 6237;
      return a - floor(a);
    };
    const warm = '#ff985d',
      pale = '#a5eaff';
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
      const offset = floor(210 * ascent ** 2);
      c.fillStyle = '#030609';
      c.fillRect(0, 0, 240, 200);
      c.save();
      c.translate(0, offset);
      const sky = c.createLinearGradient(0, -25, 0, 150);
      sky.addColorStop(0, '#030609');
      sky.addColorStop(0.52, gas ? '#472242' : '#112d54');
      sky.addColorStop(1, ice ? '#70cce3' : gas ? '#f68d57' : '#b56661');
      c.fillStyle = sky;
      c.fillRect(0, -25, 240, 225);
      disk(167, 85, 23, ice ? '#c3fcff' : '#ff9956');
      for (let i = 0; i < 19; i++)
        rect(
          rand(i) * 220,
          60 + rand(i + 8) * 53,
          8 + floor(rand(i + 52) * 44),
          1 + (i % 3),
          gas ? '#9c4c57' : '#34547a',
        );
      for (let layer = 0; layer < 3; layer++)
        for (let x = 0; x < 240; x++) {
          const y =
            100 + layer * 20 + sin(x * 0.07 + seed + layer) * 10 + cos(x * 0.14 + layer) * 5 + rand(x) * 3;
          rect(x, y, 1, 100, ['#315488', '#193662', '#0c1c39'][layer]);
          if (ice) rect(x, y, 1, 4, layer === 0 ? '#99e0f6' : '#498dbc');
        }
      for (let layer = 0; layer < 2; layer++) {
        const n = Math.min(32, 3 + floor(city / 4));
        for (let i = 0; i < n; i++) {
          const x = 12 + floor(rand(i + layer * 43) * 206),
            base = 135 + layer * 20;
          const h = 7 + floor(rand(i + 117) * Math.min(71, city * 0.73));
          const width = 5 + (i % 8),
            y = base - h;
          const shade = layer ? '#08162e' : '#14294a';
          if (ice || path[3] === 2) disk(x + floor(width / 2), y, floor(width / 2), shade);
          rect(x, y, width, h, shade);
          rect(x, y, 1, h, '#42698c');
          if (i % 3 === 0) {
            rect(x + 2, y - 7, 1, 7, shade);
            rect(x + 2, y - 8, 1, 2, warm);
          }
          for (let j = 3; j < h - 2; j += 4)
            for (let k = 2; k < width - 1; k += 3)
              if (rand(i * 81 + j + k) > 0.38) rect(x + k, y + j, 1, 2, (i + j) % 3 ? warm : pale);
        }
      }
      if (gas) {
        for (let i = 0; i < 16; i++) rect(8 + 5 * i, 155 + i, 224 - i * 10, 1, '#111831');
        for (let i = 0; i < 14; i++) disk(i * 21, 193 + sin(i + t) * 4, 19, '#192441');
      } else {
        rect(0, 155, 240, 45, '#061024');
        for (let i = 0; i < 140; i++)
          rect(
            rand(i) * 240 + sin(t + i) * 2,
            156 + rand(i + 72) * 41,
            1 + (i % 6),
            1,
            i % 12 ? '#113255' : warm,
          );
      }
      if (path.length >= 6) {
        for (const x of [49, 189]) {
          rect(x, 69, 2, 86, '#09162d');
          for (let j = 0; j < 20; j++) rect(x - 5 + j * 0.25, 89 - j, 12 - floor(j / 2), 1, '#112346');
          disk(x + 1, 69, 2, pale);
          for (let i = 1; i < 138; i++) {
            const phase = (i - floor(t * 40) + 300) % 30;
            if (phase < 5)
              rect(50 + i, 69 - sin((i / 139) * Math.PI) * 29, 2, 1, path[5] === 1 ? warm : pale);
          }
        }
      }
      if (path.length >= 7)
        for (const x of [26, 76, 157]) {
          rect(x, 118, 2, 38, '#283955');
          if (path[6] === 0) {
            for (let b = 0; b < 3; b++)
              for (let j = 0; j < 16; j++) {
                const a = t + (b * 2 * Math.PI) / 3;
                rect(x + j * cos(a), 118 + j * sin(a), 2, 2, pale);
              }
          } else if (path[6] === 1) {
            for (let j = 0; j < 10; j++) rect(x - 9 + j * 0.45, 114 + j, 17, 1, j % 3 ? '#3a8bb5' : pale);
          } else for (let j = 0; j < 3; j++) rect(x - 6 + j * 5, 110, 3, 18, j === 1 ? warm : pale);
        }
      if (path.length >= 11) rect(92, 144, 56, 12, '#243759');
      c.restore();
      for (let i = 0; i < 130; i++) {
        const y = rand(i + 168) * 200;
        if (y < 70 + offset) rect(rand(i) * 240, (y + offset * 0.12) % 200, 1, 1, i % 4 ? '#677994' : pale);
      }
      if (path.length >= 12) {
        const y = 121 - floor(55 * ascent + 55 * ascent ** 5);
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
      width="240"
      height="200"
      role="img"
      aria-label={props.launch ? 'Отлёт экспедиции' : 'Панорама поселений'}
    />
  );
}
