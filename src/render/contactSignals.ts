import { ease } from './hazardLight.ts';
import { hash } from './noise.ts';
import {
  type PixelScene,
  type Point,
  type Color,
  field,
  blend,
  clamp,
  cool,
  warm,
  white,
  dark,
  aqua,
} from './pixelScene.ts';

const { sin, cos, exp, sqrt, abs, round, floor, max, min } = Math;
type Brush = Parameters<PixelScene>[0];

// Two short pulses and a long one. The reply repeats the phrase, then both play it together.
function phrase(time: number) {
  const pulse = (at: number, width: number) => exp(-(((time - at) / width) ** 2));
  return pulse(0.9, 0.34) + pulse(2.1, 0.34) + pulse(3.9, 0.63);
}

export function dish({ line, dot }: Brush, x: number, y: number, scale: number, angle: number, light: number) {
  const pt = (u: number, v: number): Point => [
    x + scale * (u * cos(angle) - v * sin(angle)),
    y + scale * (u * sin(angle) + v * cos(angle)),
  ];
  const beam = (u: number, v: number, a: number, b: number, c: Color) => line(...pt(u, v), ...pt(a, b), c);
  const gold = blend([155, 103, 63], [255, 197, 105], light);
  const rim = blend([152, 178, 204], white, 0.53 + light * 0.4);
  // Cross sections of the reflector, with the feed suspended in front.
  for (let j = -43; j <= 43; j += 0.28) {
    const d = 13 * sqrt(1 - (j / 43) ** 2),
      q = -4 + 0.011 * j * j;
    beam(q, j, 17 + d, j, [40, 55, 80]);
    dot(...pt(q, j), cool);
    beam(17 - d, j, 17 + d, j, [121, 138, 159]);
    beam(18 - d, j, 17 + 0.83 * d, j, blend([10, 16, 35], gold, clamp(0.27 + j / 94 + 0.11 * light)));
    dot(...pt(17 + d, j), rim);
    dot(...pt(17 - d, j), gold);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    line(...pt(12, 0), ...pt(17 + 12 * cos(a), 42 * sin(a)), rim, 0.23);
  }
  for (const k of [-37, 0, 37]) beam(19, k, 42, 0, [162, 181, 198]);
  beam(40, 0, 48, 0, white);
  return pt(48, 0);
}

export const rhythm: PixelScene = (brush) => {
  const { space, globe, line, dot, glow, glint, sun } = brush;
  space(29, [39, 78, 120]);
  const planet = globe(182, 0.7, -0.52, -0.88, -0.08);
  return (t) => {
    const f = ease(t / 14);
    const u = t % 17,
      together = phrase(u - 9.6);
    const answer = phrase(u - 4.8) + together,
      call = phrase(u) + together;
    sun(163, 111, 0.68, 0.78);
    planet(58 - 22 * f, 255, t * 0.31);
    glint(291, 53, warm, 1.36 + 3.1 * answer);
    glow(291, 53, 82, warm, answer * 0.81);
    glow(291, 53, 76, white, 0.78 * answer, 1.5);
    const angle = -0.67 + 0.34 * f + 0.035 * sin(t * 0.26),
      scale = 0.87 + 0.31 * f;
    const x = 180 + 10 * f + 3 * sin(0.27 * t),
      y = 84 + 2 * cos(0.31 * t);
    const pt = (i: number, j: number): Point => [
      x + scale * (i * cos(angle) - j * sin(angle)),
      y + scale * (i * sin(angle) + j * cos(angle)),
    ];
    const beam = (i: number, j: number, a: number, b: number, c: Color) => line(...pt(i, j), ...pt(a, b), c);
    for (const s of [-1, 1]) {
      beam(-21, 0, -39, s * 37, [207, 182, 155]);
      for (let i = 19; i < 57; i += 0.3) {
        const center = -27 - i * 0.34;
        beam(center - 13, i * s, center + 14, i * s, floor(i) % 9 === 0 ? [195, 206, 191] : [26, 57, 100]);
        for (let k = -13; k <= 14; k += 9) dot(...pt(center + k, s * i), k === 14 ? warm : [8, 17, 43]);
      }
    }
    for (let i = -49; i <= 3; i += 0.34) {
      const w = i < -34 ? 7 : 15;
      beam(i, -w, i, w, dark);
      beam(i, -w, i, w * 0.32, floor(i) % 6 === 1 ? [132, 78, 49] : [201, 115, 53]);
      beam(i, -w, i, -w * 0.58, warm);
      dot(...pt(i, -w), white);
    }
    const feed = dish(brush, x, y, scale, angle, answer);
    glint(...feed, cool, 0.85 + 2.7 * call);
    glow(...feed, 46, cool, call * 0.83);
    for (let i = 0; i < 4; i++) {
      const power = phrase(u - 4.8 - 0.14 * i) + together;
      glow(...pt(-28 + 6 * i, 5), 10, warm, power);
      dot(...pt(-28 + i * 6, 5), white, 0.22 + 0.76 * power);
    }
  };
};

