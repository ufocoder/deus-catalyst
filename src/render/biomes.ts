import type { SettlementPlan } from '../game/settlements';
import { pixelBrush } from './specimen';
import { hash, noise } from './noise';

const { sin, cos, round } = Math;
// A shared 260 × 180 landscape for the portrait, group and village.
export function biome(c: CanvasRenderingContext2D, { medium, region, seed, snowy }: SettlementPlan, detail = 1) {
  const { box, oval, dot } = pixelBrush(c);
  const unit = 1 / detail;
  function grain(x: number, y: number, color: string, w = unit, h = unit) {
    c.fillStyle = color;
    c.fillRect(round(x * detail) / detail, round(y * detail) / detail, w, h);
  }
  const rand = (n: number) => hash(n, seed);
  const hues = {
    land: ['#e36028', '#49b796', '#8141c6', '#c8355c'],
    air: ['#ff942c', '#442b9e', '#139791', '#6266dc'],
    ice: ['#5490ff', '#9738de', '#148999', '#1653a6'],
    water: ['#18aabc', '#1aa366', '#262155', '#833cb3'],
  };
  const haze = c.createLinearGradient(0, 0, 0, 170);
  haze.addColorStop(0, '#09092755');
  haze.addColorStop(0.6, snowy ? '#468aea99' : hues[medium][region] + '88');
  haze.addColorStop(1, '#080e28a8');
  c.fillStyle = haze;
  c.fillRect(0, 0, 260, 180);
  // Bake distant relief and fine lighting into the cached scenery, never the moving sprite.
  const sea = medium === 'water' || medium === 'ice';
  for (let x = 0; x < 260; x++) {
    const edge = Math.abs(x - 130) / 130;
    for (let k = 0; k < 3; k++) {
      const relief = noise(x / 39, seed + k) * 29 + noise(x / 8, k) * 8 + rand(x + k) * 2;
      const y = 116 + k * 19 - relief * (0.35 + edge);
      const shade = sea ? '#07204555' : medium === 'air' ? '#6d427538' : '#38204450';
      box(x, y, 1, 180 - y, shade);
      if (hash(x, k) > 0.32) box(x, y, 1, 1, sea ? '#66daec35' : '#ffd28b55');
    }
    if (medium === 'ice' && region === 1) {
      // Receding shelves of ice under the roof of the grotto.
      const ledge = 12 + 11 * edge ** 2 + 11 * noise(x / 28, seed) + 4 * noise(x / 8, 8);
      const lip = round(ledge + 4 * noise(x / 5, seed));
      box(x, 0, 1, lip, '#204887ae');
      box(x, ledge - 3, 1, 4, '#4788c5a6');
      box(x, lip, 1, 1, '#9deaff8c');
      box(x, 0, 1, ledge - 8 - 3 * noise(x / 12, 4), '#102c6f66');
    } else if (medium === 'ice') {
      const lip = 14 + 14 * noise(x / 17, seed) + 10 * noise(x / 4, 8);
      box(x, 0, 1, lip, '#245995bc');
      box(x, lip, 1, 2, '#9deaff96');
      box(x, lip - 6, 1, 5, '#67bcf560');
    }
  }
  for (let i = 0; i < 145; i++) {
    const x = rand(i + 900) * 260, y = rand(i + 700) * 133;
    if (sea) {
      if (i % 5 === 0) grain(x, y, '#9feaff60', 2 * unit);
      grain(x, y, '#baffff8a');
    } else if (y < 62) {
      grain(x, y, '#ffe4d17c');
    }
  }

  function vent(x: number, y: number, height: number) {
    const h = round(height);
    const lip = y - h;
    // The mineral plume spreads into eddies as it cools.
    for (let row = 0; row < 52 * detail; row++) {
      const j = row / detail;
      const width = 3 + j * 0.39;
      const axis = x + sin(j / 7 + x) * j * 0.19 + j * 0.12;
      for (let dx = -width; dx < width; dx += unit) {
        const density = noise((axis + dx) / 7, j / 9) + 0.32 * noise(dx / 3, j / 3);
        const a = (density - 0.24) * (1 - (dx / width) ** 2) * (1 - j / 52);
        if (a < 0.04) continue;
        c.globalAlpha = a * 0.8;
        grain(axis + dx, lip - j, j < 9 ? '#ffb172' : '#a2cfdf');
      }
    }
    c.globalAlpha = 1;
    const glow = c.createRadialGradient(x, lip, 0, x, lip, 15);
    glow.addColorStop(0, '#ff964db0');
    glow.addColorStop(1, '#ff683000');
    c.fillStyle = glow;
    c.fillRect(x - 15, lip - 15, 30, 30);
    for (let row = 0; row <= h * detail; row++) {
      const j = row / detail;
      const r = 3 + 13 * (j / h) ** 2 + noise(x, j / 4) * 3;
      const axis = x + (noise(j / 13, x) - 0.5) * 8 * Math.min(j / 12, 1);
      const left = round((axis - r - hash(x, j) * 2) * detail);
      const right = round((axis + r + hash(j, x) * 2) * detail);
      for (let col = left; col <= right; col++) {
        const u = col / detail;
        const facet = noise((u - axis) / 3, j / 11) + 0.23 * hash(u, j) - (u - axis) / (r * 3);
        const rock = facet > 1 ? '#57768d' : facet > 0.73 ? '#334e6b' : facet > 0.46 ? '#1b3353' : '#0b1936';
        const hot = j < 2 + hash(u, x) * 5 && facet > 0.37;
        grain(u, lip + j, hot ? j < 2 ? '#ffcb77' : '#bb654e' : rock);
      }
    }
    oval(x, lip, 5, 2, '#eb8d55');
    oval(x, lip, 3, 1, '#612f43');
    box(x - 2, lip + 1, 4, 1, '#ffea96');
    for (let k = 0; k < 18; k++) {
      const u = x + (rand(k + x) - 0.5) * 36, v = y - rand(k + y) * 7;
      oval(u, v, 3 + rand(k) * 3, 2, '#112541');
      box(u - 2, v - 2, 3, 1, '#49708c');
    }
  }

  function coral(x: number, y: number, angle: number, length: number, depth: number) {
    const shade = depth > 1 ? '#50325a' : '#b55277';
    for (let j = 0; j < length; j++) {
      x += sin(angle + sin(j / 4) * 0.24);
      y -= cos(angle);
      box(x - depth / 2, y, depth + 2, 2, shade);
      box(x - depth / 2, y, 1, 1, '#ff9c7d');
    }
    if (!depth) return dot(x, y, 1, '#ffdeb0');
    coral(x, y, angle - 0.49, length * 0.69, depth - 1);
    coral(x, y, angle + 0.56, length * 0.76, depth - 1);
  }
  // Faceted ice at the sides of the grotto. Short crystals face the
  // swimmer, with taller, dimmer ones receding towards the walls.
  function grotto(side: number) {
    for (let i = 0; i < 6; i++) {
      const id = 80 + side * (i + 1);
      const root = 130 + side * (107 - i * 7 + rand(id) * 5);
      const height = round(74 - i * 10 + 16 * rand(id + 19));
      const tilt = side * (rand(id + 32) * 17 - 8);
      const radius = 7 + rand(id + 12) * 6;
      const bevel = 10 + 9 * rand(id + 41);
      for (let j = 0; j < height; j++) {
        const u = j / height;
        const cap = Math.max(0, 1 - (height - j) / bevel);
        const x = root + tilt * u - side * cap * 4;
        const y = 131 - j;
        const width = radius * (1 - .27 * u) * (1 - cap);
        const left = round(x - width), right = round(x + width);
        const ridge = round(x + side * width * (.27 - cap));
        box(left, y, right - left + 1, 1, '#373774');
        box(left, y, ridge - left + 1, 1, '#7769b7');
        box(ridge, y, 1, 1, '#a69bde');
        if (cap > 0) box(left, y, right - left + 1, 1, '#9edcff50');
        box(left, y, 1, 1, cap > .3 ? '#c1e8ff' : '#9d9be0');
        if (hash(j, id) > .9) box(left + 1, y, ridge - left, 1, '#bce6ff4a');
        box(left, y, right - left + 1, 1, i < 3 ? '#1c296f99' : '#1c296f50');
      }
    }
  }
  for (const d of [-1, 1]) {
    if (medium === 'ice' && region === 1) {
      grotto(d);
      continue;
    }
    for (let i = 0; i < 8; i++) {
      const x = round(130 + d * (58 + rand(i + d * 10) * 68)),
        y = 126 + rand(i) * 19;
      const h = 32 + rand(i + d * 33) * 79;
      if (medium === 'land') {
        if (region === 1 || region === 2) {
          const forest = region === 1;
          const v = y - h;
          for (let j = 0; j < h; j++) box(x + sin(j * 0.08) * 3, y - j, 4, 1, '#241739');
          if (forest) {
            for (let j = 0; j < 24; j++) {
              const u = x + sin(j * 3.4) * 15, top = v + 9 * cos(j * 4);
              oval(u, top, 7, 5, j % 2 ? '#16414a' : '#286464');
              oval(u - 1, top - 3, 5, 2, '#418778');
              box(u - 2, top - 5, 3, 1, '#a2cf87');
            }
          } else {
            oval(x, v, 14, 9, '#b755a9');
            oval(x, v + 4, 16, 5, '#4d245c');
            oval(x, v + 4, 12, 2, '#ffad8b');
            for (let j = 0; j < 9; j++) {
              dot(x + j * 3 - 12, v - 3 + sin(j) * 2, 1, '#ffcacb');
              box(x + j * 3 - 12, v + 4, 1, 2 + rand(j) * 6, '#ffdca166');
            }
          }
        } else {
          for (let j = 0; j < h; j++) {
            const r = round((snowy ? 2 + 23 * (1 - j / h) : region === 3 ? 2 + 16 * (1 - j / h) : 12 + sin(j * 0.19) * 2) + rand(j) * 2);
            const u = x + 5 * noise(j / 16, x) + 2 * sin(j / 8);
            for (let k = -r; k <= r; k++) {
              const band = sin(j * 0.41 + k * 0.17 + x) + hash(k, j) * 0.5;
              const light = noise(k / 5, j / 18) - k / r * 0.42 + band * 0.18;
              if (snowy) {
                const snow = j / h + .14 * band + .18 * light > .85;
                box(u + k, y - j, 1, 1, snow ? (light > .55 ? '#d9f4ff' : '#81acde') :
                  light > .85 ? '#5872aa' : light > .36 ? '#354378' : '#181f4a');
              } else box(u + k, y - j, 1, 1, light > 1.1 ? '#ffa36e' : light > 0.8 ? '#c35b4f' :
                light > 0.52 ? '#883753' : light > 0.3 ? '#512448' : '#321c3f');
            }
          }
        }
      } else if (medium === 'air') {
        const v = 145 - h;
        if (region === 3) {
          for (let j = 0; j < 24; j++)
            box(x - 19 + j * 0.76, v + j, 38 - j * 1.52, 1, j % 5 ? '#392346' : '#623662');
          oval(x, v, 20, 5, '#247c80');
          oval(x, v - 2, 16, 3, '#77c49e');
          for (let k = -14; k < 15; k += 2) {
            const drop = rand(k + x);
            box(x + k, v + 2, 1, 13 * drop, '#54b1a58a');
            oval(x + k, v - 4, 3, 5 * drop + 1, '#397476');
            box(x + k, v - 5 - 5 * drop, 2, 1, '#d3ec9d');
          }
        } else if (region < 2) {
          // Uneven, sunlit cloud banks with a flatter, shadowed base.
          for (let k = -31; k <= 31; k++) {
            const profile = Math.sqrt(1 - (k / 31) ** 2);
            const top = round(profile * (5 + 15 * noise((x + k) / 11, v) + 3 * hash(k, x)));
            const bottom = round(profile * (3 + 5 * noise(k / 13, v)));
            box(x + k, v - top, 1, top + bottom, region ? '#302557c4' : '#db796998');
            box(x + k, v - top, 1, top * 0.63, region ? '#7964a9ab' : '#ffc386a6');
            box(x + k, v - top, 1, 1 + rand(x + k) * 2, region ? '#c6b7ef88' : '#ffefacbb');
          }
        }
      } else if (region === 2) {
        if (i < 3) vent(x, y, h * 0.66);
      } else if (medium === 'ice') {
        for (let j = 0; j < h; j++) {
          const r = (1 - j / h) * 11,
            u = x + d * j * 0.18;
          const v = region === 3 ? j : y - j;
          box(u - r, v, 2 * r, 1, '#164278');
          box(u - r, v, r * 0.75, 1, '#55b6da');
          box(u - r, v, 1, 1, '#d7faff');
          box(u - r * 0.25, v, r * (0.25 + 0.2 * sin(j / 12)), 1, '#9edcff61');
          if (hash(j, i) > 0.86) box(u - r, v, r, 1, '#c2f7ff6b');
        }
      } else if (region === 0) {
        coral(x, y, d * 0.18, h / 5, 3);
      } else if (region === 1) {
        for (let j = 0; j < h; j++) {
          const u = x + 6 * sin(j * 0.1 + i);
          box(u, y - j, 2, 2, '#11464b');
          if (j % 8 === 0) {
            const side = j % 16 ? 1 : -1;
            for (let k = 0; k < 10; k++) {
              const top = y - j - sin(k / 6) * 5;
              box(u + side * k, top, 1, 1 + sin(k / 3) * 4, side > 0 ? '#299283' : '#176958');
              box(u + side * k, top, 1, 1, '#7bcfa2');
            }
          }
        }
      }
    }
  }
  if (medium !== 'air' && !(medium === 'land' && region === 1)) {
    for (let col = 0; col < 260 * detail; col++) {
      const x = col / detail;
      const distance = Math.abs(x - 130);
      const y = 154 - Math.min(1, distance / 56) * 36 + 9 * noise(x / 14, seed) + rand(x) * 3 * unit + (1 - unit) * 3 * noise(x / 2, seed);
      grain(x, y, snowy ? '#182044' : sea ? '#0b203d' : '#281934', unit, 180 - y);
      for (let row = 0; row < 22 * detail; row++) {
        const j = row / detail;
        const grit = noise(x / 5, j / 3) + hash(x, j) * 0.45 - j / 26;
        if (snowy) {
          if (j < 4 + 8 * grit) grain(x, y + j, j < 1 + 4 * grit ? '#9cc9ef' : '#4865a4');
          continue;
        }
        if (grit > 0.57) grain(x, y + j, sea ? '#23516b' : '#633449');
        if (grit > 0.93) grain(x, y + j, sea ? '#5289a1' : '#c57562');
      }
    }
  }
  if (medium === 'water' && region === 3) {
    for (let x = 0; x < 260; x++) {
      for (let y = 0; y < 150; y++) {
        const ripple = noise(x / 28, y / 12 + seed) + 0.18 * noise(x / 9, y / 6);
        const edge = Math.abs(ripple - 0.6);
        if (edge < 0.07) box(x, y, 1, 1, edge < 0.018 ? '#8efaff40' : '#74dfff15');
      }
    }
  }
  if (medium === 'air' && region === 2)
    for (let x = 0; x < 260; x++) {
      const y = 43 + 16 * sin(x * 0.034) + 9 * sin(x * 0.081);
      const height = 18 + round(noise(x / 12, seed) * 38);
      for (let j = 0; j < height; j++) {
        c.globalAlpha = (1 - j / height) * (0.4 + 0.6 * rand(x));
        box(x, y - j, 1, 1, j < 3 ? '#b8ffdc' : j < 16 ? '#3fffbe' : '#5cffcc70');
      }
      c.globalAlpha = 1;
    }
  if (medium === 'air' && region === 1)
    for (const x of [62, 202]) {
      let u = x;
      for (let j = 0; j < 57; j++) {
        u += rand(x + j) * 3 - 1.6;
        box(u, 49 + j, 2, 1, '#d1cdff');
        if (j === 23) u += 4;
      }
    }
  if (medium === 'land' && region === 1)
    for (let j = 0; j < 76; j++) {
      box(0, 104 + j, 260, 1, j < 24 ? '#266675' : '#194759');
      for (let k = 0; k < 12; k++) {
        const x = hash(j, k) * 260;
        box(x, 104 + j, 2 + hash(k, j) * 13, 1, k % 3 ? '#153a514a' : '#9fe2c36e');
      }
    }
}

const layers = new WeakMap<CanvasRenderingContext2D, { key: string; canvas: HTMLCanvasElement }>();
export function drawBiome(c: CanvasRenderingContext2D, plan: SettlementPlan, detail = 1) {
  const key = [plan.medium, plan.region, plan.seed, plan.snowy, detail].join('/');
  let layer = layers.get(c);
  if (layer?.key !== key) {
    const canvas = document.createElement('canvas');
    canvas.width = 260 * detail;
    canvas.height = 180 * detail;
    const context = canvas.getContext('2d')!;
    context.scale(detail, detail);
    biome(context, plan, detail);
    layer = { key, canvas };
    layers.set(c, layer);
  }
  c.drawImage(layer.canvas, 0, 0, c.canvas.width / detail, c.canvas.height / detail);
}
