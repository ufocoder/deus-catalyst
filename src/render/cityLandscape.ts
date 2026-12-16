import type { CityPlan } from '../game/settlements';
import { drawBiome } from './biomes';
import { hash, noise } from './noise';
import { scenery } from './scenery';
import { pixelBrush } from './specimen';

const { sin, cos, floor, abs, max, round } = Math;

// Quantise cloud density and light separately to keep the illuminated edges narrow.
function clouds(c: CanvasRenderingContext2D, seed: number, base: number, depth: number, ramp: string[]) {
  const { field, shade } = scenery(c, seed);
  const { box } = pixelBrush(c);
  for (let x = 0; x < 320; x++) {
    const crest = base - depth * (field(x / 54, base) + 0.2 * cos(x / 49));
    for (let y = floor(crest - depth * 0.5); y < base + depth; y++) {
      const grain = field(x / 22, y / 12);
      const density = (y - crest) / depth + (grain - 0.5) * 0.82;
      if (density < 0) continue;
      const light = 3.8 - density * 5 + (grain - 0.5) * 2 - abs(x - 180) / 140;
      box(x, y, 1, 1, shade(x, y, ramp, density < 0.055 ? 4 : light));
    }
  }
}

export function cityLandscape(c: CanvasRenderingContext2D, plan: CityPlan) {
  const { medium, seed, region, site } = plan;
  const ice = medium === 'ice',
    sea = site === 'water',
    air = site === 'air',
    peaks = site === 'mountain';
  const { box, oval, dot } = pixelBrush(c);
  const { halo, globe, sky, mountain, field, shade } = scenery(c, seed);
  const rand = (i: number) => hash(i, seed);
  c.imageSmoothingEnabled = false;
  const horizon = c.createLinearGradient(0, 0, 0, 205);
  if (sea) {
    const light = ice ? '#a9efff' : ['#7fffe8', '#9fffc9', '#7376cc', '#bea8ff'][region];
    horizon.addColorStop(0, ice ? '#103b70' : '#062b51');
    horizon.addColorStop(0.35, ice ? '#2460a3' : ['#0786a1', '#077061', '#282459', '#403790'][region]);
    horizon.addColorStop(1, '#040d27');
    c.fillStyle = horizon;
    c.fillRect(0, 0, 320, 260);
    halo(197, 15, 151, light + 'dc');
    halo(182, 38, 72, '#efffff94');
    // Light refracts at the surface and scatters with depth.
    for (let x = 0; x < 320; x++) {
      for (let y = 0; y < 46; y++) {
        const swell = field((x + y * 0.8) / 42, y / 6);
        const ridge = abs(swell - 0.56);
        const value = max(0, 1 - abs(x - 196) / 185 - y / 78);
        if (ridge > 0.16 || !value) continue;
        c.globalAlpha = value * (ridge < 0.026 ? 0.91 : 0.36);
        box(x, y, 1, 1, ridge < 0.06 ? '#ffffff' : light);
      }
    }
    for (let i = 0; i < 32; i++) {
      const x = 113 + rand(i) * 157;
      const dx = (x - 232) * 0.0075;
      const width = 1 + rand(i + 21) ** 3 * 14;
      for (let y = 0; y < 188; y++) {
        c.globalAlpha = (1 - y / 188) ** 1.65 * (width > 5 ? 0.17 : 0.26);
        box(x + y * dx, y, width * (1 + y / 112), 1, light);
      }
    }
    c.globalAlpha = 1;
    mountain(140, ['#0c294d', '#13506d', '#22738e', '#55bab7'], 92, 260);
  } else {
    const tint = air
      ? region === 2
        ? 'sea'
        : 'violet'
      : (['ember', 'sea', 'violet', 'glacier'] as const)[region];
    sky(tint, 320, 260);
    const warm = region === 0;
    const glow = warm ? '#ff7c37' : tint === 'sea' ? '#38e4cc' : '#d674d7';
    const rim = warm ? '#ffdc85' : tint === 'sea' ? '#f2e89b' : '#ffae8b';
    horizon.addColorStop(0, '#08153211');
    horizon.addColorStop(0.24, warm ? '#65266366' : '#19397573');
    horizon.addColorStop(0.54, glow + 'ee');
    horizon.addColorStop(0.72, rim);
    horizon.addColorStop(1, '#172643');
    c.fillStyle = horizon;
    c.fillRect(0, 0, 320, 260);
    const x = (peaks ? 149 : 183) + floor(rand(81) * 25) - 12;
    const y = peaks ? 85 : 79;
    halo(x, y, 129, glow + 'c0');
    if (warm) {
      halo(x, y, 78, '#ffb647dc');
      dot(x, y, 39, '#ffbc63');
      dot(x, y - 1, 38, '#fff2a1');
      halo(x, y - 14, 55, '#ffffeabb');
    } else {
      globe(x, y, air ? 44 : 52, region === 3 ? 'violet' : 'glacier');
      halo(x - 28, y - 25, 51, '#aafffe80');
    }
    // Backlit clouds thin out over the bright part of the horizon.
    for (let i = 0; i < 20; i++) {
      const u = round(rand(i) * 368 - 24),
        v = round(28 + rand(i + 82) * 84);
      for (let j = -36; j <= 36; j++) {
        const h = round((field((j + u) / 20, v) - abs(j) / 44) * 9);
        if (h <= 0) continue;
        box(u + j, v - h, 1, h, warm ? '#793864a6' : '#42346785');
        box(u + j, v, 1, 1, rim + 'ac');
      }
    }
    if (!air) {
      const far = peaks
        ? ['#663450', '#aa4b55', '#eb795b', '#ffcf85']
        : ['#283856', '#395771', '#54978c', '#d4e5ac'];
      mountain(peaks ? 100 : 115, far, peaks ? 111 : 66);
      halo(x, 122, 107, rim + '8f');
      mountain(
        140,
        peaks ? ['#241933', '#562544', '#9b4a57', '#ff9761'] : ['#101f3c', '#173753', '#286564', '#6ab596'],
        91,
        260,
      );
    }
    halo(x, 109, 72, rim + 'a1');
  }
  // Retain the region of the first settlement, softened by distance.
  c.globalAlpha = sea ? 0.74 : air ? 0.64 : 0.72;
  drawBiome(c, plan);
  c.globalAlpha = 1;
  if (air) {
    box(0, 191, 320, 69, '#1c1738');
    clouds(c, seed, 188, 47, ['#503061', '#825080', '#cf768d', '#ffae84', '#ffdfa0']);
    clouds(c, seed + 7, 221, 42, ['#171934', '#332750', '#694075', '#af6184', '#ffb18e']);
  } else if (ice) {
    for (let x = 0; x < 320; x++) {
      const depth = 14 + (abs(x - 185) / 170) ** 2 * 45 + noise(x / 20, seed) * 18;
      for (let y = 0; y < depth; y++) {
        const level = field((x + y * 0.38) / 10, y / 30) * 3 + (2 * y) / depth - 1.6;
        box(x, y, 1, 1, shade(x, y, ['#071534', '#143363', '#245f95', '#429fcd', '#adffff'], level));
      }
      box(x, depth, 1, rand(x) * 6, '#a4ffffa6');
    }
  }
  if (sea) halo(168, 55, 105, ice ? '#78d8ff88' : '#8cfff870');
  return (t: number) => {
    if (sea) {
      // Fish travel behind the buildings, with smaller, slower shoals in the distance.
      for (let i = 0; i < 19; i++) {
        const far = i > 11;
        const x = ((t * (far ? 6 : 13) + (far ? 72 : 194) + rand(i) * 72) % 400) - 40;
        const y = (far ? 116 : 78) + 24 * rand(i + 8) + sin(i + t * 1.6) * 2 + 8 * sin(x / 60);
        const color = far ? '#092b545d' : '#082446bb';
        oval(x, y, far ? 2 : 3, 1, color);
        box(x - (far ? 3 : 4), y - 1, 1, 2 + sin(t * 5 + i), color);
        box(x + 2, y, 1, 1, '#87f4e4');
      }
    } else {
      // A flock crosses the valley in a loose V.
      for (let i = 0; i < 8; i++) {
        const x = ((t * 8 + 137) % 414) - 45 + i * 7;
        const y = 65 + sin(x / 58) * 8 - abs(i - 4) * 3 + rand(i) * 6;
        const wing = round(sin(t * 4.2 + i) * 1.5);
        box(x, y, 2, 1, '#241532');
        for (const d of [-1, 1]) box(x + d * 2, y + wing, 2, 1, '#241532');
      }
    }
  };
}
