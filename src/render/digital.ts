import { creatureForm, forms } from '../morphology.ts';
import type { World } from '../world.ts';
import { ease, light } from './hazardLight.ts';
import { hash, noise } from './noise.ts';
import { pixelBrush, tau } from './specimen.ts';

// Use the final species, including any specialization acquired after symmetry was chosen.
export function digitalScene(world: World, biology: readonly number[]) {
  const species = creatureForm(world, biology);
  if (species === 'Восьмирукий' || species === 'Перепончатый восьмирукий') return 'dialogue';
  if (forms[1].some(form => form === species) || forms[2].some(form => form === species)) return 'tree';
  return 'network';
}

export const digitalCaptions = {
  tree: 'Над городом светится Древо памяти. По его ветвям бегут импульсы.',
  dialogue: 'Два цифровых восьмируких существа обмениваются сигналами. Между ними рождается третье.',
  network: 'На ночной стороне планеты города обмениваются сигналами по световым дугам.',
};

type Point = [number, number];
type Path = (progress: number) => Point;
const { abs, sin, cos, sqrt, floor, round, PI } = Math;
const mint = '#89faff', violet = '#ba92ff', peach = '#ffae78', ivory = '#fff4cc', white = '#eaffff';

// Paint the landscape and the network once, then return only the moving lights and reflections.
export function buildDigital(c: CanvasRenderingContext2D, scene: ReturnType<typeof digitalScene>) {
  const { box } = pixelBrush(c);
  const pixel = (x: number, y: number, color: string) => box(x, y, 1, 1, color);
  const glow = (x: number, y: number, radius: number, color: string, power: number) =>
    light(c, x, y, radius, color, power);

  function star(x: number, y: number, color: string, size = 1) {
    glow(x, y, size * 4, color, .52);
    box(x - size, y, 2 * size + 1, 1, color);
    box(x, y - size, 1, 2 * size + 1, color);
    pixel(x, y, white);
  }

  function trace(path: Path, color: string, steps: number) {
    for (let i = 0; i <= steps; i++) pixel(...path(i / steps), color);
  }

  function pulse(path: Path, time: number, color: string, size = 1) {
    const f = time % 1;
    const [x, y] = path(f);
    c.save();
    c.globalAlpha = ease(f * 9) * ease((1 - f) * 9);
    glow(x, y, 6 + size, color, .54);
    box(x, y, size, size, white);
    c.restore();
  }

  function sky(colors: string[]) {
    const sky = c.createLinearGradient(0, 0, 0, 153);
    colors.forEach((color, i) => sky.addColorStop(i / (colors.length - 1), color));
    c.fillStyle = sky;
    c.fillRect(0, 0, 400, 180);
    for (let y = 0; y < 148; y += 2) {
      for (let x = 0; x < 400; x += 2) {
        const u = x / 62, v = y / 29 + 1.5 * sin(x / 69);
        const h = .55 * noise(u, v) + .3 * noise(u * 2.7, v * 2.7) + .15 * noise(u * 6, v * 6);
        if (h > .56) box(x, y, 2, 2, h > .72 ? '#dba6ff23' : h > .65 ? '#967ce51e' : '#c0a3f311');
        else if (h < .35) box(x, y, 2, 2, '#020a211e');
      }
    }
    for (let i = 0; i < 165; i++) {
      const x = hash(i, 8) * 400, y = hash(i, 7) * 128;
      if (i % 23 === 1) star(x, y, i % 2 ? peach : mint);
      else pixel(x, y, i % 6 ? '#bcbbf080' : ivory);
    }
  }

  function ridge(y: number, amplitude: number, seed: number, color: string) {
    for (let x = 0; x < 400; x++) {
      const h = .72 * noise(x / 51, seed) + .2 * noise(x / 12, seed) + .08 * noise(x / 4, seed);
      const top = y + amplitude * (h - .5);
      box(x, top, 1, 180 - top, color);
    }
  }

  function towers(base: number, scale: number, seed: number, lit: string, dim = true) {
    const wall = dim ? '#0c1025' : '#101633', edge = dim ? '#3b2b47' : '#344471';
    for (let x = 6; x < 395;) {
      const width = floor(5 + hash(x, seed) * 10);
      const height = floor((.36 + .7 * hash(x, seed + 7)) * scale);
      const top = base - height;
      box(x, top, width, height, wall);
      box(x, top, width, 1, edge);
      box(x + 1, top + 1, 2, height - 1, edge);
      if (hash(x, 6) > .43) {
        box(x + 2, top - 3, width - 4, 3, wall);
        box(x + 3, top - 8, 1, 6, edge);
        pixel(x + 3, top - 9, lit);
      }
      for (let y = top + 3; y < base - 1; y += 3) {
        for (let k = x + 2; k < x + width - 1; k += 3) {
          if (hash(k, y) > (dim ? .94 : .57)) box(k, y, 2, 1, hash(y, k) > .6 ? lit : '#475887');
        }
      }
      x += width + 1 + floor(hash(x, 4) * 3);
    }
  }

  function memoryTree() {
    sky(['#060d20', '#16234d', '#784075', '#fb9d7c']);
    glow(201, 82, 87, '#a04aff', .24);
    ridge(121, 33, 1, '#4c345d');
    ridge(128, 28, 2, '#342651');
    towers(143, 22, 9, '#6088bc', false);
    towers(149, 17, 17, '#f8bc92');
    for (let j = 0; j < 4; j++) box(157 + j * 5, 146 - j * 2, 86 - j * 10, 3, j % 2 ? '#171a3c' : '#424674');
    box(171, 140, 58, 1, mint);

    const signals: [Path, string][] = [];
    const tips: [number, number, string][] = [];
    const crown: Point[] = [[8, 27], [22, 33], [36, 43], [49, 35], [65, 49], [79, 63], [88, 74], [102, 89]];
    for (const sign of [-1, 1]) {
      for (const [k, [dx, height]] of crown.entries()) {
        const y = height + (sign === 1 ? sin(k * 2) * 6 : 0);
        const color = k < 2 ? ivory : sign < 0 ? mint : violet;
        const path: Path = u => [
          200 + sign * (dx * u ** 2.25 + 3 * sin(u * 9 + k * .7) * (1 - u)),
          y + (140 - y) * (1 - u) ** 1.55,
        ];
        signals.push([path, color]);
        trace(path, k < 3 ? '#ffcd9f' : sign < 0 ? '#62d1e6' : '#c9a1f4', 225);
        for (let m = 0; m < 4; m++) {
          const [sx, sy] = path(.57 + m * .11);
          const bx = sx + sign * (7 + hash(m, k + 3) * 11), by = sy - 7 - 10 * hash(k, m + 5);
          trace(u => [bx + (sx - bx) * (1 - u) ** 2, sy + (by - sy) * u], color + '89', 38);
          tips.push([bx, by, color]);
        }
        tips.push([200 + sign * dx, y, color]);
        const root: Path = u => [
          200 + sign * u * (35 + 10 * k),
          139 - 27 * (1 - u) ** (2 + k * .2) + 5 * sin(PI * u * 2 + k) * u,
        ];
        trace(root, k % 2 ? '#f7ac8e9a' : '#b0a7ffd1', 118);
        if (k % 2 === 0) signals.push([root, color]);
      }
    }
    tips.forEach(([x, y, color], i) => {
      glow(x, y, 11, color, .11);
      for (let j = 0; j < 14; j++) {
        const a = tau * hash(i, j + 9), r = sqrt(hash(i + 13, j)) * 10;
        box(x + cos(a) * r, y + sin(a) * r * .65, j % 4 ? 1 : 2, 1, j % 3 ? color + 'a1' : white);
      }
      if (i % 5 === 4) star(x, y, color);
    });
    glow(200, 114, 27, '#f28a4c', .4);

    return (t: number) => {
      for (let i = 0; i < signals.length; i += 3) {
        const [path, color] = signals[i];
        pulse(path, t / 6 + i * .393, color, i % 2 ? 1 : 2);
      }
      for (let i = 0; i < tips.length; i += 4) {
        const [x, y, color] = tips[i];
        const p = (.5 + .5 * sin(t * 1.1 + i * 14)) ** 5;
        glow(x, y, 7 + p * 5, color, p * .6);
        if (p > .6) star(x, y, color);
      }
      glow(200, 137, 20, peach, .25 + .14 * sin(t));
      // Reflect the current frame so the ripples carry the moving light.
      for (let row = 1; row <= 30; row++) {
        const shift = round((sin(row * 1.65 + t * 1.9) + sin(row * .45 + t)) * row * .135);
        c.drawImage(c.canvas, 0, 148 - floor(row * 1.15), 400, 1, shift, 149 + row, 400, 1);
        box(0, 149 + row, 400, 1, row % 3 ? '#05102b9a' : '#051026bc');
        if (row % 2) box(200 + (hash(row, 0) - .5) * row * 2 + shift, 149 + row, 1 + row * .36, 1, peach + '6b');
      }
    };
  }

  function dialogue() {
    sky(['#08091c', '#1d1b4a', '#353274', '#5da29d']);
    glow(110, 88, 86, '#138bcb', .26);
    glow(290, 88, 80, '#ff746f', .2);
    ridge(143, 46, 2, '#15214a');
    ridge(155, 35, 15, '#0e1330');
    towers(166, 12, 24, '#77afd5');
    for (const side of [-1, 1]) {
      for (let i = 0; i < 16; i++) {
        const y = 121 + hash(i, side) * 53, x = 200 + side * (99 + hash(i, side + 4) * 60);
        box(x, y, 1, 175 - y, '#7178d833');
        pixel(x, y, '#7acaff8a');
      }
    }

    function spirit(x: number, y: number, scale: number, side: number, t: number, color: string) {
      c.save();
      c.translate(round(x), round(y));
      c.scale(side * scale, scale);
      glow(0, -5, 59, color, .2);
      for (let i = 0; i < 8; i++) {
        const k = i - 3.5;
        const arm: Path = u => [
          k * 5 + (k * 7 - 13) * u + sin(u * 6 + t + i * .8) * u * 9,
          -1 + u * (52 - abs(k) * 5) + sin(tau * u + t + i) * u * 6,
        ];
        trace(arm, color + '65', 60);
        trace(u => {
          const [a, b] = arm(u);
          return [a + 1, b];
        }, color + (i % 2 ? '33' : '77'), 60);
        for (let j = 0; j < 10; j++) pixel(...arm(j / 10), color);
        pulse(arm, t / 5 + .25 * i, color);
      }
      for (let row = -49; row < 6; row++) {
        const u = (row + 21) / 28, span = sqrt(1 - u * u) * (28 + u * 3);
        box(-span, row, span * 2, 1, '#09162dda');
        box(-span, row, span * 2, 1, color + (row % 3 ? '19' : '3d'));
        for (const sign of [-1, 1]) {
          pixel(span * sign, row, color);
          if (row % 2 === 0) pixel((span - 2) * sign, row, color + '7f');
        }
        if (row % 6 === 0) for (let i = -span + 2; i < span - 2; i += 4) pixel(i, row, color + '87');
      }
      for (let q = -2; q <= 2; q++) trace(u => [q * 10 * sin(PI * u), -49 + u * 53], color + '55', 55);
      for (let k = 0; k < 3; k++) trace(u => [-20 + u * 40, -18 - 7 * k + sin(u * tau + t) * 2], color + '76', 42);
      for (let i = 0; i < 8; i++) {
        const a = i * .83 + t * .52, x = 12 * cos(a), y = -28 + 8 * sin(2 * a);
        glow(x, y, 6, color, .46);
        pixel(x, y, white);
      }
      for (const eye of [-6, 17]) {
        glow(eye, -8, 10, color, .45);
        box(eye - 5, -10, 11, 5, '#060a18');
        box(eye - 4, -9, 9, 3, color);
        box(eye + 1, -9, 2, 3, white);
      }
      for (let i = -15; i <= 16; i += 4) pixel(i, 2 + i * .05, white);
      c.restore();
    }

    return (t: number) => {
      const phase = t * tau / 12;
      for (const side of [1, -1]) {
        const color = side === 1 ? mint : peach;
        spirit(200 - side * 79, 87 + 3 * sin(phase + side), 1, side, t * .75, color);
        const link: Path = u => [200 - side * 51 * (1 - u), 82 - 15 * sin(u * PI) + u * 9];
        trace(link, color + '56', 60);
        pulse(link, t / 6 + (side === 1 ? 0 : .5), color, 2);
      }
      const birth = .5 - .5 * cos(phase);
      glow(200, 91, 19 + birth * 9, '#da9cff', .4);
      c.save();
      c.globalAlpha = .27 + .72 * ease(birth * 2);
      spirit(200, 94 - 4 * birth, .39 + .12 * birth, -1, t, '#e3b2ff');
      c.restore();
      for (let i = 0; i < 31; i++) pixel(63 + hash(i, 76) * 274, (hash(i, 9) * 170 + t * 1.6) % 170, '#b4d8ff80');
    };
  }

  function network() {
    sky(['#06091b', '#17173c', '#492d5b', '#73416a']);
    box(0, 0, 400, 180, '#02071a75');
    const cx = 196, cy = 95, radius = 69;
    glow(cx, cy, 99, '#437eff', .49);
    glow(149, 49, 59, '#2cbadf', .3);
    const land = ['#121335', '#1b2856', '#2c4a79', '#468da0', '#80ccce'];
    const sea = ['#060c23', '#0c1a42', '#142d69', '#215497', '#3b9dd3'];
    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        const distance = x * x + y * y;
        if (distance > radius * radius) continue;
        const a = x / radius, b = y / radius, z = sqrt(1 - distance / (radius * radius));
        const sun = -a * .64 - b * .75 + z * .13;
        const u = a * 4 - 1.6 * z, v = b * 4 + a * 1.3;
        const f = noise(u, v) * .55 + noise(u * 3.1, v * 3.1) * .27 + noise(u * 8, v * 8) * .13 + .05 * hash(x, y);
        const ramp = f > .5 ? land : sea;
        const q = floor((sun + .58) * 2.65 + ((x + y) & 1) * .33 + f - .6);
        let color = ramp[Math.max(0, Math.min(4, q))];
        if (f > .5 && f < .57 && sun < .64 && hash(x * 4, y) > .77)
          color = hash(x, y + 3) > .5 ? '#ec9560' : '#ffce87';
        if (z < .24) color = sun > .15 ? mint : '#706bd5';
        else if (z < .35 && sun > .36) color = '#7bdeff';
        pixel(cx + x, cy + y, color);
      }
    }

    const cities: Point[] = [
      [132, 83], [154, 105], [178, 62], [207, 101], [238, 70],
      [257, 113], [198, 143], [146, 133], [216, 45], [166, 38],
    ];
    const links = [
      [0, 2, 50], [2, 4, 36], [4, 5, 45], [1, 3, 22], [3, 4, 10], [3, 6, 18], [1, 6, 12],
      [2, 3, 10], [1, 2, 8], [6, 5, 13], [0, 1, 12], [4, 8, 7], [9, 8, 24],
    ];
    const paths = links.map(([i, j, height]): Path => {
      const [x, y] = cities[i], [endX, endY] = cities[j];
      return u => [
        x + (endX - x) * u + (i === 4 ? height : i === 0 ? -height * .44 : 0) * sin(PI * u),
        y + (endY - y) * u - height * sin(PI * u) * (i === 4 ? .24 : 1),
      ];
    });
    for (const path of paths) trace(path, '#77e4ff74', 100);
    cities.forEach(([x, y], i) => star(x, y, i % 3 ? mint : peach));
    const orbit: Path = u => [cx + 118 * cos(u * PI), cy - 27 * cos(u * PI) + 15 * sin(u * PI)];
    trace(orbit, '#99cbff70', 380);
    trace(u => orbit(1 + .29 * u), '#99cbff50', 90);
    trace(u => orbit(2 - .3 * u), '#99cbff50', 90);
    for (let i = 0; i < 5; i++) {
      const [x, y] = orbit(i * .2 + .06);
      box(x - 1, y - 1, 3, 3, '#9b95e2');
      pixel(x, y, white);
    }
    star(131, 71, ivory, 3);
    return (t: number) => {
      for (let k = 0; k < paths.length; k += 2) pulse(paths[k], t / 6.5 + .317 * k, mint, 2);
      for (let j = 0; j < 3; j++) pulse(orbit, t / 10 + j / 3, ivory, 2);
      cities.forEach(([x, y], i) => glow(x, y, 11, mint, .23 + .23 * sin(t * 1.2 + i * 2)));
      glow(131, 71, 31, '#ffbc63', .4 + .12 * sin(t * .62));
    };
  }

  return { tree: memoryTree, dialogue, network }[scene]();
}
