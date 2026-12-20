import { ease } from './hazardLight.ts';
import { hash, noise } from './noise.ts';
import { aqua, blend, clamp, cool, dark, warm, white, type PixelScene } from './pixelScene.ts';

const { abs, sin, cos, sqrt, max, min, exp, PI } = Math;

// Water and out-of-focus vesicles are behind the focal plane of the dividing membrane.
export const firstDivision: PixelScene = ({ box, dot, line, glow, glint, oval }) => {
  box(0, 0, 400, 180, [2, 12, 32]);
  glow(144, 8, 279, [28, 137, 156], 0.92);
  glow(285, 117, 185, [70, 57, 152], 0.68);
  for (let i = 0; i < 53; i++) {
    const x = hash(i, 2) * 400,
      y = hash(i, 3) * 180,
      r = 3 + hash(i, 5) * 19;
    const hue = i % 3 === 0 ? cool : aqua;
    for (let n = 0; n < 5; n++) oval(x, y, r - n * 0.6, r - n * 0.6, hue, 0.017);
    glow(x - r * 0.4, y - r * 0.55, r * 0.92, hue, 0.27);
  }
  for (let y = 0; y < 180; y++)
    for (let x = 0; x < 400; x++) {
      const beam = noise((x + y * 0.52) / 21, y / 120);
      dot(x, y, cool, 0.15 * beam ** 2 * (1 - y / 180));
    }

  return (t) => {
    const copied = ease((t - 0.8) / 3.2),
      split = ease((t - 3.4) / 6.7);
    const cy = 89 + 3 * sin(t * 0.74),
      gap = 63 * split,
      radius = 52 - 13 * split;
    for (let i = 0; i < 205; i++) {
      const x = hash(i, 8) * 400 + 5 * sin(i + t * 0.45),
        y = (180 + hash(i, 7) * 180 - t * (1 + (i % 4))) % 180;
      if (i % 16 === 0) glint(x, y, cool, 0.52);
      else dot(x, y, cool, 0.45);
    }
    // Smooth union of two moving lobes. Both strands are copied before the neck closes.
    const neck = 26 * (1 - split) + 2;
    const wobble = Array.from(
      { length: 233 },
      (_, i) => 1.15 * sin(i * 0.112 + t) + 0.55 * cos(i * 0.234 - t * 0.56),
    );
    for (let y = -61; y <= 61; y++) {
      const shear = 1.6 * sin(0.12 * y + t * 0.83) + 0.8 * sin(y * 0.26 - t);
      for (let x = -116; x <= 116; x++) {
        const u = x + shear,
          v = y + wobble[x + 116] + x * split * 0.094;
        const a = sqrt((u - gap) ** 2 + v * v),
          d = sqrt((u + gap) ** 2 + v * v);
        const join = max(0, 1 - abs(a - d) / neck);
        const distance = min(a, d) - 0.25 * neck * join * join - radius + 0.25 * neck * (1 - split) ** 8;
        if (distance > 5) continue;
        const px = 200 + x,
          py = cy + y;
        const nx = (u - Math.sign(u) * gap * (1 - join)) / radius,
          ny = v / radius;
        const sheen = clamp(0.47 - nx * 0.38 - ny * 0.56);
        if (distance > 0) {
          dot(px, py, aqua, 0.28 * (1 - distance / 5) ** 2);
          continue;
        }
        const edge = exp(distance / 9);
        let col = blend([7, 29, 71], [32, 122, 151], clamp(0.35 + sheen * 0.54 + edge * 0.4));
        const texture = 0.06 * sin(0.33 * u + cos(v * 0.21) + t) + 0.05 * sin(0.38 * v + 0.1 * u - t);
        col = blend(col, aqua, clamp(texture + edge * (0.23 + sheen * 0.46)));
        if (distance > -1.6) col = blend(aqua, white, sheen);
        else if (distance > -3.2) col = blend([11, 82, 106], cool, 0.46 * sheen);
        else if (distance > -4.4) col = blend([24, 120, 143], aqua, sheen);
        else if (distance < -6) col = blend(col, cool, clamp((edge - 0.28) * 3) * sheen);
        dot(px, py, col, 0.94);
      }
    }
    for (const side of [-1, 1]) {
      const x = 200 + side * gap,
        y = cy - side * gap * 0.094;
      // Specular crescents, entrained granules and a darker refracted lower rim.
      for (let i = 0; i < 22; i++) {
        const phase = 2 * PI * hash(i, side) + t * 0.13;
        const r = (0.39 + 0.38 * hash(i, side + 4)) * radius;
        const u = x + r * cos(phase),
          v = y + r * sin(phase);
        const size = 0.6 + 1.6 * hash(i, side + 3);
        oval(u, v, size, size, dark, 0.41);
        dot(u - 1, v - 1, i % 4 ? cool : aqua, 0.69);
      }
      const reflection = side === 1 ? ease(split * 3) : 1;
      glow(x - 14, y - 20, 34, aqua, 0.34 * reflection);
      for (let j = 0; j < 20; j++) {
        const a = 3.79 + j * 0.018 + 0.09 * sin(t);
        const r = radius - 8;
        dot(x + cos(a) * r, y + sin(a) * r, white, 0.7 * reflection);
      }
      if (reflection > 0.2) glint(x - 10, y - radius * 0.65, aqua, 0.93 * reflection);
      const copyLength = side === 1 ? copied : 1;
      const strandY = y + side * 13 * copied * (1 - split);
      for (let i = 0; i < 13 * copyLength; i++) {
        const py = (k: number) => strandY + 6 * sin(k * 0.82 + t + side * split) + 0.19 * (k - 6);
        const u = x - 24 + i * 4;
        if (i) line(u - 4, py(i - 1), u, py(i), white);
        const col = i % 3 ? aqua : warm;
        const v = py(i);
        oval(u, v, 2.38, 2.38, dark);
        oval(u, v, 1.7, 1.7, col);
        dot(u - 1, v - 1, white);
        glow(u, v, 8, col, 0.6);
        if (side === -1 && copied > 0 && copied < 1 && i < 13 * copied)
          line(u, v + 2, u, v + 26 * copied - 2, aqua, 0.39);
      }
    }
    if (copied > 0 && copied < 1) glint(176 + 48 * copied, cy + 13 * copied, warm, 1.64);
  };
};
