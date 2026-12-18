import { projects } from '../game/horizons.ts';
import { ease } from './hazardLight.ts';
import { hash } from './noise.ts';
import {
  type PixelScene,
  type Point,
  type Color,
  field,
  clamp,
  blend,
  dark,
  cool,
  aqua,
  warm,
  white,
} from './pixelScene.ts';

const { sin, cos, PI, round, abs, max, min, sqrt, exp, hypot } = Math;

const tide: PixelScene = ({ data, space, glow, mountain, dot, line, box, oval }) => {
  space(3, [93, 54, 143]);
  glow(216, 98, 250, [255, 95, 84], 1.2, 96);
  const mx = 264,
    my = 52,
    r = 34;
  const rings = (side: number) => {
    for (let i = -78; i <= 78; i += 0.5)
      for (let k = 0; k < 8; k++) {
        const d = 71 + k;
        if (abs(i) > d) continue;
        dot(
          mx + i,
          my - i * 0.32 + side * sqrt(d * d - i * i) * 0.14,
          [255, 189, 147],
          k === 5 ? 0.09 : k === 2 ? 0.78 : 0.32,
        );
      }
  };
  rings(-1);
  for (let i = -r; i <= r; i++)
    for (let j = -r; j <= r; j++) {
      const z = 1 - (i * i + j * j) / (r * r);
      if (z < 0) continue;
      const bands = field(i / 44, (j + 0.32 * i + 5 * sqrt(z)) / 4);
      const sunlight = clamp((-i * 0.86 + j * 0.24) / r - 0.24 * sqrt(z) + 0.25);
      dot(mx + i, my + j, blend([39, 22, 55], [255, 172, 111], sunlight * (0.67 + 0.55 * bands)));
      if (z < 0.055) dot(mx + i, my + j, [255, 207, 167], clamp(0.24 + sunlight));
    }
  rings(1);
  glow(232, 63, 72, [255, 127, 83], 0.42);
  mountain(87, 58, 8, [
    [58, 36, 81],
    [104, 56, 108],
    [253, 140, 110],
  ]);
  mountain(96, 44, 17, [dark, [27, 30, 58], [127, 68, 93]]);
  const horizon = 99;
  // Keep the distant sky fixed. Project the ripples in the same frame as the receding capsule.
  const sea: { x: number; y: number; depth: number; grain: number; rough: number }[] = [];
  for (let y = horizon; y < 180; y++)
    for (let x = 0; x < 400; x++) {
      const depth = y - horizon;
      const grain = field(x / 28, y / 2.5);
      sea.push({ x, y, depth, grain, rough: hash(x >> 3, y) });
    }
  return (t) => {
    const dolly = ease(t / 11);
    const scale = 2.65 - 1.65 * dolly;
    const cx = round(184 - 40 * dolly),
      cy = round(121 + 9 * (1 - dolly));
    const spread = (202 * ease((t - 1.3) / 11)) / scale;
    const pulse = 0.5 + 0.5 * cos(t * 2.7);
    for (const { x, y, depth, grain, rough } of sea) {
      const offset = round(
        (sin(depth * 2.8 + t * 1.3) + sin(x * 0.07 + depth * 0.75 - t)) * (1 + depth * 0.1),
      );
      const src = 4 * (min(399, max(0, x + offset)) + 400 * (horizon - 1 - depth));
      const reflection = 0.21 + grain * 0.36;
      const dst = 4 * (x + y * 400);
      for (let k = 0; k < 3; k++) data[dst + k] = dark[k] + reflection * data[src + k];
      const d = hypot(x - cx, (y - cy) * 2.85) / scale + grain * 14 + offset * 0.35;
      const front = 1 - ease((d - spread) / 26);
      const h = 0.5 + 0.5 * sin(d * 0.18 - t * 1.6 + grain * 4);
      const light = clamp((grain - 0.26) * 2.1) * (0.24 + 0.76 * h) * front;
      dot(x, y, [9, 197, 222], light);
      if (light > 0.66) dot(x, y, aqua, (light - 0.66) * 2.9);
      if (abs(x - cx - offset) < scale * (9 + depth * 0.1) && y > cy)
        dot(x, y, rough > 0.55 ? aqua : dark, 0.58 * (1 - ease((y - cy) / 40)));
    }
    for (let i = 0; i < 38; i++) {
      const dx = (hash(i, 8) - 0.4) * 310,
        dy = hash(i, 2) * 53 - 14;
      const visible = ease((spread - hypot(dx, dy * 2.85)) / 30);
      const power = (0.5 + 0.5 * sin(i + t * 1.5)) * visible;
      glow(cx + dx * scale, cy + dy * scale, 13, aqua, power * 0.85, 5);
    }
    // Landing struts, heat shield and a pair of articulated sample hatches.
    const p = (u: number, v: number): Point => [cx + scale * u, cy + scale * v];
    const stroke = (u: number, v: number, a: number, b: number, c: Color) => line(...p(u, v), ...p(a, b), c);
    const open = ease((t - 0.35) / 3.1);
    for (const s of [-1, 1]) {
      for (let j = 0; j <= 2; j += 0.3) stroke(6 * s, -8 + j, s * 17, j - 2, j === 0 ? warm : dark);
      stroke(6 * s, -1, 14 * s, -4, [182, 109, 75]);
      oval(...p(17 * s, 0), 4 * scale, scale, dark);
    }
    for (let i = -9; i <= 9; i += 0.3) {
      const h = 12 + sqrt(max(0, 81 - i * i));
      const shade = clamp(0.39 + i * 0.06 + 0.34 * exp(-(((i + 4) / 1.8) ** 2)));
      stroke(i, 0, i, -h, dark);
      stroke(i, -3, i, -h + 1, blend([22, 26, 52], [248, 158, 83], shade));
      for (const j of [7, 15]) stroke(i, -j, i, -j - 0.72, dark);
    }
    stroke(0, -21, 0, -28, white);
    box(...p(-5, -14), 10 * scale, 5 * scale, dark);
    stroke(-3, -12, 2, -12, aqua);
    for (const s of [-1, 1]) {
      const angle = open * 1.28;
      for (let j = 0; j < 4; j += 0.3)
        stroke((6 + j) * s, -4, s * (6 + j + sin(angle) * 10), -4 - cos(angle) * 10, j < 0.6 ? warm : dark);
    }
    glow(...p(0, -28), 10 * scale, warm, 0.53 + 0.54 * pulse);
    dot(...p(0, -28), white);
    glow(cx, cy, 34 * scale, aqua, open * (0.73 + 0.24 * pulse), 12 * scale);
    glow(cx, cy, 23 * scale, white, open * 0.97, 2);
  };
};

