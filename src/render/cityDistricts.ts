import { districtStyle, type CivicStyle } from '../game/civicStyle';
import { civicBuildings } from './civic';
import type { CityPlan } from '../game/settlements';
import { goals } from '../society';
import { hash, noise } from './noise';
import { settlementArt } from './settlement';
import { pixelBrush } from './specimen';

const { sin, cos, PI, round } = Math;
type District = [x: number, y: number, radius: number];

// As city capacity returns, lights come back floor by floor. At zero
// damage the original district takes the place of the scaffold.
export function damagedBlock(c: CanvasRenderingContext2D, x: number, y: number, r: number, damage: number) {
  if (damage <= 0) return;
  const { box } = pixelBrush(c);
  const dark = '#090f26', steel = '#334260';
  const restored = 10 - Math.min(10, damage);
  const width = Math.max(4, Math.floor(2 * r / 5));
  for (let j = 0; j < 5; j++) {
    const u = x + (j - 2.5) * width;
    const h = 12 + Math.floor(hash(j, x) * 14) + restored;
    box(u, y - h, width, h, dark);
    box(u, y - h, 1, h, steel);
    for (let k = 0; k < width; k++) {
      const debris = 1 + Math.floor(hash(k, j + x) * 6);
      box(u + k, y - h - debris, 1, debris, '#43263a');
      box(u + k, y - h - debris, 1, 1, k % 3 ? '#995249' : '#ff965c');
    }
    for (let row = 1; row * 4 < h; row++) {
      box(u + 2, y - row * 4, width - 3, 1, row * 2 <= restored ? '#ffda91' : steel);
    }
  }
}

