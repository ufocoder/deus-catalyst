import { horizonDust } from './defeatTerrain.ts';
import type { CivicStyle } from '../game/civicStyle';
import { civicBuildings } from './civic';
import { cityPlan, isHighTechCity } from '../game/settlements';
import { cityForeground, cityLayer, districtOutage, lightBuildings } from './cityDepth';
import { cityLandscape } from './cityLandscape';
import { cityDistricts, damagedBlock } from './cityDistricts';
import { scenery } from './scenery';
import { goals } from '../society';
import { drawDistricts } from './architecture';
import { drawIncident } from './incident';
import type { Incident } from '../society';
import type { System } from '../world';
import { pixelBrush } from './specimen';

export function cityscape(
  c: CanvasRenderingContext2D,
  w: System,
  path: number[],
  levels: readonly number[],
  biology: readonly number[],
  incident?: Incident,
  final = false,
  damage = 0,
  style?: CivicStyle,
) {
  const [science, unity, city, , energy] = levels;
  const { sin, cos, floor, PI } = Math;
  const { box, dot, oval } = pixelBrush(c);
  const plan = cityPlan(w, biology);
  const highTech = isHighTechCity(path);
  const gas = plan.site === 'air',
    sea = plan.site === 'water',
    ice = w.kind === 'icy';
  const seed = w.terrainSeed;
  const { halo, sky, globe } = scenery(c, seed);
  const rand = (n: number) => {
    const a = sin(n * 173.7 + seed) * 6237;
    return a - floor(a);
  };
  const dark = '#060f25',
    steel = '#234369',
    amber = '#ff965c',
    gold = '#ffda91',
    cyan = '#79edff';
  const sun = gas ? gold : ice ? cyan : '#ffad62';
  const surface = 207;
  function line(x: number, y: number, px: number, py: number, color: string, size = 1) {
    const n = Math.max(Math.abs(px - x), Math.abs(py - y), 1);
    for (let i = 0; i <= n; i++) box(x + ((px - x) * i) / n, y + ((py - y) * i) / n, size, size, color);
  }
  function sunset() {
    const sky = c.createLinearGradient(0, 0, 0, 185);
    const colors = ice
      ? ['#020816', '#06365a', '#178597', '#8ae1df']
      : gas
        ? ['#070822', '#452e69', '#b85274', '#ffb973']
        : ['#020614', '#102b59', '#7b5077', '#ff905a'];
    colors.forEach((v, i) => sky.addColorStop([0, 0.45, 0.72, 0.95][i], v));
    c.fillStyle = sky;
    c.fillRect(0, 0, 320, 260);
    for (let i = 0; i < 165; i++) {
      const x = rand(i) * 320,
        y = rand(i + 391) * 95;
      if (i % 27 === 0) {
        box(x - 1, y, 3, 1, steel);
        box(x, y - 1, 1, 3, steel);
      }
      box(x, y, 1, 1, i % 4 ? '#547199' : '#c0f1ff');
    }
    halo(218, 113, 115, ice ? '#4ea9e3a8' : '#ff793aa6');
    if (!ice) {
      for (let j = -38; j <= 38; j++) {
        const span = Math.round(Math.sqrt(38 ** 2 - j * j));
        if (j > 15 && j % 6 === 0) continue;
        box(
          218 - span,
          110 + j,
          span * 2 + 1,
          1,
          j < -13 ? '#fff5b4' : j < 5 ? gold : j < 23 ? sun : '#ff8148',
        );
      }
    }
  }
  function highTechHorizon() {
    if (final && incident) {
      const tint = ice
        ? 'glacier'
        : incident === 'war' || incident === 'grounded'
          ? 'ember'
          : gas
            ? 'violet'
            : 'sea';
      sky(tint, 320, 260, true);
      globe(213, 82, 53, tint, incident === 'war');
    } else {
      sunset();
    }
    if (ice) {
      for (let x = 0; x < 320; x++) {
        const h = 21 + 14 * sin(x * 0.047) + 9 * cos(x * 0.11) + rand(x) * 6;
        box(x, 0, 1, h, '#030e27');
        box(x, h, 1, 2 + rand(x) * 8, '#134d73');
      }
    }
    for (let i = 0; i < 32; i++) {
      const x = rand(i + 84) * 340 - 30,
        y = 62 + rand(i + 19) * 82;
      const shade = ice ? '#317997' : y < 92 ? '#323966' : '#ac5d78';
      for (let k = 0; k < 8; k++)
        box(x + rand(i * 15 + k) * 37, y + rand(k + i) * 5, 6 + rand(i + k) * 29, 1 + rand(i) * 2, shade);
      box(x + 18, y + 6, 25, 1, ice ? '#82d3de' : y < 92 ? '#73517a' : '#ffae79');
    }
    if (!final) {
      halo(218, 112, 82, ice ? '#66edff70' : '#ffbd558c');
      halo(220, 87, 49, ice ? '#8dfbff5e' : '#ffe4997d');
    }
    if (gas) return;
    // Layer ridges at different scales. Lit slopes face the setting star.
    for (let k = 0; k < 4; k++) {
      let f = 0;
      for (let x = 0; x < 320; x++) {
        const y =
          147 +
          k * 14 -
          (1 + cos(x * 0.021)) * (14 - k) -
          12 * sin(x * 0.074 + k + seed) -
          5 * cos(x * 0.17 + k) +
          sin(x * 0.5) * 2 +
          rand(x + k) * 3;
        box(
          x,
          y,
          1,
          95,
          (ice ? ['#33739b', '#205174', '#143355', '#091d39'] : ['#744369', '#433460', '#27294e', '#111d3a'])[
            k
          ],
        );
        if ((y - f) * (218 - x) > 0)
          box(x, y, 1, 1 + rand(x) * 7, ice ? '#68bbd4' : ['#de7976', '#865374', '#48416a', '#233960'][k]);
        f = y;
      }
    }
  }
  function building(x: number, base: number, h: number, b: number, i: number, far: boolean) {
    const y = base - h,
      mid = x + floor(b / 2);
    const body = far ? '#202545' : dark,
      side = far ? '#43416a' : '#122849';
    if (sea) dot(mid, y, b / 2, side);
    else if (i % 3 === 0) {
      box(x + 2, y - 5, b - 4, 6, side);
      box(mid, y - 12, 1, 9, body);
      box(mid, y - 13, 1, 1, amber);
    }
    box(x, y, b, h, body);
    box(x, y, b * 0.35, h, side);
    box(x, y, b, 1, steel);
    box(x + b - 1, y, 1, h * 0.69, x < 218 ? '#ae5c69' : '#32406a');
    for (let row = 4; row < h - 2; row += 4) {
      for (let col = 2; col < b - 1; col += 3) {
        const n = rand(i * 37 + col * 13 + row);
        if (n < 0.53 + energy * 0.004)
          box(
            x + col,
            y + row,
            i % 2 ? 1 : 2,
            1,
            n < 0.25 ? steel : i % 3 === 0 ? cyan : n > 0.56 ? gold : amber,
          );
      }
      if (!far && row % 16 === 0) box(x - 1, y + row + 1, b + 2, 2, body);
    }
    if (!far && b > 12) box(x + 3, y + 3, 1, h * 0.43, i % 2 ? cyan : amber);
  }
  function tower(x: number, y: number) {
    const height = surface - y;
    box(x - 1, y - 17, 2, 21, dark);
    for (let j = 0; j < height; j++) {
      const r = 3 + floor(10 * Math.pow(j / height, 2));
      box(x - r, y + j, 2 * r + 1, 1, dark);
      box(x - r, y + j, 2, 1, steel);
      if (j % 5 === 1) box(x - r + 2, y + j, r, 1, cyan);
      box(x + r - 1, y + j, 1, 1, amber);
    }
    for (const j of [9, 15, 37]) {
      oval(x, y + j, 10, 3, dark);
      box(x - 9, y + j - 1, 18, 1, cyan);
    }
    halo(x, y - 17, 10, '#72eeff99');
    dot(x, y - 17, 1, '#eaffff');
  }
  let animate: ((t: number) => void) | undefined;
  function skyline() {
    const sparse = style === 'outposts';
    for (let k = 0; k < 2; k++) {
      if (k === 1) halo(210, 144, 122, ice ? '#4cfaff61' : '#ff9b644d');
      const count = sparse ? 4 + floor(city * .09) : 8 + floor(city * 0.26);
      for (let i = 0; i < count; i++) {
        const x = floor(((i * 97 + k * 41) % 319) - 4),
          b = 7 + floor(rand(i + 42 * k) * 12);
        const h = 9 + floor((0.32 + rand(i + 31 * k) * 0.68) * (k ? 44 : 74) * Math.min(1, city / 57));
        building(x, k ? 205 : 189, sparse ? floor(h * .65) : h, b, i + k * 41, !k);
      }
    }
    if (science >= goals[0]) {
      for (const [x, y] of [
        [62, 123],
        [46, 138],
        [78, 143],
      ]) {
        box(x - 2, y, 5, 205 - y, dark);
        box(x, y, 1, 205 - y, steel);
        for (const r of [12, 8, 4]) {
          oval(x, y, r, r * 1.35, dark);
          oval(x, y, r - 1, r * 1.35 - 1, cyan);
          oval(x, y, r - 2, r * 1.35 - 2, dark);
        }
        dot(x, y, 2, gold);
      }
    }
    if (!sparse && style !== 'network' && unity >= goals[1]) {
      for (const x of [214, 281]) {
        box(x - 1, 98, 3, 106, dark);
        dot(x, 98, 2, amber);
      }
      for (let i = 0; i < 68; i++) {
        for (let j = 0; j < 6; j++) {
          const y = 100 + Math.sin((i * PI) / 67) * (24 + 4 * j) + sin(i * 0.18 + j) * 5;
          box(214 + i, y, 1, 1, j % 2 ? gold : '#f67482');
        }
      }
    }
    if (!sparse && style !== 'network' && path.length >= 6) {
      tower(84, 86);
      tower(266, 110);
    }
    if (sparse) {
      for (const x of [38, 101, 163, 230, 288]) building(x - 7, 205, 38 + floor(rand(x) * 21), 15, x, false);
    } else if (highTech) {
      oval(141, 176, 25, 19, steel);
      oval(141, 177, 23, 18, dark);
      for (let j = 0; j < 6; j++) oval(141, 174, 21 - j * 3, 15, j % 2 ? dark : '#287595');
      building(116, 204, 29, 51, 3, false);
    } else for (let i = 0; i < 3; i++) building(111 + i * 13, 204, 84 - i * 5, 12, 3 + i, false);
    drawDistricts(c, w, biology, sparse ? city * .32 : city);
    if (style) animate = civicBuildings(c, style, [[38,204,21],[100,204,28],[156,204,42],[230,204,30],[288,204,20]],
      Math.min(137, 95 + city * .55), energy > 0);
    if (path.length >= 5) {
      for (let x = 0; x < 320; x += 24) box(x, 185, 4, 22, steel);
      box(0, 184, 320, 5, dark);
      box(0, 184, 320, 1, '#5680a3');
      for (let x = 0; x < 320; x += 7) box(x, 186, 3, 1, amber);
    }
    if (path[7] !== undefined && path[7] !== 2)
      for (const x of path[7] === 0 ? [62, 144, 236] : [145]) {
        const r = path[7] === 1 ? 20 : 9;
        oval(x, 195, r, r, steel);
        oval(x, 196, r - 2, r - 2, dark);
        for (let i = 0; i < energy / 13; i++) box(x - r + 3, 201 - i * 3, r * 2 - 5, 1, cyan);
      }
    box(0, 204, 320, 5, dark);
    box(0, 206, 320, 1, steel);
    for (let i = 0; i < 90; i++) box(rand(i) * 320, 204, 1 + rand(i) * 4, 1, i % 3 ? amber : cyan);
  }
  function traffic(t: number, backdrop: HTMLCanvasElement) {
    if (path.length >= 6) {
      for (let i = 0; i < 182; i++) {
        const y = 69 + (i * 24) / 182 - 32 * sin((PI * i) / 182);
        if (i % 3 === 0) box(84 + i, y, 1, 1, '#486f96');
        if ((i + 2000 - floor(t * 32)) % 39 < 4) box(84 + i, y, 1, 1, path[5] === 1 ? gold : cyan);
      }
    }
    if (path.length >= 5) {
      const train = ((t * 25 + 50) % 370) - 48;
      for (let i = 0; i < 4; i++) {
        box(train + i * 12, 181, 11, 3, steel);
        box(train + i * 12 + 1, 181, 8, 1, cyan);
      }
    }
    if (path.length >= 7)
      for (const x of [38, 199, 296]) {
        if (path[6] === 0) {
          box(x - 1, 148, 3, 56, dark);
          box(x, 148, 1, 54, '#487399');
          for (let i = 0; i < 3; i++) {
            const a = t * 0.88 + (2 * PI * i) / 3;
            line(x, 148, x + cos(a) * 21, 148 + sin(a) * 21, '#96d4e5');
            line(x, 148, x + cos(a) * 10, 148 + sin(a) * 10, '#6194be', 2);
          }
          dot(x, 148, 2, dark);
          dot(x, 148, 1, gold);
        } else if (path[6] === 1) {
          box(x, 179, 2, 25, dark);
          for (let j = 0; j < 12; j++) box(x - 10 + j / 2, 174 + j, 19, 1, j % 4 ? '#215399' : cyan);
        } else
          for (let j = 0; j < 3; j++) {
            box(x + j * 5, 175, 4, 29, dark);
            box(x + j * 5, 177, 2, 19, amber);
          }
      }
    if (gas) {
      for (let j = 0; j < 15; j++) box(3 + j * 5, 208 + j, 314 - j * 10, 1, j % 5 === 0 ? steel : dark);
      for (let i = 0; i < 32; i++) dot(i * 11, 251 + sin(i + t * 0.4) * 7, 18 + rand(i) * 9, '#171932');
    } else if (sea) {
      box(0, 208, 320, 52, '#06162b');
      for (let i = 0; i < 160; i++) {
        const x = rand(i) * 320, y = 208 + rand(i + 82) * 52;
        box(x, y, 1 + rand(i + 23) * 7, 1, i % 9 ? '#112848' : '#327487');
      }
    } else if (w.water === 0) {
      box(0, 208, 320, 52, '#120f23');
      for (let i = 0; i < 52; i++) {
        for (const side of [-1, 1]) {
          box(160 + side * (12 + i * 1.6), 208 + i, 3, 1, steel);
          if ((i + floor(t * 8)) % 9 < 3) box(160 + side * (9 + i * 1.48), 208 + i, 2, 1, amber);
        }
        for (let j = 0; j < 4; j++) box(rand(i + j * 90) * 320, 208 + i, rand(i) * 21, 1, '#372034');
      }
    } else {
      box(0, 208, 320, 52, dark);
      for (let i = 0; i < 52; i++) {
        c.globalAlpha = 0.7 - i * 0.011;
        const shift = floor((sin(t * 2 + i * 0.7) + cos(i * 13 + t)) * (1 + i * 0.12));
        c.drawImage(backdrop, 0, 204 - floor(i * 1.35), 320, 1, shift, 208 + i, 320, 1);
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 170; i++)
        box(rand(i) * 320 + sin(t + i) * 2, 209 + rand(i + 82) * 50, 1 + (i % 6), 1, i % 9 ? steel : amber);
    }
  }

  const urban = highTech || (plan.site === 'land' && path[3] === 1);
  let ambient: ((t: number) => void) | undefined;
  if (highTech && !sea) highTechHorizon();
  else ambient = cityLandscape(c, plan);
  if (final && incident) {
    horizonDust(c, seed, 108, incident === 'war' ? '#ff764b' : ice || sea ? '#68d9f8' : '#c48ab7');
  }
  const skyLayer = cityLayer();
  skyLayer.drawImage(c.canvas, 0, 0);
  c.clearRect(0, 0, 320, 260);
  if (urban) {
    skyline();
    damagedBlock(c, 71, 204, 17, damage);
    damagedBlock(c, 240, 204, 17, damage - 10);
  } else {
    if (path[3] === 1) {
      // Workshops behind the local housing, scaled down to the distant bank.
      c.save();
      c.translate(0, plan.site === 'air' ? -20 : 6);
      drawDistricts(c, w, biology, city);
      c.restore();
    }
    animate = cityDistricts(c, plan, seed, path, levels, damage, style);
  }
  const cityLights = lightBuildings(c, sea, urban);
  const outage = incident === 'blackout' && !final ? districtOutage(c, cityLights, urban) : undefined;
  const foreground = cityForeground(c, plan, urban && !sea && !gas, ice, path.length >= 6);
  // Keep the reflection aligned with the towers as the distant horizon drifts.
  const background = skyLayer.canvas;
  const reflection = urban ? cityLayer() : undefined;
  if (reflection) {
    reflection.drawImage(background, 0, 0);
    reflection.drawImage(cityLights, 0, 0);
  }
  c.imageSmoothingEnabled = false;
  return (t: number) => {
    const shift = Math.round(sin(t * 0.14) * 3);
    c.drawImage(background, -3 - shift, 0, 326, 260);
    ambient?.(t);
    c.drawImage(cityLights, 0, 0);
    if (reflection) traffic(t, reflection.canvas);
    animate?.(t);
    foreground(t);
    if (!highTech && final && incident) box(0, 0, 320, 260, incident === 'war' ? '#a20e193d' : '#100d323d');
    outage?.(t);
    if (incident && !outage) drawIncident(c, w, incident, t, plan.site);
  };
}
