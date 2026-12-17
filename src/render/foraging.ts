import type { MindPath } from '../game/mind';
import { pixelBrush } from './specimen';
import { hash } from './noise';

const { sin, cos, PI } = Math;

export function habitat(c: CanvasRenderingContext2D, sea: boolean, clouds: boolean, t: number) {
  const { box, oval } = pixelBrush(c);
  if (sea) {
    for (let i = 0; i < 6; i++) {
      for (let y = 0; y < 100; y++) {
        const x = 36 + i * 36 - y * 0.44 + sin(t * 0.4 + i) * 4;
        box(x, y, 4 + (i % 3) * 6 + y * 0.12, 1, '#69e7ff09');
        box(x - 3, y, 1, 1, '#69e7ff0b');
      }
    }
    for (let i = 0; i < 23; i++) {
      const x = 30 + hash(i, 8) * 178 + sin(t + i) * 2,
        y = 126 - ((i * 29 + t * (3 + (i % 4))) % 110);
      oval(x, y, 1, 1, '#99ddfa55');
      box(x, y - 1, 1, 1, '#bdf7ff');
    }
  }
  for (let i = 0; i < 42; i++) {
    const x = i * 6,
      y = 113 + sin(i * 0.67) * 8;
    if (clouds) {
      oval(x, y, 18, 6 + (i % 8), '#884c783a');
      oval(x, y - 5, 10, 2, '#ffb59233');
      continue;
    }
    const h = 7 + hash(i, 17) * (Math.abs(x - 120) > 76 ? 42 : 16);
    for (let j = 0; j < h; j++) {
      const u = x + sin(j * 0.17 + i + (sea ? t * 0.65 : 0)) * j * 0.14;
      box(u, y - j, 2, 1, '#0e334c');
      if (j % 5 === 0) oval(u + (j % 2 ? 2 : -2), y - j, 2, 1, sea ? '#207182' : '#396082');
    }
  }
}

export function shellPose(t: number) {
  const angle = 0.6 + 0.36 * sin(t * 1.8);
  return { angle, x: 131 - 21 * cos(angle), y: 101 - 21 * sin(angle) };
}

