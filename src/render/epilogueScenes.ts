import { ease } from './hazardLight.ts';
import { hash } from './noise.ts';
import { aqua, blue, cool, dark, warm, white, mix, type PixelScene, type Point } from './pixelScene.ts';

const { abs, sin, cos, sqrt, PI, round, max } = Math;
const steel = [81, 102, 143],
  silver = [177, 201, 218],
  shadow = [26, 34, 65];

export const moonBeats = [0, 0.45, 0.9, 1.9];

// The terraces light up in the same rhythm as the transmissions from the spire.
export const moonSong: PixelScene = ({ space, globe, glow, box, line, oval, glint, mountain, dot }) => {
  space(47, [137, 64, 162]);
  glow(223, 114, 196, [228, 87, 97], 0.82, 81);
  glow(273, 53, 78, blue, 0.6);
  globe(34, 0.75, -0.62, 0.2, -0.3)(273, 53, 47);
  mountain(111, 63, 8, [
    [43, 35, 65],
    [99, 64, 96],
    [215, 136, 121],
  ]);
  const lights: Point[] = [];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 29; i++) {
      const x = 33 + i * 12 + row * 4,
        base = 125 + row * 12;
      const h = round(8 + hash(i, row) * (38 - row * 10) + 10 * cos(x * 0.04));
      const y = base - h;
      box(x, y, 11, h, row === 0 ? [53, 43, 82] : shadow);
      box(x + 7, y, 5, h, dark);
      box(x, y, 7, 1, silver);
      line(x + 3, y, x + 3, y - 6, steel);
      for (let j = 3; j < h; j += 4) {
        box(x + 1, y + j, 5, 1, hash(i, j) < 0.5 ? warm : cool, 0.45);
        if (j === 3) lights.push([x + 3, y + j]);
      }
    }
  }
  for (const [x, y] of [
    [121, 112],
    [190, 130],
    [238, 119],
    [291, 131],
  ]) {
    oval(x, y, 18, 12, steel);
    oval(x, y, 16, 11, [41, 52, 94]);
    for (let i = -16; i <= 16; i++) {
      const arc = sqrt(1 - (i / 16) ** 2);
      dot(x + i, y - 11 * arc, silver);
      dot(x + i, y - 6 * arc, cool);
    }
    box(x - 18, y, 37, 5, dark);
    box(x - 16, y + 1, 32, 1, warm);
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const a = 145 + side * (3 + j),
        b = 145 - side * (4 + j);
      line(a, 61 + j * 9, b, 70 + j * 9, steel);
      line(a, 61 + j * 9, a + side, 70 + j * 9, silver);
    }
    line(145, 57, 145 + side * 35, 136, steel);
  }
  // An angled parabolic dish pointing up and to the right.
  for (let i = -24; i <= 24; i++) {
    const x = 145 + i * 0.38 + (i * i) / 52,
      y = 55 + i * 0.92 - (i * i) / 125;
    line(x - 4, y + 1, x, y, steel);
    dot(x, y, white);
    if (i % 12 === 0) line(x, y, 165, 47, silver, 0.65);
  }
  mountain(148, 42, 4, [dark, [52, 38, 67], warm]);
  return (t) => {
    for (const [x, y] of lights) {
      const phase = t * 1.5 - abs(x - 145) / 59 - y / 150;
      const beat = max(0, sin(phase * PI)) ** 4;
      glow(x, y, 10, warm, beat);
      dot(x, y, white, beat);
    }
    for (const offset of moonBeats) {
      const p = ((t + 4 - offset) % 4) / 2.4;
      if (p > 1) continue;
      const x = mix(165, 241, p),
        y = 47 - 12 * sin(p * PI);
      const pulse = sin(PI * p);
      for (let j = -12; j <= 12; j++) dot(x - j * j * 0.026, y + j * pulse, warm, 0.8 * (1 - abs(j) / 13));
      glint(x, y, warm, 1.35);
      glow(165, 47, 22, warm, (1 - p) ** 6);
      glow(241, 47, 26, aqua, p ** 6);
    }
  };
};

// A star catalogue reconstructed from successive pulses above the observatory.
export const starChart: PixelScene = ({ space, glow, dot, line, oval, box, glint, mountain }) => {
  space(8, [39, 93, 154]);
  glow(202, 130, 197, blue, 0.72, 81);
  mountain(123, 51, 15, [shadow, steel, cool]);
  mountain(142, 40, 4, [dark, shadow, blue]);
  for (let i = 0; i < 116; i++) {
    const x = 50 + hash(i, 32) * 300,
      y = 133 + hash(i, 42) * 12;
    box(x, y, 2, 1, hash(i, 4) < 0.5 ? warm : cool);
  }
  for (let i = 0; i < 4; i++) {
    oval(200, 145 - i * 3, 71 - i * 6, 11 - i, dark);
    oval(200, 144 - i * 3, 70 - i * 6, 11 - i, steel);
    oval(200, 144 - i * 3, 64 - i * 6, 10 - i, shadow);
  }
  const points: Point[] = [
    [118, 86],
    [184, 41],
    [224, 97],
    [284, 54],
  ];
  return (t) => {
    const reveal = ease((t - 4) / 2);
    for (let i = 0; i < 75; i++) {
      const a = i * 2.4 + t * 0.04,
        r = sqrt(i / 75);
      const x = 200 + 126 * cos(a) * r,
        y = 77 + 53 * sin(a) * r;
      dot(x, y, aqua, 0.48);
      line(200 + (x - 200) * 0.35, 134, x, y, aqua, 0.045);
    }
    for (const [i, j, start] of [
      [0, 1, 0],
      [1, 2, 1.2],
      [2, 0, 2.4],
      [2, 3, 4.6],
    ]) {
      const [x, y] = points[i],
        [u, v] = points[j],
        p = ease((t - start) / 1.6);
      if (!p) continue;
      const col = j === 3 ? warm : cool;
      line(x, y, mix(x, u, p), mix(y, v, p), col, 0.78);
      const f = p * (((t - start) / 2) % 1);
      glint(mix(x, u, f), mix(y, v, f), col, 0.92);
    }
    points.forEach(([x, y], i) => {
      const col = i === 3 ? warm : aqua;
      if (i === 3 && !reveal) return;
      const wave = ((t + i) / 3) % 1;
      for (let j = 0; j < 120; j++) {
        const a = (j * PI) / 60;
        dot(x + cos(a) * wave * 21, y + sin(a) * wave * 21, col, (1 - wave) * 0.72);
      }
      glow(x, y, 33, col, i === 3 ? reveal : 0.56);
      glint(x, y, col, i === 3 ? 2 * reveal : 1.28);
    });
    glow(200, 134, 54, aqua, 0.78, 10);
  };
};
