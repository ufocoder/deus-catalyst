import { ease } from './hazardLight.ts';
import { hash, noise } from './noise.ts';
import { dish } from './contactSignals.ts';
import { aqua, blend, blue, cool, dark, mix, warm, white, type PixelScene, type Point } from './pixelScene.ts';

const { sin, cos, exp, PI, round } = Math;
const brass = [207, 114, 55], steel = [79, 103, 134], copper = [119, 56, 43];
type Brush = Parameters<PixelScene>[0];

function support(b: Brush, from: Point, to: Point, w: number) {
  const { line, oval, dot } = b;
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const p = (t: number, d: number): Point =>
    [mix(from[0], to[0], t) - d * sin(angle), mix(from[1], to[1], t) + d * cos(angle)];
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  // Sample the arm in its local frame to keep the brushed metal solid as it turns.
  for (let j = -w; j <= w; j++) {
    const color = blend(copper, warm, (1 - j / w) ** 3 / 8);
    for (let i = 0; i <= length * 2; i++) {
      const u = i / (length * 2);
      b.box(...p(u, j), 2, 2, u < 0.13 || u > 0.82 || j === w ? dark : color);
    }
  }
  for (let i = 1; i < 7; i++) line(...p(i / 10, -w * 0.45), ...p(i / 10 + 0.07, 0), dark);
  for (const [r, col] of [[1.4, dark], [1.12, steel], [0.85, dark], [0.55, brass]] as const)
    oval(...to, r * w, r * w, col);
  dot(to[0], to[1] - 2, white);
}

// The near ribs of the wireframe catch more light as the model turns.
function projection({ line, dot, glint, glow }: Brush, t: number) {
  const yaw = 0.51 * sin(t * 0.56), roll = t * 0.33, rise = ease(t / 2.4);
  const tilt = -0.29, cy = 120 - rise * 49 + sin(t * 1.4) * 2;
  const project = (u: number, v: number, z: number): Point => {
    const x = u * cos(yaw) - z * sin(yaw);
    const y = v + 0.28 * (u * sin(yaw) + z * cos(yaw));
    return [200 + x * cos(tilt) - y * sin(tilt), cy + rise * (x * sin(tilt) + y * cos(tilt))];
  };
  const arc = (u: number, r: number, a: number) => project(u, r * sin(a + roll), r * cos(a + roll));
  const open = ease((t - 2.6) / 3.8);
  const pulse = ease((t - 5) / 2);
  glow(200, cy, 85, cool, 0.46, 60);
  const rings = [[-46, 13], [-31, 7], [-28, 12], [-23, 12], [-19, 16], [11, 16], [16, 10], [26, 10], [31, 16], [35, 16], [40, 8]];
  for (const side of [-1, 1]) {
    const angle = 1.34 + 0.34 * cos(roll);
    const wing = (u: number, v: number) => {
      const d = 13 + 31 * u * open;
      return project(-4 + v * (8 + 14 * u * open) - 6 * u, side * d * sin(angle), side * d * cos(angle));
    };
    for (let j = 0; j <= 38; j++) {
      const f = j / 38;
      line(...wing(f, -1), ...wing(f, 1), j % 6 ? blue : aqua, open * (j % 6 ? 0.36 : 0.87));
    }
    for (let i = -3; i <= 3; i++) line(...wing(0, i / 3), ...wing(1, i / 3), cool, open);
    line(...wing(1, -1), ...wing(1, 1), white, open);
    if (pulse > 0) glint(...wing(1, 1), aqua, pulse);
  }
  for (let j = 0; j < rings.length; j++) {
    const [u, r] = rings[j];
    for (let i = 0; i < 64; i++) {
      const a = i * PI / 32;
      const light = 0.62 + 0.35 * cos(a + roll);
      const p = arc(u, r, a);
      line(...p, ...arc(u, r, a + PI / 32), j === 9 ? white : aqua, light * rise);
      if (j && i % 4 === 0) line(...p, ...arc(rings[j - 1][0], rings[j - 1][1], a), cool, light * rise);
      if (j === 5 && i % 8 === 0) dot(...p, white);
    }
  }
  glint(...project(40, 0, 0), aqua, 1.7 * rise);
}