export const secondVoice: PixelScene = (brush) => {
  const { space, mountain, data, line, dot, glow, glint, box, oval } = brush;
  space(13, [39, 69, 105]);
  glow(184, 123, 296, [57, 96, 152], 0.93, 103);
  glow(278, 106, 142, [246, 104, 87], 0.7, 55);
  const sky = data.slice();
  mountain(107, 83, 10, [
    [26, 42, 82],
    [66, 89, 141],
    [140, 171, 199],
  ]);
  mountain(119, 65, 6, [
    [10, 18, 43],
    [45, 55, 98],
    [110, 105, 143],
  ]);
  const windows: Point[] = [];
  for (let i = 0; i < 80; i++) {
    const x = 157 + floor(199 * hash(i, 10)),
      w = 4 + floor(5 * hash(i, 4));
    const h = 3 + floor(8 * hash(i, 12) + 22 * hash(i, 6) ** 5 * exp(-(((x - 274) / 50) ** 2)));
    box(x, 123 - h, w, h, [7, 14, 34]);
    line(x, 123 - h, x + w, 123 - h, [94, 91, 117]);
    if (h > 19) {
      line(x + 1, 123 - h, x + 1, 116 - h, dark);
      dot(x + 1, 116 - h, warm);
    }
    for (let k = 0; k < h - 1; k += 3)
      for (let j = 1; j < w - 1; j += 3) if (hash(j + i, k) > 0.31) windows.push([x + j, 121 - k]);
  }
  // An aurora is additive. Mask it at the silhouette of the actual skyline.
  const ceiling = Array.from({ length: 400 }, (_, x) => {
    let y = 0;
    while (y < 123 && sky[(y * 400 + x) * 4] === data[(y * 400 + x) * 4]) y++;
    return y;
  });
  const cliff = Array.from({ length: 183 }, (_, x) =>
    round(124 + 39 * ease((x - 118) / 47) + 21 * field(x / 22, 4)),
  );
  return (t) => {
    const reply = ease((t - 4) / 5);
    for (const side of [0, 1]) {
      const color = side ? [255, 139, 61] : [51, 248, 203];
      for (let x = 0; x < 400; x++) {
        const a = x * 0.021 - t * 0.25;
        const y = round(
          63 + 19 * sin(a + 0.7 * side) + 8 * cos(2.4 * a + 2) + 5 * sin(x * 0.016 + t * 0.66) - 8 * side,
        );
        const folds = 0.43 + 0.19 * cos(a * 7) + 0.13 * sin(a * 22) + 0.12 * sin(a * 46) + 0.11 * hash(x, 4);
        const gain =
          (side
            ? reply * ease((x - 258 + 104 * reply) / 69)
            : ease((t + 1) / 4) * (1 - ease((x - 175) / 116))) *
          (0.74 + 0.26 * cos(a * 2));
        for (let j = max(-8, y - ceiling[x] + 1); j <= min(68, y); j++) {
          const intensity = exp(j < 0 ? j * 0.38 : -j / 21) * gain * folds;
          const index = (x + (y - j) * 400) * 4;
          for (let m = 0; m < 3; m++) data[index + m] += color[m] * intensity;
        }
      }
    }
    const signal = phrase((t % 17) - 4.8);
    glint(274, 42, warm, 0.9 + 1.35 * reply + signal);
    glow(274, 42, 45, warm, 0.51 * reply + 0.32 * signal);
    for (const [x, y] of windows) {
      const power = ease((t - 7 - abs(x - 273) * 0.034) / 1.4);
      line(x, y, x + 1, y, [255, 189, 124], 0.08 + 0.82 * power);
    }
    for (let x = 163; x < 350; x += 11)
      glow(x, 120, 18, warm, 0.36 * ease((t - 7 - abs(x - 273) * 0.034) / 1.4));
    // The waves reflect both the incoming light and the city's response.
    for (let j = 0; j < 56; j++) {
      const shift = round((sin(j * 3.4 + t * 1.5) + sin(j * 0.8 - t)) * (1 + j * 0.12)),
        brightness = 0.43 + 0.2 * cos(j * 2.2 + t);
      for (let x = 0; x < 400; x++) {
        const src = (min(399, max(0, x + shift)) + (123 - round(j * 1.78)) * 400) * 4,
          dst = (x + (124 + j) * 400) * 4;
        for (let k = 0; k < 3; k++) data[dst + k] = dark[k] + brightness * data[src + k];
      }
    }
    cliff.forEach((y, x) => {
      line(x, y, x, 179, dark);
      dot(x, y, cool, 0.46);
    });
    for (let i = 0; i < 58; i++) {
      const w = 4 + i * 0.12;
      line(100 - w, 88 + i, 100 + w, 88 + i, dark);
      dot(100 + w, 88 + i, cool);
      if (i % 9 === 0) line(100 - w, 88 + i, 100 + w, 88 + i, [70, 82, 103]);
    }
    for (const s of [-1, 1]) line(100, 92, 100 + s * 26, 141, cool, 0.54);
    const feed = dish(brush, 100, 86, 0.56, -0.88 + 0.48 * ease(t / 6), 0.25 * reply);
    oval(100, 89, 5, 5, dark);
    oval(100, 89, 3, 3, [47, 57, 83]);
    const call = phrase(t % 17);
    glint(...feed, aqua, 1.12 + call * 1.43);
    glow(...feed, 29, aqua, call * 0.83);
  };
};

