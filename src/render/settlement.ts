import { settlementPlan, type SettlementPlan } from '../game/settlements';
import { biome } from './biomes';
import type { World } from '../world';
import { pixelBrush } from './specimen';
import { scenery } from './scenery';
import { hash } from './noise';

const { sin, cos, abs, round, sqrt, PI } = Math;
const gold = '#ffc369',
  pearl = '#fff7c0',
  dark = '#14132e';

// Render the relief and architecture once. Only lights and particles change per frame.
export function settlement(
  c: CanvasRenderingContext2D,
  w: World,
  biology: readonly number[],
  stage: number,
  separate = false,
) {
  return villageScene(c, settlementPlan(w, biology), w.terrainSeed, stage, separate);
}

export function villageScene(c: CanvasRenderingContext2D, plan: SettlementPlan, seed: number, stage: number, separate = false) {
  const { medium, style, region } = plan;
  const ice = medium === 'ice', sea = ice || medium === 'water', air = medium === 'air';
  const { box, oval } = pixelBrush(c);
  const rand = (n: number) => hash(n, plan.seed);
  const { ledge, build, coral, shimmer } = settlementArt(c, plan, seed, 400, 180);
  c.save();
  c.translate(70, 0);
  biome(c, plan);
  c.restore();
  const homes = separate
    ? [
        [105, 110, 18],
        [295, 110, 18],
      ]
    : [
        [200, 91, 23],
        [150, 106, 16],
        [250, 104, 17],
        [114, 111, 12],
        [283, 112, 12],
        [177, 118, 11],
        [228, 117, 11],
      ].slice(0, stage >= 10 ? 7 : stage >= 9 ? 5 : 3);
  if (!separate) {
    for (const [x, y] of homes.slice(1, 5)) {
      const start = x < 130 ? 150 : x > 270 ? 250 : 200;
      const h = start === 200 ? 87 : 100;
      for (let j = 0; j <= 60; j++) {
        const u = j / 60,
          px = start + (x - start) * u,
          py = h + (y - 4 - h) * u + sin(u * PI) * 10;
        box(px, py, 1, 2, dark);
        box(px, py - 4, 1, 1, sea ? '#85ffdf' : '#ffc493');
        if (j % 8 === 0) box(px, py - 4, 1, 5, dark);
      }
    }
  }
  for (const [x, y, r] of homes) {
    // Smaller outbuildings share local materials but can serve a different purpose.
    const variant = r <= 12 && rand(x) > 0.42 ? (style + 1 + Math.floor(rand(x + 91) * 3)) % 4 : style;
    if (!air && (!ice || variant === 1 || variant === 3)) ledge(x, y, r + 7);
    build(x, y, r, variant);
  }
  if (!separate) {
    ledge(200, 137, 93);
    if (air)
      for (let i = 0; i < 32; i++) {
        const x = 126 + rand(i) * 148;
        const r = rand(i + 22) * 6 + 2;
        oval(x, 144 + r, r, r, '#6f3a64');
        oval(x - 1, 143 + r, r * 0.8, r * 0.65, '#c96177');
      }
    if (sea && !ice && region === 0)
      for (const d of [-1, 1])
        for (let i = 0; i < 5; i++) coral(200 + d * (63 + rand(i + d) * 34), 138 + i * 3, 20 + rand(i) * 38);
    if (!sea && !air)
      for (let j = 0; j < 21; j++) {
        const x = 200 + sin(j * 0.37) * 5;
        box(x - 5 - j * 0.33, 97 + j * 2, 10 + j * 0.66, 2, '#743b4c');
        box(x - 5 - j * 0.33, 97 + j * 2, 10 + j * 0.66, 1, '#f8ab75');
      }
  }
  return (t: number) => {
    shimmer(t);
    if (sea)
      for (let i = 0; i < 19; i++) {
        const [x, y] = homes[i % homes.length];
        const v = (i * 17 + t * 7) % 73;
        const u = x + sin(t + i) * 3 + rand(i) * 12;
        oval(u, y - v - 10, 1, 1, '#bdfbff55');
        box(u, y - v - 11, 1, 1, '#fff');
      }
  };
}