export const blueprint: PixelScene = b => {
  const { space, globe, glow, line, box, oval, dot, glint } = b;
  space(35, [67, 55, 96]);
  glow(93, 94, 139, brass, 0.96);
  globe(20, -0.71, -0.46, -0.1, 0.49)(132, 57, 18);
  for (let i = 0; i < 88; i++) {
    const x = 4 * i + 25, y = 114 - hash(i, 1) * 31;
    box(x, y, 5, 65, [24, 23, 41]);
    for (let j = 0; j < 11; j++) if (hash(i, j) > 0.6) line(x, y + j * 4, x + 2, y + j * 4, warm, 0.64);
  }
  for (const side of [-1, 1]) {
    const x = 200 + side * 126;
    for (let j = 0; j < 15; j++) {
      line(x + j, 114, x + j - 57 * side, 0, j < 2 ? brass : dark);
      line(x - 25 * side, 10 + j, x + 55 * side, 107 + j, j === 0 ? steel : dark);
    }
    for (let i = 0; i < 6; i++) {
      const x0 = x - side * (i * 6 + 14);
      line(x0, 77 - i * 12, x0 + 2, 82 - i * 12, warm);
    }
  }
  box(0, 114, 400, 66, dark);
  for (let i = 0; i < 36; i++) {
    const x = hash(i, 5) * 400;
    line(x, 118, x + (x - 200) * 0.56, 180, steel, 0.34);
  }
  for (let i = 0; i < 30; i++) {
    const y = 155 - i;
    oval(200, y, i < 12 ? 84 : 73, 15, [0, 11, 14, 28].includes(i) ? steel : [14, 26, 46]);
  }
  for (let i = 0; i < 42; i++) {
    const a = i * PI / 42;
    line(200 + 70 * cos(a), 136 + 15 * sin(a), 200 + 70 * cos(a), 140 + 15 * sin(a), i % 4 ? brass : warm);
  }
  oval(200, 125, 68, 13, dark);
  oval(200, 125, 56, 10, cool);
  oval(200, 125, 54, 9, [8, 41, 74]);
  return t => {
    for (const sign of [-1, 1]) {
      const f = sign * sin(t * 0.86);
      const elbow: Point = [200 + sign * (108 + f * 4), 87 + 6 * f];
      const hand: Point = [200 + sign * (74 + f * 7), 98 - sign * 11 + 5 * f];
      support(b, [200 + sign * 131, 146], elbow, 9);
      support(b, elbow, hand, 6);
      for (const d of [-1, 1]) {
        line(...hand, hand[0] - sign * 10, hand[1] + d * 6, steel);
        line(hand[0] - sign * 10, hand[1] + d * 6, hand[0] - sign * 16, hand[1] + d * 3, white);
      }
      glint(hand[0] - sign * 12, hand[1], warm, 1.2);
    }
    for (let x = -44; x <= 44; x++)
      line(200 + x, 125, 200 + x * 0.78, 83, cool, 0.035 + 0.065 * hash(x, 2));
    for (let i = 0; i < 64; i++) {
      const f = (hash(3, i) + t * 0.34) % 1;
      dot(155 + 90 * hash(i, 8), 125 - f * 63, aqua, 1 - f);
    }
    glow(200, 125, 99, cool, 0.86, 28);
    projection(b, t);
  };
};

