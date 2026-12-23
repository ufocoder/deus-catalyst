import type { foragingMethod } from '../game/mind';
import { pixelBrush } from './specimen';
import { hash } from './noise';

const { sin, cos, PI } = Math;

export function habitat(c: CanvasRenderingContext2D, sea: boolean, clouds: boolean, t: number) {
  const { box, oval } = pixelBrush(c);
  if (sea) {
    // Soft shafts from the surface, with finer debris drifting at different depths.
    c.save();
    c.transform(1, 0, -.38 + .02 * sin(t * .45), 1, 0, 0);
    for (let i = 0; i < 9; i++) {
      const x = 33 + i * 28 + sin(i * 9 + t * .37) * 5;
      const w = 5 + hash(i, 5) * 19;
      const ray = c.createLinearGradient(x, 0, x + w, 0);
      ray.addColorStop(0, '#69e7ff00');
      ray.addColorStop(.24, '#8eeaff20');
      ray.addColorStop(.34, '#69e7ff10');
      ray.addColorStop(1, '#69e7ff00');
      c.fillStyle = ray;
      c.fillRect(x, 0, w, 108);
    }
    c.restore();
    for (let i = 0; i < 34; i++) {
      const x = 24 + hash(i, 8) * 192 + sin(t + i) * 1.4;
      const y = 128 - ((i * 29 + t * (2 + (i % 5))) % 119);
      const r = .3 + .8 * hash(i, 11);
      c.fillStyle = '#95ddf52e';
      c.beginPath();
      c.arc(x, y, r, 0, 2 * PI);
      c.fill();
      c.fillStyle = '#d9ffffb8';
      c.fillRect(x - r * .65, y - r * .78, r, .4);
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
  path: ReturnType<typeof foragingMethod>,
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
  if (path === 'cocoon' || path === 'pod') {
    // The fibre follows the tip of the arm as the seam peels back.
    const tip = shellPose(t), silk = path === 'cocoon';
    const open = (tip.angle - .24) / .72;
    const y = silk ? 99 + 2 * sin(t) : 102;
    if (!silk) stone(119, 108, 13);
    for (let i = 0; i < 4; i++) {
      const x = 113 + 5 * i, v = y - 2 - open * (silk ? 3 + i * 2 : 1);
      oval(x, v, 2.6, 2.9, silk ? '#58bdd3' : '#dc8544');
      dot(x - 1, v - 1, 1, '#fff3ba');
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 28; i++) {
        const u = i / 28, x = 105 + i, span = sin(PI * u) ** .68;
        const seam = y + side * span * open * 5 - 2 * sin(u * PI);
        const edge = seam + side * span * (silk ? 7 : 4);
        box(x, Math.min(edge, seam), 1, Math.abs(edge - seam) + 1, silk ? '#70528c' : '#577945');
        box(x, edge, 1, 1, ink);
        box(x, seam, 1, 1, silk ? '#f5bcda' : '#e8d37a');
        for (let j = 1; j < Math.abs(edge - seam); j++)
          if ((i + j * side) % 4 === 0 || (silk && (i - j * side) % 5 === 0))
            box(x, seam + side * j, 1, 1, silk ? '#cca3d4' : '#9db14b');
      }
    }
    for (let j = 0; j < 36; j++) {
      const f = j / 35;
      box(tip.x + (129 - tip.x) * f, tip.y + (y - tip.y) * f - 3 * sin(f * PI), 1, 1, '#ffe4ba');
    }
    return;
  }
  if (path === 'sky' || path === 'network' || path === 'swarm' || path === 'mesh') {
    const bridge = path === 'swarm';
    if (bridge) {
      for (const end of [left, right]) {
        stone(end.x, end.y + 5, 10);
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
    if (path === 'mesh') {
      for (let i = 0; i < 12; i++) {
        const f = (t * .46 + hash(i, 2)) % 1;
        const p = cord(.18 + hash(i, 1) * .64);
        const drift = Math.max(0, 1 - f * 1.4);
        const x = p.x - drift * 24, y = p.y - drift * 51 - 5;
        box(x, y, 2, 2, '#efa55f');
        box(x, y, 1, 1, '#fff1c8');
      }
      return;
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
  // The ribbed valves and the reaching arm share one hinge and opening angle.
  const { angle } = shellPose(t);
  for (const side of [1, -1]) {
    c.save();
    c.translate(131, 101);
    c.rotate(side > 0 ? -.06 : angle);
    c.scale(-1, side);
    const shell = c.createLinearGradient(0, 0, 0, 7);
    shell.addColorStop(0, '#ffdcc0');
    shell.addColorStop(.28, '#ed9393');
    shell.addColorStop(.74, '#b14d74');
    shell.addColorStop(1, '#5e335e');
    c.fillStyle = shell;
    c.lineWidth = .9;
    c.strokeStyle = ink;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(3, 5, 10, 8, 15, 6);
    c.quadraticCurveTo(20, 5, 22, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.clip();
    for (let j = 0; j < 8; j++) {
      const x = 2 + j * 2.7;
      c.beginPath();
      c.moveTo(x, 0);
      c.quadraticCurveTo(x + 1, 3, 8 + (x - 11) * .55, 8);
      c.lineWidth = 1.15;
      c.strokeStyle = '#882e6377';
      c.stroke();
      c.lineWidth = .45;
      c.strokeStyle = '#fff0b7';
      c.stroke();
    }
    c.fillStyle = '#fff6db';
    c.fillRect(0, 0, 22, .9);
    c.restore();
    if (side > 0) {
      oval(119, 101, 9, 1, '#a54372');
      const pearl = c.createRadialGradient(118, 98, 0, 119, 99, 3.2);
      pearl.addColorStop(0, '#ffffff');
      pearl.addColorStop(.42, '#b0faff');
      pearl.addColorStop(.78, '#70a0dc');
      pearl.addColorStop(1, '#a87ebd');
      c.fillStyle = pearl;
      c.beginPath();
      c.arc(119, 99, 3.1, 0, 2 * PI);
      c.fill();
    }
  }
}
