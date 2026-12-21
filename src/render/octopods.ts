import { ease } from './hazardLight.ts';
import { hash } from './noise.ts';
import {
  aqua,
  blend,
  clamp,
  cool,
  dark,
  mix,
  warm,
  white,
  type Color,
  type PixelScene,
  type Point,
} from './pixelScene.ts';

type Brush = Parameters<PixelScene>[0];
const { abs, sin, cos, PI, sqrt, max, round } = Math;
const blueGlass = [98, 143, 212];
const ice = [126, 241, 255],
  gold = [255, 187, 99],
  violet = [218, 147, 255];

// The same mantle and eight arms persist in the physical and digital lineages.
// Local y runs from the crown (-1) through the eye (0) to the arm tips.
function octopod(
  b: Brush,
  cx: number,
  cy: number,
  r: number,
  tilt: number,
  t: number,
  light: Color,
  sail: number,
  side = 1,
  gesture = 0,
) {
  const { dot, line, glow, glint, oval } = b;
  const digital = !sail;
  const yaw = digital ? 0.31 + 0.15 * sin(t * 0.71) : 0.51 + 0.12 * cos(t * 0.81);
  const deep = light === gold ? [110, 30, 55] : light === violet ? [57, 26, 105] : [12, 45, 98];
  const mid = light === gold ? [233, 90, 37] : light === violet ? [142, 65, 196] : [21, 146, 174];
  const c = cos(tilt) * r,
    s = sin(tilt) * r;
  const point = (x: number, y: number): Point => [cx + side * (x * c - y * s), cy + x * s + y * c];
  const beat = sin(t * 1.35);
  glow(cx, cy, r * 1.65, light, digital ? 0.38 : 0.18);
  const arm = (i: number, u: number): Point => {
    const k = (i - 3.5) / 3.5;
    const wave = sin(t * 1.45 - 6 * u + i * 0.6);
    if (digital) {
      // The forward arm reaches out to the other parent. Each free tip curls independently.
      const reach = i === 7 ? u * u : 0;
      return point(
        k * (0.16 + 0.63 * u) + u * (0.24 * wave - 0.2) + reach * 0.54,
        0.03 + u * (1.3 - 0.43 * abs(k)) + 0.14 * u * sin(i + t + u * 5) - reach * (0.73 + gesture),
      );
    }
    const fan = sin(u * 2.15) * sail;
    return point(
      k * (0.18 + fan * (0.94 + 0.08 * beat)) + u * 0.09 * wave + 0.15 * sin(u * 8 + t) * u * u,
      u * (1.67 - 0.72 * k * k * sail) + 0.11 * wave * u + 0.08 * cos(t + 7 * u + i) * u * u,
    );
  };
  if (!digital) {
    // Radial folds and fine transverse fibres refract the star behind the web.
    for (let i = 0; i < 7; i++) {
      const end = 0.78 - (0.09 * abs(i - 3)) / 3;
      for (let j = 0; j <= r * 1.75; j++) {
        const u = (j / (r * 1.75)) * end;
        const a = arm(i, u),
          d = arm(i + 1, u);
        const width = max(1, Math.ceil(Math.hypot(d[0] - a[0], d[1] - a[1])));
        for (let k = 0; k <= width; k++) {
          const v = k / width,
            fold = sin(v * PI);
          const edge = end - 0.09 * fold;
          if (u > edge) continue;
          const rib = sin(u * 64 + v * 3 + sin(t + i));
          const lit = clamp(0.19 + 0.26 * cos(v * 5 + 0.6) + 0.14 * sin(u * 13 + t) + 0.28 * u + 0.07 * rib);
          const col = u > edge - 0.016 ? light : blend(deep, light, lit);
          dot(mix(a[0], d[0], v), mix(a[1], d[1], v), col, 0.72);
        }
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    let prev = arm(i, 0);
    for (let j = 1; j <= 64; j++) {
      const u = j / 64,
        q = arm(i, u);
      const size = r * (digital ? 0.073 : 0.059) * (1 - u) ** 1.4;
      if (size > 0.6) oval(...q, size, size, mid, 0.82);
      line(...prev, ...q, light, 0.78);
      if (j % 5 === 1 && size > 0.5) dot(q[0] + size, q[1], light);
      if (j % 6 === 0) dot(q[0] + 1, q[1], white, 0.82);
      prev = q;
    }
    glint(...arm(i, (t * 0.32 + i * 0.187) % 1), light, 0.66);
    glow(...prev, r * 0.14, light, 0.66);
  }
  // Rasterise in screen space to keep the highlighted lip continuous as the body turns.
  const length = 1.04 + 0.04 * beat;
  const extentX = Math.ceil(abs(c) * 0.59 + abs(s) * 1.03),
    extentY = Math.ceil(abs(c) * 1.03 + abs(s) * 0.59);
  for (let y = -extentY; y <= extentY; y++)
    for (let x = -extentX; x <= extentX; x++) {
      const u = (x * side * c + y * s) / (r * r),
        v = (y * c - x * side * s) / (r * r);
      const f = ((v + 0.43) / length) * 2;
      if (abs(f) >= 1) continue;
      const face = ease((f - 0.32) / 0.32);
      const w = (0.43 - 0.074 * f + 0.04 * cos(f * 4 + t * 0.6)) * sqrt(1 - f * f) + face * 0.072;
      const h = (u + 0.16 * yaw * (1 - f * f) * (1 - face)) / w;
      if (abs(h) > 1) continue;
      const z = sqrt(1 - h * h) * sqrt(1 - f * f);
      const spot = hash(round(u * r), round(v * r));
      const vein = sin(h * 15 + f * 3 + t * 0.84);
      const edge = (1 - z) ** 2;
      const lum = clamp(0.56 * z - 0.27 * f + 0.18 * h + 0.055 * vein + spot * 0.08);
      let col = blend(deep, mid, lum);
      const shine = clamp((lum - 0.63) * 2.65 + edge * 0.99);
      col = blend(col, light, shine);
      const strand = digital && (vein > 0.97 || (y % 4 === 0 && spot > 0.6));
      if (strand || spot > 0.974) col = blend(col, white, 0.54);
      if (!digital && abs(f) < 0.7 && h < -0.2) {
        const band = sin(17 * f + cos(h * 3 + t));
        if (band > 0.42) col = blend(col, deep, 0.43);
      }
      dot(cx + x, cy + y, col, digital ? 0.43 + edge * 0.45 + (strand ? 0.4 : 0) : 0.96);
    }
  for (const sign of [-1, 1]) {
    let prev = point(0, -0.94);
    for (let j = 1; j <= 44; j++) {
      const f = j / 44,
        a = PI * f;
      const p = point(sign * (0.37 + 0.065 * sin(a * 4 + t)) * sin(a) - 0.08, -0.94 + f * 0.97);
      line(...prev, ...p, light, 0.68);
      if (j % 6 === 0) glint(...p, light, 0.46);
      prev = p;
    }
  }
  if (digital) {
    for (let j = 0; j < 20; j++) {
      const a = j * 2.4 + t * 0.51;
      const p = point(-0.08 + 0.25 * sin(a) * cos(j), -0.45 + 0.32 * cos(a));
      glint(...p, light, 0.42 + 0.23 * sin(t + j));
    }
    glow(...point(-0.08, -0.43), r * 0.48, light, 0.62);
  }
  for (let j = 0; j < 5; j++) {
    const f = j / 4;
    line(
      ...point(-0.19 + 0.085 * j, 0.04),
      ...point(-0.3 + 0.14 * j, -0.29 + 0.05 * sin(f * PI)),
      light,
      0.43,
    );
  }
  // Two lateral eyes. As the animal turns, the mantle hides the far eye.
  for (const near of [-1, 1]) {
    const visible = near === 1 ? 1 : 1 - ease((yaw - 0.41) / 0.36);
    if (visible < 0.14) continue;
    const [x, y] = point(0.045 * yaw + near * 0.165, -0.16 + 0.014 * near);
    const size = max(1.3, r * 0.074) * (near === 1 ? 1 : 0.9);
    const width = size * visible;
    oval(x, y, width * 1.52, size * 1.38, deep);
    oval(x, y, width * 1.24, size * 1.12, light);
    oval(x, y, width, size * 0.93, light === gold ? aqua : gold);
    oval(x, y, width * 0.83, size * 0.46, dark);
    dot(x + width * 0.38, y - size * 0.5, white);
    glow(x, y, size * 2.7, light, 0.24 * visible);
  }
  return arm(7, 1);
}

export function sailingOctopod(b: Brush) {
  return (x: number, y: number, r: number, t: number, young: boolean) =>
    octopod(b, x, y, r, 1.15 + 0.1 * sin(t), t, young ? gold : ice, young ? 0.17 + 0.83 * ease(t / 6) : 1);
}

export const solarSails: PixelScene = (b) => {
  b.space(3, [33, 88, 137]);
  const home = b.globe(112, 0.78, -0.56, -0.35, 0.2);
  b.sun(323, 47, 0.82);
  b.glow(250, 102, 171, [28, 91, 143], 0.65);
  return (t) => {
    home(47, 230, t * 0.34);
    for (let i = 0; i < 48; i++) {
      const x = 400 - ((hash(i, 8) * 400 + t * (1 + (i % 4))) % 400);
      b.dot(x, hash(25, i) * 180, cool, 0.45);
    }
    octopod(b, 128 + 4 * sin(t * 0.4), 57 + 3 * cos(t * 0.56), 35, 1.08 + 0.09 * sin(t), t + 0.9, aqua, 1);
    octopod(b, 271 + 5 * sin(t * 0.27), 78 + 4 * sin(t * 0.39), 51, 1.24 + 0.07 * cos(t * 0.65), t, ice, 1);
    octopod(
      b,
      178 + 4 * sin(t * 0.64),
      123 - 8 * ease(t / 6),
      26,
      1.03 + 0.13 * sin(t * 0.8),
      t,
      gold,
      0.17 + 0.83 * ease(t / 6),
    );
  };
};

export const digitalFamily: PixelScene = (b) => {
  const { space, glow, glint, line, box, dot, mountain } = b;
  space(12, [53, 61, 149]);
  glow(200, 153, 243, [74, 98, 199], 0.98, 156);
  glow(200, 135, 191, [29, 174, 175], 0.7, 62);
  mountain(138, 48, 3, [[23, 34, 76], [67, 65, 112], cool]);
  for (let i = 0; i < 106; i++) {
    const x = 38 + hash(i, 1) * 330,
      y = 155 - hash(i, 5) ** 2 * 34;
    box(x, y, 5, 45, dark);
    line(x, y, x + 4, y, ice, 0.7);
    for (let j = 1; j < 10; j++) dot(x + 1, y + j * 3, hash(i, j) > 0.6 ? warm : blueGlass, 0.8);
  }
  mountain(161, 23, 10, [dark, [12, 25, 48], blueGlass]);
  return (t) => {
    const growth = ease((t - 1.6) / 4);
    for (let j = 0; j < 96; j++) {
      const y = 163 - ((hash(j, 3) * 132 + t * (2 + (j % 5))) % 132),
        x = 52 + hash(j, 13) * 298;
      line(x, y, x, y + 12, blueGlass, 0.18);
      dot(x, y, ice, 0.6);
    }
    for (const side of [1, -1]) {
      const col = side === 1 ? ice : gold;
      const x = 200 - side * 87,
        y = 78 + 4 * sin(t * 0.55 + side);
      octopod(b, x, y, 45, 0.21 + 0.08 * sin(t * 0.8), t + 0.45 * side, col, 0, side);
      for (let i = 0; i < 3; i++) {
        const path = (u: number): Point => [
          x + side * (8 + 79 * u),
          y + 7 + (92 - y) * u + (i * 7 - 18) * sin(u * PI) + 3 * sin(7 * u + t),
        ];
        for (let j = 0; j < 72; j++) line(...path(j / 72), ...path((j + 1) / 72), col, 0.33);
        glint(...path((t * 0.38 + i / 3) % 1), col, 0.97);
      }
    }
    glow(200, 92, 42, violet, 0.68 + 0.15 * cos(t * 3));
    if (growth > 0.05) octopod(b, 200, 94 - 5 * growth + 2 * sin(t), 24 * growth, -0.17, t, violet, 0, -1);
  };
};

// A close-up of the child. Its forward arm writes a new figure in the light.
export const firstGesture: PixelScene = b => {
  b.space(42, [76, 52, 141]);
  b.glow(200, 125, 219, [35, 91, 147], 1.15, 98);
  for (let j = 0; j < 80; j++) {
    const x = hash(j, 8) * 400;
    b.line(x, 148, x + (x - 200) * .28, 180, blueGlass, .37);
    b.dot(x, 148, ice);
  }
  return t => {
    const p = ease((t - 1) / 8);
    const arm = octopod(b, 139, 85 + 2 * sin(t), 52, -.11, t, violet, 0, 1, .34 * sin(p * 6 * PI));
    const curve = (u: number): Point => [
      258 - 48 * cos(u * 4 * PI) * (1 - .45 * u), 82 + 32 * sin(u * 6 * PI) - 13 * u,
    ];
    const tip = curve(p);
    for (let j = 0; j < 180 * p; j++) {
      const col = blend(ice, gold, j / 180);
      b.line(...curve(j / 180), ...curve((j + 1) / 180), col, .86);
      if (j % 5 === 0) b.glow(...curve(j / 180), 10, col, .54);
    }
    b.line(...arm, ...tip, ice, .45 * (1 - ease((t - 8) / 2)));
    b.glint(...tip, gold, 1.39);
    b.glow(258, 82, 77, gold, .57 * ease((t - 7) / 3));
  };
};