// The replies retrace the three outgoing peaks, then carry a fourth, higher overtone.
export const commonWord: PixelScene = b => {
  const { space, globe, glow, line, dot, mountain, glint, box } = b;
  space(40, [70, 56, 149]);
  glow(249, 86, 185, [164, 71, 133], 0.94);
  globe(55, 0.66, -0.69, -0.76, -0.17)(304, 112, 52);
  glow(186, 120, 195, [231, 102, 57], 1.15, 60);
  mountain(111, 76, 11, [[58, 38, 73], [122, 70, 98], [238, 141, 107]]);
  mountain(133, 52, 33, [[23, 24, 53], [66, 45, 80], [166, 99, 117]]);
  const towns: Point[] = [];
  for (let x = 0; x < 400; x++) {
    const y = 149 - round(32 * noise(x / 54, 18));
    line(x, y, x, 180, dark);
    for (let j = 0; j < 20; j++) {
      if (hash(x, j) < 0.18 * noise(x / 17, j / 5)) towns.push([x, y + j]);
    }
  }
  const sites: Point[] = [];
  for (const [x, y, size] of [[85, 123, 0.29], [130, 113, 0.62], [174, 133, 0.32]]) {
    for (const sign of [-1, 1]) {
      const px = x + sign * 13 * size;
      line(x, y, px, y + 34 * size, steel);
      line(px, y + 34 * size, x, y + 11 * size, brass);
    }
    box(x - 4 * size, y, size * 8, size * 36, dark);
    const angle = Math.atan2(41 - y, 275 - x);
    sites.push(dish(b, x, y, size, angle, 0.9));
  }
  const target: Point = [275, 41];
  const origin = sites[1];
  function trace(u: number, tone: number): Point {
    return [mix(origin[0], target[0], u), mix(origin[1], target[1], u) - (22 + tone * 5) * sin(PI * u)];
  }
  const notes = [0, 0.76, 1.82, 3.1];
  return t => {
    const echo = t >= 6;
    const chord = ease((t - 9.5) / 2.2);
    const color = echo ? warm : cool;
    for (const [x, y] of towns)
      dot(x, y, hash(x, y) > 0.66 ? cool : warm, 0.48 + 0.36 * chord + 0.15 * sin(x + t * 1.5));
    for (const p of sites) glint(...p, cool, 0.72 + chord);
    for (let i = 0; i < (echo ? 4 : 3); i++) {
      const u = (t - (echo ? 6 : 0.7) - notes[i]) / 3.1;
      if (u < 0 || u > 1.2) continue;
      const col = i === 3 ? aqua : color;
      const at = (v: number) => trace(echo ? 1 - v : v, i === 3 ? 1 : 0);
      for (let j = 0; j < 64; j++) {
        const f = u - j * 0.004;
        if (f >= 0 && f <= 1) dot(...at(f), col, 1 - j / 64);
      }
      if (u <= 1) glint(...at(u), col, i === 3 ? 2 : 1.2);
      const pulse = exp(-(((u - 1) * 11) ** 2));
      glow(...at(1), 44, col, pulse);
    }
    glint(...target, white, 1.8);
    glow(...target, 32, warm, 0.6 + 0.42 * cos(t * 3));
    // The whole valley responds. Each note leaves a bright fold in the aurora.
    for (let j = 0; j < 234; j++) {
      const u = j / 233, x = 81 + j;
      const y = 72 + 11 * sin(PI * 2 * u + 0.3) - 7 * u;
      let height = 0;
      for (const [n, delay] of notes.entries()) {
        const arrival = n === 3 ? 9.1 : 0.7 + delay;
        const gain = ease((t - arrival) * 1.5) * (1 - 0.68 * ease(t - 4.4) + 0.68 * ease(t - 6 - delay));
        height += gain * [15, 24, 16, 29][n] * exp(-(((u - 0.26 - delay * 0.15) * 18) ** 2));
      }
      const col = blend(cool, u > 0.68 ? aqua : warm, ease(t - 6 - u * 2));
      const h = height * (0.87 + 0.13 * cos(4 * t - j * 0.17));
      const fade = sin(PI * u) ** 0.7;
      line(x, y - h, x, y + h, col, fade * 0.2 * hash(j, 3));
      dot(x, y - h, col, fade);
      dot(x, y + h * 0.42, col, fade * 0.78);
      dot(x, y + h * 0.22 * sin(j * 0.35 - t * 3), white, fade * 0.8);
      if (j % 4 === 0) glow(x, y, 15, col, fade * h / 132);
    }
  };
};