export function cityDistricts(
  c: CanvasRenderingContext2D,
  plan: CityPlan,
  terrainSeed: number,
  path: readonly number[],
  levels: readonly number[],
  damage = 0,
  civic?: CivicStyle,
) {
  const { site, style, seed, medium } = plan;
  const land = site === 'land',
    air = site === 'air',
    sea = site === 'water',
    mountain = site === 'mountain';
  const ice = medium === 'ice';
  const [science, unity, city, , energy] = levels;
  const { box, oval, dot } = pixelBrush(c);
  const { build, ledge, line, lamp, coral, shimmer } = settlementArt(c, plan, terrainSeed, 320, 260);
  const rand = (i: number) => hash(i, seed);
  const ink = '#14132e',
    light = sea ? '#98ffe7' : '#ffda80';
  const founding = path[3] === undefined,
    industrial = path[3] === 1,
    scattered = path[3] === 2 || civic === 'outposts';
  const scale = Math.min(1, 0.62 + city / 165) * (founding ? 0.76 : scattered ? 0.79 : 1);
  // These are the bases of the main districts, ordered from left to right.
  const layout: Record<CityPlan['site'], District[]> = {
    water: [
      [28, 189, 19],
      [81, 161, 21],
      [157, 168, 42],
      [234, 151, 22],
      [289, 184, 28],
    ],
    air: [
      [27, 159, 17],
      [86, 117, 22],
      [154, 151, 39],
      [229, 153, 23],
      [285, 114, 20],
    ],
    mountain: [
      [23, 164, 16],
      [74, 117, 21],
      [146, 180, 17],
      [224, 141, 35],
      [300, 106, 15],
    ],
    land: [
      [30, 180, 24],
      [89, 169, 20],
      [152, 161, 39],
      [220, 172, 24],
      [284, 185, 26],
    ],
  };
  const districts: District[] = layout[site].map(([x, y, r], i) => [
    x + round(rand(i) * 10) - 5,
    y + round(rand(i + 9) * 16) - 8,
    round((civic === 'outposts' ? Math.min(19, r) : r) * scale),
  ]);
  function rock(x: number, y: number, r: number) {
    // Layered rock pillars widen towards the gorge floor.
    for (let j = 0; j < 260 - y; j++) {
      const width = round(r + j * 0.08 + noise(j / 13, x) * 4);
      for (let i = -width; i <= width; i++) {
        const facet = noise((x + i + j * 0.07) / 8, j / 26) - (i / width) * 0.3 - j / 170;
        const shade =
          facet > 0.87
            ? '#dc8053'
            : facet > 0.61
              ? '#944454'
              : facet > 0.32
                ? '#603352'
                : facet > 0.05
                  ? '#382343'
                  : '#1a1832';
        box(x + i, y + j, 1, 1, j < 2 ? '#f2a35f' : shade);
      }
    }
    for (let j = 15; j < 218 - y; j += 20) {
      const u = x + sin(j + x) * r * 0.35;
      box(u - 9, y + j + 4, 20, 2, ink);
      for (let i = -1; i <= 1; i++) {
        oval(u + i * 6, y + j, 2, 4, ink);
        box(u + i * 6, y + j - 1, 1, 4, light);
      }
    }
  }
  // A continuous hillside joins the neighbourhoods in the valley.
  if (land) {
    for (let x = 0; x < 320; x++) {
      const top = round(157 + (x - 160) ** 2 / 925 + noise(x / 32, seed) * 8);
      box(x, top, 1, 260 - top, '#26303c');
      for (let y = top; y < 250; y++) {
        const patch = noise(x / 17, y / 6) + rand(y + x) * 0.26 - (y - top) / 140;
        const color =
          patch > 0.94
            ? '#94b963'
            : patch > 0.72
              ? '#458462'
              : patch > 0.46
                ? '#235456'
                : patch > 0.18
                  ? '#21364a'
                  : '#171832';
        box(x, y, 1, 1, color);
      }
    }
  }
  function platform(x: number, y: number, r: number, variant: number) {
    if (ice && (variant === 0 || variant === 2)) return;
    if (mountain) rock(x, y, r);
    else if (!land) ledge(x, y, r);
    else {
      oval(x, y + 6, r + 4, 10, '#193945');
      oval(x, y + 1, r + 2, 5, '#377560');
      oval(x, y, r, 2, '#91bd74');
    }
  }
  // An ice ceiling carries the hanging halls. Smaller floor buildings stay below them.
  const hanging = ice && (style === 0 || style === 2);
  if (hanging) for (const d of districts) d[1] -= 40;
  const routes: [District, District][] = [];
  if (!founding && (path.length >= 5 || !scattered)) {
    for (let i = 1; i < districts.length; i++) routes.push([districts[i - 1], districts[i]]);
    if (civic !== 'outposts' && (mountain || unity >= goals[1])) routes.push([districts[1], districts[3]]);
  }
  function crossing([a, b]: [District, District], t: number) {
    return a[1] + (b[1] - a[1]) * t + sin(t * PI) * (air ? 22 : sea ? -10 : 14);
  }
  for (const route of routes) {
    const [[x], [end]] = route;
    for (let i = x; i <= end; i++) {
      const y = crossing(route, (i - x) / (end - x));
      box(i, y, 1, 3, ink);
      box(i, y - 6, 1, 1, sea ? '#52c9ca' : '#ac654f');
      if (i % 6 === 0) box(i, y - 6, 1, 7, ink);
      if (i % 9 === 0 && (unity >= goals[1] || path.length >= 6)) box(i, y - 6, 2, 1, light);
    }
  }
  if (land) {
    const [x, y] = districts[2];
    for (let j = 0; j < 260 - y; j++) {
      const u = x + sin(j * 0.106) * j * 0.25,
        r = 3 + j / 9;
      box(u - r - 2, y + j, 2 * r + 5, 1, ink);
      box(u - r, y + j, 2 * r + 1, 1, j % 4 ? '#975353' : '#ed995b');
    }
  }
  // Keep the first settlements in place when the player expands the city.
  const centres = founding ? districts.slice(1, 4) : districts;
  for (const [i, [x, y, r]] of districts.entries()) {
    if (founding && (i === 0 || i === 4)) continue;
    const variant = districtStyle(civic, style, i);
    // Keep the new centre anchored, even where local houses hang from an ice shelf.
    const central = i === 2 && civic && civic !== 'network' && civic !== 'outposts';
    if (central && hanging) {
      for (const dx of [-r, r]) {
        box(x + dx - 1, 0, 3, y, ink);
        box(x + dx, 0, 1, y, '#549fbc');
      }
      oval(x, y, r + 5, 5, ink);
      box(x - r, y, 2 * r, 1, light);
    } else {
      platform(x, y, (central ? Math.max(r, founding ? 22 : 32) : r) + (air ? 3 : 6), variant);
    }
    if (!central) build(x, y, r, variant);
  }
  const pulse = civic && civicBuildings(c, civic, centres, (founding ? 63 : 76) * scale + 18, energy > 0);
  // Mist collects in the gaps below the bridges.
  const haze = c.createLinearGradient(0, 140, 0, 225);
  haze.addColorStop(0, '#00000000');
  haze.addColorStop(0.75, sea ? '#21a6ba42' : land ? '#8cd6782c' : '#ff996944');
  haze.addColorStop(1, '#0a0b2f99');
  c.fillStyle = haze;
  c.fillRect(0, 140, 320, 120);
  // New neighbourhoods extend along the seabed, lower terraces or a second flight level.
  const count = founding ? 0 : civic === 'outposts' ? 3 : 2 + Math.floor(city / 14) + (industrial ? 3 : 0);
  for (let i = 0; i < count; i++) {
    let x = 14 + ((i * 113) % 298);
    if (land && Math.abs(x - 155) < 27) x += x < 155 ? -26 : 26;
    const y = round((air ? 202 : 208) + rand(i + 63) * 13 - (mountain ? (i % 2) * 23 : 0));
    const r = 8 + round(rand(i + 17) * 6);
    const variant = ice ? (i % 2 ? 1 : 3) : industrial ? 1 : (style + (i % 3)) % 4;
    platform(x, y, r + 4, variant);
    const remaining = i === 1 ? damage : i === 2 ? damage - 10 : 0;
    if (remaining > 0) damagedBlock(c, x, y, r + 3, remaining);
    else build(x, y, r, variant);
  }
  if (sea) {
    for (let x = 0; x < 320; x++) {
      const y = 225 + noise(x / 24, seed) * 12 - (x - 160) ** 2 / 1320;
      box(x, y, 1, 260 - y, '#07152e');
      box(x, y, 1, 1 + rand(x) * 5, ice ? '#245788' : '#115267');
      if (x % 5 === 0) box(x, y, 3, 1, light);
    }
    if (!ice)
      for (const x of [6, 44, 104, 203, 265, 310]) {
        const base = 232 - (x - 160) ** 2 / 1320;
        if (plan.region !== 1) coral(x, base, 16 + rand(x) * 30);
        else
          for (let j = 0; j < 5; j++) {
            const height = 12 + rand(x + j) * 31;
            for (let k = 0; k < height; k++) {
              const u = x + j * 3 + sin(k / 6 + j) * 3;
              box(u, base - k, 3, 2, '#0f5358');
              box(u, base - k, 1, 1, '#54b791');
            }
          }
      }
  }
  // The observatory and power stations use the same local materials as the houses.
  if (science >= goals[0]) {
    const [x, y, r] = districts[1];
    const top = Math.max(53, y - r * 2 - 11);
    line(x, y - r, x, top, ink, 2);
    for (const width of [9, 5]) {
      oval(x, top, width, 6, light);
      oval(x, top, width - 1, 5, ink);
    }
    line(x, top, x + 12, top - 12, ink, 5);
    line(x, top, x + 12, top - 12, light, 2);
    line(x + 9, top - 14, x + 15, top - 8, ink, 2);
    lamp(x, top, 2);
  }
  const plants = [districts[0], districts[4]];
  if (path.length >= 7)
    for (const [x, y, r] of plants) {
      const u = x < 160 ? x + r : x - r;
      line(u, y, u, y - 32, ink, 2);
      if (path[6] === 1) {
        if (sea) {
          // Receiving petals gather light above the submerged power station.
          for (const side of [-1, 1]) {
            for (let j = 0; j < 15; j++) {
              const h = round(5 * sin((j * PI) / 15));
              const v = y - 31 - j * 0.62;
              box(u + side * j, v - h, 1, h + 2, ink);
              box(u + side * j, v - h, 1, h, j % 4 ? '#297997' : '#67d7cf');
              box(u + side * j, v - h, 1, 1, light);
            }
          }
          oval(u, y - 31, 5, 4, ink);
          lamp(u, y - 33, 2);
        } else {
          for (let j = 0; j < 10; j++) box(u - 10 + j / 2, y - 34 + j, 16, 1, j % 4 ? '#315e8a' : light);
        }
      } else if (path[6] === 2) {
        for (const dx of [-5, 0, 5]) {
          box(u + dx, y - 27, 4, 27, ink);
          box(u + dx, y - 28, 3, 14, '#f67a46');
        }
      }
    }
  if (path[7] === 0 || path[7] === 1) {
    for (const [x, y] of path[7] === 0 ? districts : [districts[2]]) {
      const r = path[7] === 0 ? 4 : 9;
      dot(x, y + 6, r + 1, ink);
      dot(x, y + 6, r, '#2f5268');
      for (let j = 0; j < energy / 25; j++) box(x - r / 2, y + 9 - j * 2, r, 1, light);
    }
  }
  return (t: number) => {
    pulse?.(t);
    shimmer(t, 0.25 + energy * 0.0075);
    if (path.length >= 5)
      for (const route of routes) {
        const [[a], [b]] = route;
        const progress = (t * 0.18 + rand(a)) % 1;
        const x = a + (b - a) * progress,
          y = crossing(route, progress) - 2;
        if (districts.some(([u, v, r]) => Math.abs(x - u) < r && y > v - r * 2)) continue;
        box(x - 2, y - 1, 5, 3, ink);
        box(x - 1, y - 1, 3, 1, path[5] === 2 ? '#96fffb' : light);
      }
    if (path[6] === 0)
      for (const [x, y, r] of plants) {
        const u = x < 160 ? x + r : x - r;
        for (let j = 0; j < 4; j++) {
          const a = t + (j * PI) / 2;
          line(u, y - 32, u + 13 * cos(a), y - 32 + 13 * sin(a), light, 2);
        }
        dot(u, y - 32, 2, ink);
      }
  };
}
