import { hash, noise } from './noise.ts';
import { pixelBrush } from './specimen.ts';

// Ordered from the night side to the brightest edge of the atmosphere.
const palettes = {
  ember: ['#140f26','#2e142e','#561632','#8d1d32','#ce3221','#ff571c','#ff9137','#ffcf59','#fff19a'],
  glacier: ['#100f29','#222043','#30306a','#365699','#3e86b9','#58c4dd','#8ff5ee','#d7ffff','#fffaff'],
  violet: ['#110f28','#2b1d4b','#4a276b','#724094','#b95d9e','#fc8a97','#ffba99','#ffe8ac','#fff6db'],
  sea: ['#08112b','#181f46','#163765','#18557d','#2088a0','#2bc4c1','#7beed4','#c2ffe4','#ffffdc'],
};
export type Tint = keyof typeof palettes;
const { abs, sqrt, floor, sin, cos, min, max } = Math;

export function scenery(c: CanvasRenderingContext2D, seed: number) {
  const { box } = pixelBrush(c);
  const phase = seed % 173;
  // Mix octave sizes before quantisation to keep clusters of adjacent pixels.
  function field(x: number, y: number) {
    return noise(x + phase, y) * .58 + noise(x * 2.7, y * 2.7 + phase) * .28 +
      noise(x * 6.5 + phase, y * 6.5) * .14;
  }
  function shade(x: number, y: number, ramp: readonly string[], value: number) {
    const dither = ((x + y) & 1) ? .18 : -.18;
    return ramp[max(0, min(ramp.length - 1, floor(value + .5 + dither)))];
  }
  function halo(x: number, y: number, r: number, color: string) {
    const light = c.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = light;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function sky(tint: Tint, width = 400, height = 180, horizon = false) {
    const ramp = palettes[tint];
    box(0, 0, width, height, '#0c0c19');
    // Two-pixel nebula bands match the coarser scale of the planet view.
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        const u = x / width - .5, v = y / height - .5;
        const cloud = field(x / 88, (y + x * .26) / 35);
        const density = cloud - abs(v + u * .64 + .09 * sin(u * 11)) * .8;
        if (density > .16) {
          const color = density > .59 ? '#504052' : density > .43 ? '#332c40' : '#1c1b2c';
          box(x, y, 2, 2, color);
          if (density > .36) box(x, y, 2, 2, ramp[3] + '42');
        }
      }
    }
    if (horizon) {
      const haze = c.createLinearGradient(0, 8, 0, height * .78);
      haze.addColorStop(0, ramp[1] + '00');
      haze.addColorStop(.64, ramp[3] + '96');
      haze.addColorStop(1, ramp[5]);
      c.fillStyle = haze;
      c.fillRect(0, 0, width, height);
    }
    for (let i = 0; i < width * height / 460; i++) {
      const x = floor(hash(i, phase) * width), y = floor(hash(i, phase + 1) * height);
      if (horizon && y > height * .53) continue;
      const size = i % 8 ? 1 : 2;
      if (i % 17 === 0) {
        halo(x, y, 9, ramp[5] + '59');
        box(x - 2, y, 5, 1, '#ffb08d');
        box(x, y - 2, 1, 5, '#ffb08d');
      }
      box(x, y, size, size, i % 17 === 0 ? '#fff6db' : i % 4 ? '#98869b' : '#cbe5ff');
    }
  }

  function globe(cx: number, cy: number, r: number, tint: Tint, luminous = false) {
    const ramp = palettes[tint];
    halo(cx, cy, r * 1.65, ramp[5] + '7a');
    halo(cx - r * .42, cy - r * .36, r * 1.14, ramp[6] + '9c');
    for (let y = -r; y <= r; y++) {
      const span = floor(sqrt(r * r - y * y));
      for (let x = -span; x <= span; x++) {
        const u = x / r, v = y / r, z = sqrt(max(0, 1 - u * u - v * v));
        const light = -.65 * u - .49 * v + .42 * z;
        const a = u * 2.6 + z, b = v * 3.2 + u * .56;
        const warp = field(a, b);
        const rock = field(a + warp * 1.5, b + warp * 2.4);
        const vein = abs(rock - .51);
        const fissure = max(0, 1 - vein * 15);
        const detail = 3.3 * (warp - .5) + 2.4 * (rock - .5) + (hash(x, y) - .5) * .56;
        const base = luminous ? 5.3 + .8 * light : 2.1 + 3.4 * light;
        const value = base + detail + fissure * (luminous ? 1.9 : 2.6) + (z < .28 ? 1.2 : 0);
        box(cx + x, cy + y, 1, 1, shade(x, y, ramp, value));
      }
    }
  }

  function mountain(y: number, ramp: string[], height: number, base = 180) {
    // Layer alternating, fractured slopes with scree below the illuminated crest.
    for (let x = 0; x < 400; x++) {
      const profile = (u: number) => field(u / 36, y * .21) * .6 + .4 * noise(u / 69, y);
      const n = profile(x);
      const top = floor(y + (.5 - n) * height + sin(x * .5) * .7);
      const face = (n - profile(x - 3)) * 12;
      box(x, top, 1, base - top, ramp[0]);
      for (let j = 0; j < min(base - top, 39); j++) {
        const strata = field((x + j * .6) / 7, (y + j) / 13);
        const strength = 1.3 + face + (strata - .5) * 4 - j / 12;
        const color = shade(x, j, ramp, strength + (j < 2 ? 1.15 : 0));
        box(x, top + j, 1, 1, color);
      }
    }
  }
  function mist(cy: number, tint: Tint, thickness: number) {
    const ramp = palettes[tint];
    for (let x = 0; x < 400; x++) {
      const drift = 11 * sin(x * .025 + cy) + 6 * cos(x * .042 + phase);
      for (let j = -thickness; j <= thickness; j++) {
        const y = floor(cy + drift + j);
        const n = field(x / 52, y / 16);
        const depth = n - abs(j / thickness) * .48;
        if (depth < .16) continue;
        const light = 1.2 + (n - .4) * 4 + j / thickness * 2 + (depth < .21 ? 1.6 : 0);
        box(x, y, 1, 1, shade(x, y, ramp, light));
      }
    }
  }
  return { sky, globe, shade, field, halo, mountain, mist };
}