// Villages and cities share building materials, architecture and window lights.
export function settlementArt(
  c: CanvasRenderingContext2D,
  plan: SettlementPlan,
  terrainSeed: number,
  width: number,
  height: number,
) {
  const { medium, seed } = plan;
  const ice = medium === 'ice', sea = ice || medium === 'water', air = medium === 'air';
  const { dot, oval, box } = pixelBrush(c);
  const { halo, shade, field } = scenery(c, terrainSeed);
  const rand = (n: number) => hash(n, seed);
  const lights: number[][] = [];
  const cliff = ice
    ? ['#102453', '#195487', '#3e94bb', '#85edfa', '#e7ffff']
    : sea
      ? ['#0c1830', '#123859', '#15647a', '#35b6b0', '#96f7d8']
      : ['#1b1330', '#412343', '#774050', '#bf685a', '#f7a16b'];
  const shell = ice
    ? ['#162759', '#304e97', '#529ddb', '#93e8ff', '#ecfeff']
    : ['#35234d', '#814764', '#ce7075', '#ffaa82', '#ffe3aa'];
  function line(x: number, y: number, u: number, v: number, color: string, size = 1) {
    const n = Math.max(1, Math.ceil(Math.max(abs(u - x), abs(v - y))));
    for (let i = 0; i <= n; i++) box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, size, size, color);
  }
  function lamp(x: number, y: number, r: number) {
    oval(x, y, r + 1, r + 1, dark);
    oval(x, y, r, r, gold);
    oval(x, y, r * 0.6, r * 0.7, pearl);
    halo(x, y, 5 * r, '#ff912a86');
    lights.push([x, y, r]);
  }
  function ledge(x: number, y: number, r: number, bottom = height) {
    for (let i = -r; i <= r; i++) {
      const edge = abs(i / r);
      const top = round(y + edge ** 5 * 6 + rand(i + x) * 2);
      const depth = air ? round(4 + 10 * (1 - edge ** 2)) : bottom - top;
      for (let j = 0; j < depth; j++) {
        const n = field((x + i + j * 0.35) / 10, (y + j) / 13);
        box(x + i, top + j, 1, 1, shade(i, j, cliff, n * 4.5 - j / 11 + (j < 2 ? 1.6 : 0)));
      }
    }
  }
  function coral(x: number, y: number, h: number) {
    const tone = rand(x) > 0.5 ? ['#742650', '#ef5772', '#ffbc82'] : ['#0e626e', '#21c2b9', '#baffde'];
    for (let i = 0; i < 8; i++) {
      const a = (i - 3.5) * 0.24,
        l = h * (0.48 + rand(i + x) * 0.54);
      const u = x + sin(a) * l * 0.65,
        v = y - cos(a) * l;
      for (let j = 0; j < l; j++) {
        const k = j / l;
        const dx = x + (u - x) * k * k + sin(k * 5 + i) * 1.5;
        box(dx - 1, y + (v - y) * k, 3, 2, tone[0]);
        box(dx - 1, y + (v - y) * k, 1, 2, tone[1]);
      }
      oval(u, v, 2, 1, tone[2]);
      box(u - 1, v, 2, 1, tone[0]);
    }
  }
  function reef(x: number, y: number, r: number) {
    const cy = y - r * 0.8;
    const mirror = x > width / 2;
    c.save();
    if (mirror) {
      c.translate(Math.round(x * 2), 0);
      c.scale(-1, 1);
    }
    const start = lights.length;
    // Ribbed spiral shell with a luminous mouth, smaller apertures and a mineral rim.
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        const d = Math.hypot(i, j) / r;
        if (d > 1) continue;
        const a = Math.atan2(j, i);
        const rib = cos(21 * a - d * 7);
        const z = sqrt(1 - d * d);
        const b = 1.1 + z * 2 - (i + j) / r + rib * 0.52 + rand(i + j * r) * 0.42;
        box(x + i, cy + j, 1, 1, shade(i, j, shell, d > 0.94 ? b - 1 : b));
      }
    for (let k = 0; k < 200; k++) {
      const a = k * 0.058,
        rad = r * 0.047 * Math.exp(a * 0.25);
      const u = x + cos(a) * rad,
        v = cy + sin(a) * rad;
      box(u, v, 2, 2, shell[0]);
      box(u, v - 1, 1, 1, shell[4]);
    }
    const door = x + r * 0.52;
    oval(door, y - r * 0.25, r * 0.51, r * 0.54, shell[3]);
    oval(door, y - r * 0.25, r * 0.4, r * 0.47, shell[0]);
    lamp(door, y - r * 0.24, r * 0.23);
    for (let i = 0; i < 3; i++)
      lamp(x - r * 0.68 + i * r * 0.28, y - r * 0.46 + i * 2, Math.max(1, r * 0.075));
    for (let i = 0; i < 3; i++) oval(door, y + i * 2, r * 0.46 + i * 2, 1, i % 2 ? shell[0] : shell[3]);
    c.restore();
    if (mirror) for (let i = start; i < lights.length; i++) lights[i][0] = x * 2 - lights[i][0];
  }
  function cavern(x: number, y: number, r: number) {
    const height = round(2 * r + 12);
    for (let i = -r; i <= r; i++) {
      const bottom = round(y - (i / r) ** 2 * r * 0.6 + rand(x + i) * 4);
      for (let j = 0; j < bottom; j++) {
        const face = field((x + i + j * 0.1) / 13, j / 22);
        const spread = 1 + Math.max(0, bottom - j - 14) / 60;
        const dx = i * spread + sin(j * 0.1 + x) * 1.6;
        box(
          x + dx,
          j,
          Math.ceil(spread),
          1,
          shade(i, j, shell, face * 3.3 - i / r + (j > bottom - 3 ? 2 : 0)),
        );
      }
      if (i % 4 === 0)
        for (let k = 0; k < rand(i) * 12; k++) box(x + i, bottom - 1 + k, 2 - k * 0.17, 1, '#a8eeff');
    }
    for (let j = 0; j < (r > 18 ? 2 : 1); j++) {
      const v = y - 8 - j * height * 0.25;
      oval(x, v, r * 0.87, 7, '#28518b');
      oval(x, v, r * 0.73, 6, '#112554');
      for (let i = -1; i <= 1; i++) lamp(x + i * r * 0.44, v, Math.min(3, r * 0.16));
      box(x - r, v + 5, 2 * r, 2, '#affaff');
      box(x - r, v + 7, 2 * r, 2, '#3577bd');
    }
  }
  function lodge(x: number, y: number, r: number) {
    const roof =
      rand(45) > 0.5
        ? ['#151533', '#26355a', '#247278', '#66bab0', '#ffde9a']
        : ['#261531', '#632344', '#b34346', '#ec7450', '#ffd17a'];
    const tiers = r > 18 ? 2 : 1;
    for (let j = 0; j < tiers; j++) {
      const v = y - j * 18,
        s = round(r * (1 - 0.28 * j));
      box(x - s * 0.72, v - 14, s * 1.44, 15, dark);
      for (let i = -s * 0.6; i <= s * 0.6; i += 4) {
        box(x + i, v - 9, 3, 8, '#d5683b');
        box(x + i, v - 8, 2, 6, gold);
      }
      box(x - s * 0.7, v - 5, s * 1.4, 1, '#93422e');
      for (let i = -s; i <= s; i++) {
        const d = abs(i / s),
          h = round(s * 0.84 * (1 - d) ** 2 + 4 * d ** 6);
        for (let k = 0; k <= h + 3; k++)
          box(
            x + i,
            v - 11 - k,
            1,
            1,
            shade(i, k, roof, k === h + 3 ? 4 : k < 2 ? 0 : 1.9 + cos(i * 0.9) * 0.6 - i / s),
          );
      }
      for (const d of [-1, 1]) lamp(x + d * (s - 2), v - 10, 1.4);
      if (j === tiers - 1) {
        const top = v - 13 - s * 0.84;
        box(x - 1, top - 6, 2, 9, dark);
        dot(x, top - 6, 2, gold);
      }
    }
    for (let j = 0; j < 4; j++) box(x - 5 - j, y + j * 2, 11 + 2 * j, 2, j % 2 ? '#cc795a' : '#5d3441');
  }
  function nest(x: number, y: number, r: number) {
    const cy = y - 1.72 * r;
    const fabric = ['#401f50', '#8b3966', '#e66363', '#ffb15e', '#fff1ac'];
    for (let i = -r; i <= r; i++) {
      const span = round(r * sqrt(1 - (i / r) ** 2) * (1 - (i / r) * 0.24));
      for (let j = -span; j <= span; j++) {
        const u = j / (span || 1);
        box(x + j, cy + i, 1, 1, shade(j, i, fabric, 2.4 - u - i / r + cos(u * 13) * 0.75));
      }
    }
    for (let k = -2; k <= 2; k++) {
      const u = x + k * r * 0.27;
      for (let j = 0; j < r * 0.76; j++)
        box(u + sin(j * 0.4 + k) * j * 0.23, y + j, 1, 1, k % 2 ? '#bd5d70' : '#783960');
    }
    for (let j = -2; j <= 2; j++) line(x + j * r * 0.44, cy + r * 0.32, x + j * r * 0.25, y - 3, dark);
    for (let k = 0; k < 7; k++) oval(x, y - 6 + k, r * 0.67 - k * 0.65, 1, k % 2 ? '#562341' : '#e27c56');
    lamp(x, y - 6, r * 0.15);
    for (const d of [-1, 1]) lamp(x + d * r * 0.46, y - 6, 1);
  }
  function dome(x: number, y: number, r: number) {
    const glass = ice
      ? ['#172452', '#275b99', '#589bdf', '#89ddff', '#efffff']
      : ['#211c48', '#473975', '#926fc4', '#ed9baa', '#fff2c6'];
    for (let i = -r; i <= r; i++) {
      const u = i / r;
      const h = round(sqrt(1 - u * u) * r);
      for (let j = 0; j <= h; j++) {
        const level = 1.5 + (j / r) * 1.6 - u + cos(10 * u) * 0.4;
        box(x + i, y - j, 1, 1, shade(i, j, glass, j === h ? 4 : level));
      }
    }
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j <= r; j++) box(x + i * 0.46 * sqrt(r * r - j * j), y - j, 1, 1, '#153666aa');
    for (let j = 0; j < 3; j++) box(x - r - 1, y - j * 2, r * 2 + 3, 2, j % 2 ? glass[2] : glass[0]);
    for (const d of [-1, 0, 1]) lamp(x + d * r * 0.53, y - r * 0.36, d ? r * 0.095 : r * 0.18);
    if (r > 18) {
      for (const d of [-1, 1]) {
        oval(x + d * r * 0.89, y - 3, 6, 6, glass[2]);
        lamp(x + d * r * 0.89, y - 3, 2);
      }
      dot(x, y - r, 3, glass[4]);
    }
  }
  function spires(x: number, y: number, r: number) {
    const stone = ice
      ? shell
      : sea
        ? ['#54204b', '#a2315b', '#de5664', '#ff896e', '#ffdc99']
        : ['#371929', '#8b3748', '#cb6747', '#f7a460', '#ffe296'];
    for (const d of [0, -1, 1]) {
      const u = x + d * r * 0.65,
        h = round(r * (d ? 1.12 + rand(u) * 0.42 : 2.16)),
        width = r * (d ? 0.36 : 0.52);
      for (let j = 0; j < h; j++) {
        const f = j / h;
        const span = round(width * (ice ? 1 - f ** 3 : sea ? 0.88 + 0.14 * sin(f * 6 + u) : 1 - f * 0.37));
        for (let i = -span; i <= span; i++) {
          const level = 2 - (i / (span || 1)) * 1.6 + rand(i + u + j) * 0.5;
          box(u + i, y - j, 1, 1, shade(i, j, stone, level));
        }
        if (!ice && j % 10 === 0) box(u - span - 1, y - j, 2 * span + 3, 2, stone[1]);
      }
      if (!ice) {
        const top = round(width * (sea ? 1.12 : 0.9));
        oval(u, y - h, top, 3, stone[4]);
        oval(u, y - h, top - 2, 2, stone[0]);
        if (!sea) for (const side of [-1, 0, 1]) box(u + side * top * 0.75, y - h - 4, 2, 5, stone[3]);
      }
      for (let j = 6; j < h - (ice ? 8 : 4); j += 10) lamp(u, y - j, Math.max(1.3, width * 0.24));
    }
  }
  function fan(x: number, y: number, r: number) {
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.225,
        h = r * (1.9 - 0.04 * abs(i));
      for (let j = h; j >= 0; j--) {
        const u = x + j * sin(a) * 0.69,
          v = y - j * cos(a);
        const width = sin((j / h) * PI * 0.85) * r * 0.135;
        dot(u, v, width + 1, shell[0]);
        dot(u, v, width + 0.5, shell[2]);
        box(u - 1, v, 1, 2, shell[4]);
      }
      if (i % 2 === 0) lamp(x + sin(a) * h * 0.65, y - h * cos(a) * 0.92, 1.3);
    }
    dome(x, y, round(r * 0.68));
  }
  function chambers(x: number, y: number, r: number) {
    ledge(x, y - r * 1.68, r, y + 3);
    for (let j = 0; j < (r >= 28 ? 3 : r > 15 ? 2 : 1); j++) {
      const v = y - 4 - j * 14;
      for (const d of [-1, 0, 1]) {
        const u = x + r * 0.55 * d;
        oval(u, v - 3, 4, 6, cliff[3]);
        oval(u, v - 2, 3, 5, dark);
        box(u - 3, v - 3, 7, 5, dark);
        lamp(u, v - 2, 1.7);
      }
      box(x - r - 2, v + 2, r * 2 + 4, 2, cliff[3]);
      box(x - r, v + 4, 2 * r, 2, cliff[0]);
    }
  }
  function canopy(x: number, y: number, r: number) {
    for (const d of [-1, 1]) line(x + d * r * 0.68, y, x, y - r * 1.28, '#46263b', 3);
    box(x - 3, y - r * 2, 7, r * 2, '#73364a');
    for (let j = 0; j < 2; j++) {
      const v = y - r * (0.66 + j * 0.83),
        span = r * (1 - j * 0.4);
      oval(x, v, span, 4, dark);
      box(x - span * 0.68, v - 9, span * 1.4, 9, '#58314b');
      for (const d of [-1, 0, 1]) lamp(x + span * 0.49 * d, v - 5, 1.6);
      for (let i = -2; i <= 2; i++) {
        const u = x + i * span * 0.38,
          b = v - 10 + abs(i) * 2;
        oval(u, b, span * 0.43, 6, '#13333f');
        oval(u - 1, b - 3, span * 0.38, 5, '#20817d');
        oval(u - 1, b - 6, span * 0.27, 2, '#8bd497');
      }
    }
  }
  function sail(x: number, y: number, r: number) {
    for (const d of [-1, 1]) {
      line(x, y, x + d * r * 0.5, y - 2 * r, dark, 2);
      for (let j = 0; j < r * 1.65; j++) {
        const k = j / (r * 1.65),
          span = r * sin(k * PI) * 0.74;
        box(
          x + d * r * k * 0.48,
          y - r * 0.32 - j,
          d * span,
          1,
          j % 7 === 0 ? pearl : d > 0 ? '#d45068' : '#ffb56b',
        );
      }
    }
    oval(x, y, r, 5, dark);
    oval(x, y - 3, r * 0.85, 4, '#bc5d64');
    for (const d of [-1, 0, 1]) lamp(x + d * r * 0.5, y - 3, 1.7);
  }
  function pods(x: number, y: number, r: number) {
    for (const d of [-1, 1, 0]) {
      const u = x + d * r * 0.66,
        v = y - r * (d ? 1.38 : 0.8);
      const h = round(r * (d ? 0.58 : 0.76));
      if (ice) line(u, 0, u, v, '#8fefff', 2);
      else line(u, v, x, y, '#623058', 2);
      for (let j = -h; j <= h; j++) {
        const span = round(sqrt(h * h - j * j) * 0.68);
        box(u - span, v + j, span * 2 + 1, 1, j % 6 === 0 ? pearl : ice ? '#4e8cc5' : '#9e4864');
        box(u - span, v + j, span, 1, ice ? '#9df4ff' : '#fca767');
      }
      oval(u, v + 1, h * 0.34, h * 0.44, dark);
      lamp(u, v + 1, h * 0.19);
    }
    oval(x, y, r * 0.64, 2, dark);
  }
  function wings(x: number, y: number, r: number) {
    for (const d of [-1, 1])
      for (let i = 0; i < r * 1.4; i++) {
        const u = i / (1.4 * r),
          v = y - r * 0.44 - i * 0.74;
        const h = r * sin(u * PI) * 0.76;
        box(x + d * i, v - h - 1, 1, h + 3, dark);
        box(x + d * i, v - h, 1, h + 1, '#247295');
        box(x + d * i, v - h, 1, h * 0.47, '#5edacb');
        box(x + d * i, v - h, 1, 2, pearl);
        if (i % 6 === 0) line(x + d * i, v - h, x + d * (i - 3), v, '#152843');
      }
    dome(x, y, round(r * 0.65));
    for (let i = 0; i < 3; i++) oval(x, y + i * 2, r * (0.58 - 0.12 * i), 2, i % 2 ? gold : dark);
  }
  const builders = {
    land: [lodge, chambers, canopy, spires],
    water: [reef, spires, dome, fan],
    air: [nest, sail, pods, wings],
    ice: [cavern, spires, pods, dome],
  };
  function build(x: number, y: number, radius: number, style = plan.style) {
    builders[medium][style](x, y, radius);
  }
  function shimmer(t: number, power = 1) {
    lights.forEach(([x, y, r], i) => {
      c.globalAlpha = power * (0.5 + 0.3 * sin(t * 2 + i));
      halo(x, y, r * 4, '#ffbd50bd');
    });
    c.globalAlpha = 1;
  }
  return { ledge, build, coral, shimmer, lamp, line };
}