const garden: PixelScene = ({ space, glow, line, dot, oval, sun }) => {
  space(16, [85, 48, 163]);
  for (let j = 0; j < 180; j++) {
    const k = ease(j / 130);
    line(0, j, 399, j, blend([94, 49, 135], [255, 128, 83], k), k * 0.97);
  }
  sun(246, 76, 1.3, 1);
  oval(246, 76, 16, 16, [255, 242, 180]);
  const clouds = [0, 1, 2].map((layer) => {
    const strip = [];
    for (let x = 0; x < 520; x++) {
      const height = round(98 + layer * 26 + 36 * (field(x / 68, layer * 4 + 10) - 0.52));
      const col = [];
      for (let j = 0; j < 180 - height; j++) {
        const n = field(x / 41, j / 12 + layer * 5);
        const light = clamp((n - 0.4) * 1.8 + exp(-j / 13) * 0.99);
        col.push(
          blend(
            [
              [117, 56, 108],
              [72, 42, 99],
              [31, 24, 71],
            ][layer],
            [
              [255, 198, 122],
              [245, 131, 103],
              [171, 81, 133],
            ][layer],
            light,
          ),
        );
      }
      strip.push({ height, col });
    }
    return strip;
  });
  return (t) => {
    const bank = (layer: number) => {
      const shift = round((13 + layer * 19) * (1 + sin(t * 0.19 - 1)));
      for (let x = 0; x < 400; x++) {
        const { height, col } = clouds[layer][x + shift];
        for (let j = 0; j < col.length; j++) dot(x, height + j, col[j]);
      }
    };
    function plant(x: number, y: number, r: number, age: number) {
      const unfold = ease((age - 1) / 5);
      const base = [50, 26, 70],
        rim = [255, 215, 132];
      // The roots trail behind the buoyant seed as its paired leaves unfold.
      for (let i = -3; i <= 3; i++) {
        let prev: Point = [x, y];
        for (let j = 1; j <= 38; j++) {
          const f = j / 38,
            pt: Point = [
              x + r * (0.08 * i + f * (0.17 * i + 0.21 * sin(t * 0.71 + j * 0.12 + i))),
              y + r * (0.17 + f * (1.34 - 0.18 * abs(i))),
            ];
          line(...prev, ...pt, i % 2 ? base : rim, 0.79 - f * 0.44);
          prev = pt;
        }
      }
      for (let i = -round(r); i <= r; i++) {
        const u = i / r,
          top = sqrt(max(0, 1 - u * u));
        const h = top * r * (0.84 + 0.04 * cos(t));
        const shade = 0.5 + 0.23 * cos(u * 18) + 0.21 * u;
        line(x + i, y - h, x + i, y + r * top * 0.27, blend(base, [249, 118, 83], shade));
        line(x + i, y, x + i, y + r * top * 0.29, base);
        dot(x + i, y - h, rim);
        if (abs(sin(u * 9)) < 0.17) line(x + i, y - h, x + i, y, rim, 0.52);
        dot(x + i, y, white, 0.71);
      }
      for (const s of [-1, 1]) {
        for (let j = 0; j < 2; j++) {
          const angle = (0.31 + j * 0.53 + 0.08 * sin(age * 0.71 + j)) * unfold + 1.24 * (1 - unfold);
          const leaf = (f: number, v: number): Point => {
            const w = sin(f * PI) * v * (0.07 + 0.15 * unfold);
            const l = f * (1.27 - j * 0.31);
            return [
              x + s * r * (0.32 + l * cos(angle) - w * sin(angle)),
              y - r * (0.08 + l * sin(angle) + w * cos(angle) + 0.12 * sin(PI * f)),
            ];
          };
          for (let i = 0; i <= r * 5; i++) {
            const f = i / (r * 5);
            line(...leaf(f, -1), ...leaf(f, 1), [19, 66, 85]);
            line(...leaf(f, 0), ...leaf(f, 1), blend([16, 112, 119], aqua, 0.22 + f * 0.63));
            dot(...leaf(f, 0), aqua);
            dot(...leaf(f, 1), white);
            if (i % 12 === 0) line(...leaf(f, 0), ...leaf(min(1, f + 0.16), -0.94), aqua, 0.42);
          }
        }
      }
      glow(x, y, r * 0.76, warm, 0.88);
      glow(x, y, r * 0.22, white, 0.73);
    }
    bank(0);
    plant(302 - 13 * ease(t / 12), 112 - 58 * ease(t / 8) + sin(t * 0.72) * 3, 14, t);
    bank(1);
    plant(189 + 17 * ease(t / 13), 137 - 37 * ease((t - 3) / 7) + 4 * cos(0.67 * t), 10, t - 3);
    plant(105 + 31 * ease(t / 12), 141 - 75 * ease(t / 8) + 4 * cos(0.61 * t), 32, t);
    bank(2);
    glow(245, 95, 123, warm, 0.59, 31);
  };
};