function ridge({ dot }: Brush, x: number, y: number, side: number, color: Color, rock: Color) {
  for (let i = 0; i < 400; i++) {
    const d = (i - x) * side;
    const h = y + round(21 * field(i / 19, 1) + 13 * sin(i / 27) + 28 * ease((d + 22) / 59));
    for (let j = h; j < 180; j++) {
      const n = field(i / 23, j / 8);
      dot(i, j, blend(dark, rock, clamp(0.17 + n * 0.46 - (j - h) / 60)));
    }
    dot(i, h, color, 0.46);
  }
}
function receiver({ line, dot }: Brush, x: number, y: number, c: Color) {
  const p = (u: number, v: number): Point => [x + u, y + v];
  const seg = (u: number, v: number, a: number, h: number, col: Color) => line(...p(u, v), ...p(a, h), col);
  for (let i = 0; i < 60; i++) {
    const w = 4 + i * 0.12;
    seg(-w, i, w, i, dark);
    seg(0.5 * w, i, w, i, [47, 50, 73]);
    dot(...p(w, i), c);
    if (i % 9 === 0) seg(-w, i, w, i, [70, 82, 103]);
  }
  for (const s of [-1, 1]) {
    seg(0, 7, s * 28, 66, dark);
    seg(1, 7, s * 28 + 1, 66, c);
    seg(s * 6, 3, s * 13, 36, dark);
  }
  for (let j = -27; j <= 27; j += 0.4) {
    const u = j / 27,
      d = 6 * sqrt(1 - u * u),
      f = 15 * u * u;
    const q = (v: number) => p(j * 0.77 + v * 0.63, j * 0.63 - v * 0.77);
    line(...q(f - 4), ...q(15), dark);
    line(...q(f - 2), ...q(15), [38, 40, 67]);
    dot(...q(f - 4), c, 0.68);
    line(...q(14 - d), ...q(14 + d), dark);
    dot(...q(14 + d), c);
    dot(...q(14 - d), c, 0.62);
    if (round(j * 10) % 60 === 0) line(...q(14 - d), ...p(-2, 4), c, 0.46);
  }
  for (let j of [-22, 0, 22]) seg(j * 0.77 + 9, j * 0.63 - 11, 19, -23, dark);
  seg(19, -23, 22, -26, c);
}
export const twoWorlds: PixelScene = (b) => {
  const { space, glow, glint, pebble, mountain, data, dot, line } = b;
  space(9, [42, 86, 150]);
  glow(142, 108, 205, [44, 184, 239], 0.96, 110);
  pebble(79, 48, 18, 1, true);
  mountain(111, 111, 3, [
    [18, 42, 79],
    [66, 108, 165],
    [176, 211, 255],
  ]);
  mountain(130, 100, 14, [
    [16, 24, 52],
    [27, 58, 77],
    [86, 152, 188],
  ]);
  ridge(b, 104, 121, 1, cool, [30, 60, 106]);
  receiver(b, 106, 89, cool);
  const base = data.slice();
  space(13, [156, 77, 69]);
  glow(271, 104, 218, [255, 97, 46], 1.3, 109);
  pebble(331, 59, 23, -1);
  pebble(278, 37, 5, -1);
  mountain(115, 89, 11, [
    [84, 27, 46],
    [139, 58, 60],
    [251, 135, 90],
  ]);
  mountain(129, 109, 8, [
    [37, 21, 45],
    [57, 24, 50],
    [146, 60, 59],
  ]);
  ridge(b, 274, 115, -1, warm, [113, 40, 62]);
  for (let s of [-1, 1]) {
    for (let j = -32; j < 66; j += 0.5) {
      const v = j / 96,
        w = 2 + v * 6;
      const x = 288 + s * (14 + 17 * v + 9 * v * v);
      line(x - w, 89 + j, x + w, 89 + j, dark);
      dot(x - s * w, 89 + j, warm);
      if (j % 8 === 0) line(x - w, 89 + j, x + w, 89 + j, [131, 50, 59]);
    }
  }
  for (let j = -24; j < 64; j += 0.5) {
    const w = 4 + 7 * sin(j * 0.069) ** 2;
    line(288 - w, j + 89, 288 + w, j + 89, dark);
    dot(288 - w, j + 89, warm);
    if (j % 4 === 0) line(288 - w + 1, j + 89, 288 + w - 1, j + 89, [97, 44, 55]);
  }
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2 * Math.PI; j += 0.024)
      dot(288 + cos(j) * (24 + i * 3), 80 + 7 * sin(j) + 8 * i, warm, 0.6);
  // Restore the icy landscape to the left of the diagonal split.
  for (let y = 0; y < 180; y++) {
    const n = round(211 - 0.13 * y);
    const row = y * 400 * 4;
    data.set(base.subarray(row, row + 4 * n), row);
    line(n, y, n + 2, y, [4, 6, 16]);
  }
  function signal(t: number, delay: number) {
    const pulse = (time: number) =>
      exp(-(((time - 0.6) / 0.32) ** 2)) +
      exp(-(((time - 1.55) / 0.32) ** 2)) +
      exp(-(((time - 3.55) / 0.58) ** 2));
    return pulse(t - delay) + pulse(t - 8.7);
  }
  function transmitter(x: number, y: number, baseX: number, c: Color, t: number, delay: number) {
    const a = signal(t, delay);
    glow(x, y, 79, c, a * 0.82);
    glint(x, y, c, 1 + a * 2.7);
    glow(x, y, 46, c, 0.8 * a, 2);
    for (let j = 0; j < 6; j++) {
      const v = signal(t - 0.12 * j, delay);
      line(baseX - 4, 96 + j * 6, baseX + 4, 96 + j * 6, c, 0.15 + v * 0.82);
    }
  }
  return (t) => {
    const time = t % 15;
    transmitter(128, 63, 106, cool, time, 0);
    transmitter(288, 66, 288, warm, time, 4.4);
  };
};