type Point = { x: number; y: number };
export function forage(
  c: CanvasRenderingContext2D,
  path: MindPath,
  t: number,
  left: Point,
  right: Point,
  air: boolean,
) {
  const { dot, oval, box } = pixelBrush(c);
  const lift = (1 + sin(t * 1.8)) * 0.5;
  const ink = '#111731';
  function stone(x: number, y: number, r: number) {
    oval(x, y, r, Math.ceil(r * 0.55), ink);
    oval(x, y - 1, r - 1, Math.ceil(r * 0.46), '#35436a');
    oval(x - 1, y - r * 0.23, r - 2, Math.ceil(r * 0.22), '#577799');
    for (let i = 0; i < r; i++)
      box(
        x + (hash(i, x) - 0.5) * r * 1.55,
        y - r * 0.45 + hash(i, y) * r * 0.35,
        2,
        1,
        i % 3 ? '#5ea0a6' : '#9ddfcf',
      );
  }
  if (path === 'sky' || path === 'network' || path === 'swarm') {
    const bridge = path === 'swarm';
    if (bridge) {
      for (const end of [left, right]) {
        if (air) oval(end.x, end.y + 5, 9, 4, '#e79576');
        else stone(end.x, end.y + 5, 10);
      }
    }
    const depth = bridge ? 6 : 14 + lift * 5;
    const cord = (u: number) => ({
      x: left.x + (right.x - left.x) * u,
      y: left.y + (right.y - left.y) * u + depth * sin(u * PI),
    });
    for (let i = 0; i <= 64; i++) {
      const u = i / 64,
        { x, y } = cord(u);
      const width = sin(u * PI) * (bridge ? 3 : path === 'sky' ? 10 : 14);
      box(x, y, 1, 2, '#a36549');
      box(x, y - 1, 1, 1, '#ffe5ac');
      box(x, y - width, 1, 1, '#ffe6b1');
      if (path !== 'sky') {
        for (let j = 1; j < width; j++)
          if ((i + j) % 8 === 0 || (i - j) % 8 === 0) box(x, y - j, 1, 1, '#e7bf91');
      }
    }
    const prey = cord(bridge ? 0.5 + sin(t) * 0.32 : 0.5),
      x = prey.x,
      y = prey.y - 3;
    oval(x, y, 5, 3, ink);
    oval(x, y - 1, 4, 2, '#ec7c42');
    oval(x - 1, y - 2, 2, 1, '#ffe39e');
    box(x + 3, y - 1, 1, 1, ink);
    return;
  }
  if (path === 'land') {
    // The stone strikes once, then comes to rest beside the split shell.
    const impact = .85;
    const flight = Math.min(1, t / impact);
    const bounce = Math.min(1, Math.max(0, (t - impact) / .55));
    const split = Math.min(1, bounce * 2);
    const x = 122, y = 105;
    oval(120, 110, 22, 5, '#48263b');
    oval(120, 108, 22, 4, '#a35542');
    oval(120, 107, 21, 3, '#e58d58');
    oval(120, 107, 18, 2, '#77373a');
    // A golden kernel between two dark, jagged halves.
    oval(x, y-3, 5, 5, '#632833');
    oval(x, y-4, 4, 4, '#ffd365');
    oval(x-1, y-5, 2, 2, '#fff3b0');
    for (const side of [-1, 1]) {
      for (let row = -7; row <= 6; row++) {
        const width = Math.round(Math.sqrt(56 - row*row));
        const seam = Math.round(1.3 * sin(row * 1.4));
        const h = y-4 + row + split * (1 - row * .25);
        for (let i = 0; i <= width; i++) {
          const u = x + seam + side * (i + split * (7 - row * .45));
          const color = i === width || row === 6 ? '#381e36' : i === 0 ? (split ? '#ffe4a3' : '#79382b')
            : i < width * split * .65 ? '#964437' : row < -3 ? '#f49a53' : row < 2 ? '#b54e2e' : '#652839';
          box(u, h, 2, 2, color);
        }
      }
    }
    const sx = left.x + (x - 3 - left.x) * flight - 16 * bounce;
    const sy = left.y + (90 - left.y) * flight - 62 * flight * (1-flight)
      + 15 * bounce - 33 * bounce * (1-bounce);
    oval(sx, sy, 5, 5, ink);
    oval(sx, sy-1, 4, 4, '#535170');
    oval(sx-1, sy-2, 3, 2, '#92899b');
    box(sx-2, sy-4, 3, 1, '#f5bc93');
    if (bounce > 0 && bounce < 1) {
      for (const side of [-1,1]) {
        for (let i = 0; i < 3; i++)
          box(x + side * (6+i*5) * bounce, 95+11*bounce-(48+i*12)*bounce*(1-bounce), 2, 2, '#ffcf7e');
      }
    }
    return;
  }
  if (air) {
    oval(118, 109, 21, 5, '#632e54');
    for (let i = 0; i < 9; i++) dot(102 + i * 4, 107 + sin(i) * 2, 4, '#ce7883');
  } else {
    stone(116, 107, 14);
    stone(131, 108, 7);
    stone(102, 109, 6);
  }
  if (path === 'water') {
    stone(127, 101, 9);
    stone(117, 104, 6);
    for (let i = 0; i < 31; i++) {
      const x = left.x + ((120 - left.x) * i) / 30,
        y = left.y + ((101 - left.y) * i) / 30 + sin(i * 0.25 - t * 5);
      box(x, y, 1, 3, '#58c9ee99');
      box(x, y, 1, 1, '#dcffff');
      const a = (i + t * 3) % 10;
      box(120 + sin(i * 8) * a, 101 - a * 1.6, 1, 1, '#97eeff');
    }
    return;
  }
  // Both valves pivot around the right edge. The arm follows the lip.
  const hinge = 131,
    base = 101,
    angle = shellPose(t).angle;
  for (const side of [1, -1]) {
    const a = side === 1 ? -0.06 : angle;
    for (let j = 0; j <= 22; j++) {
      const x = hinge - j * cos(a),
        y = base - j * sin(a),
        h = sin((PI * j) / 23) ** 0.68 * 6;
      for (let k = 0; k <= h; k++) {
        const rib = Math.floor(j / (1 + k * 0.09)) % 4;
        box(
          x,
          y + side * k,
          2,
          side * 2,
          k === 0 ? '#fff5ce' : k >= h - 1 ? ink : rib === 0 ? '#965181' : rib === 1 ? '#de7b8b' : '#ffb793',
        );
      }
    }
    if (side === 1) {
      oval(119, 101, 8, 2, '#ba5374');
      dot(119, 99, 3, '#72b3d3');
      dot(119, 98, 2, '#cdfbfb');
      box(118, 97, 2, 1, '#fff');
    }
  }
}