const greenPlanet: PixelScene = ({ space, glow, sun, oval, dot, line, box }) => {
  space(28, [47, 72, 126]);
  sun(283, 65, 1.11, 1);
  const cx = 196,
    cy = 91,
    r = 68;
  glow(cx, cy, 127, [84, 158, 243], 0.67);
  // Only land changes as the vegetation spreads. Cache its lit colour and arrival distance.
  const land: [number, number, number, Color][] = [];
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const u = x / r,
        v = y / r,
        d = u * u + v * v;
      if (d > 1) continue;
      const z = sqrt(1 - d),
        a = Math.atan2(u, z),
        b = Math.asin(v);
      const n = field(3 * a + 9, 3 * b + 8),
        shore = field(a * 1.3 + 2, n * 0.52 + 2.7 * b + 5);
      const cloud = ease((field(a * 2 + 10, b * 5 + n) - 0.57) * 7);
      const l = clamp(0.41 * u - 0.34 * v + 0.52 * z);
      const shade = 0.19 + 0.99 * l;
      const water = shore < 0.438;
      const bright = water
        ? blend([7, 41, 97], [22, 178, 180], ease((shore - 0.28) * 6))
        : blend([136, 54, 33], [252, 187, 115], n);
      const plant = blend([7, 77, 74], [134, 237, 99], ease((n - 0.31) * 2.55));
      const dist = hypot(x + 20, y + 18) * 0.78 + 47 * (n - 0.39) + 36 * (shore - 0.45);
      function tint(col: Color) {
        const atm = clamp(0.47 + u * 0.36 - v * 0.4) * exp(-z * 5);
        return blend(
          blend(
            col.map((k) => k * shade),
            [216, 242, 255],
            cloud * l * 0.92,
          ),
          cool,
          atm,
        );
      }
      dot(x + cx, y + cy, tint(bright));
      if (!water) land.push([x + cx, y + cy, dist, tint(plant)]);
    }
  return (t) => {
    const front = 100 * ease((t - 0.8) / 10);
    for (const [x, y, d, c] of land) dot(x, y, c, ease((front - d) / 11));
    const x = 87 + 42 * ease(t / 12),
      y = 112 - 54 * ease(t / 12);
    for (const s of [-1, 1])
      for (let i = 6; i < 25; i++) {
        line(
          x + i * s,
          y + i * s * 0.36 - 4,
          x + i * s,
          y + i * s * 0.36 + 4,
          i % 5 ? [35, 73, 137] : [180, 181, 154],
        );
        dot(x + i * s, y + i * s * 0.36 - 4, warm);
      }
    box(x - 5, y - 6, 11, 12, dark);
    box(x - 4, y - 5, 8, 7, [130, 109, 99]);
    line(x - 4, y - 5, x + 5, y - 5, white);
    line(x + 4, y - 4, x + 11, y - 10, cool);
    oval(x + 11, y - 10, 3, 2, warm);
    glow(x + 11, y - 10, 23, warm, 0.38 + ease((t - 8) / 2) * 0.7);
    if (t > 8)
      for (let i = 0; i < 3; i++) {
        const p = ((t - 8) / 3 + i * 0.333) % 1;
        for (let j = -17; j <= 17; j++)
          dot(
            x - 6 - 48 * p * cos(j * 0.04),
            y - 6 + 48 * p * sin(j * 0.04),
            warm,
            sin(PI * p) * ease((t - 8) / 1.8),
          );
      }
  };
};

export const seedShots = [
  { name: 'Запуск капсул', caption: projects.seeds.caption, stillTime: 4, paint: undefined },
  {
    name: 'Светящийся прилив',
    caption: 'Капсула раскрывается на мелководье. От неё по ночной бухте расходятся волны бирюзового света.',
    stillTime: 11,
    paint: tide,
  },
  {
    name: 'Воздушный сад',
    caption: 'Над облаками чужого мира поднимаются первые растения. В лучах звезды они раскрывают листья.',
    stillTime: 10,
    paint: garden,
  },
  {
    name: 'Зелёная планета',
    caption: 'С орбиты видно, как зеленеют материки. Спутник передаёт сигнал домой.',
    stillTime: 10.7,
    paint: greenPlanet,
  },
];
