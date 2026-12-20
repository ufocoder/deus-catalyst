import { hash, noise } from './noise.ts';
import { ease } from './hazardLight.ts';
import {
  aqua,
  blend,
  clamp,
  cool,
  dark,
  mix,
  warm,
  white,
  type PixelScene,
  type Point,
} from './pixelScene.ts';

type Brush = Parameters<PixelScene>[0];
const { sin, cos, round, PI, exp, sqrt, max } = Math;
const tau = 2 * PI;
const shade = [30, 34, 60],
  steel = [77, 98, 137],
  foil = [201, 210, 220],
  brass = [197, 114, 59];

// Project a bank of photovoltaic cells onto two axes. The specular stripe
// moves across individual wafers as the collector rolls into the light.
function wings(b: Brush, cx: number, cy: number, angle: number, r: number, bank: number, shine: number) {
  const c = cos(angle),
    s = sin(angle);
  const local = (u: number, v: number): Point => [cx + u * c - v * s, cy + u * s + v * c];
  const h = r * bank;
  for (const sign of [-1, 1]) {
    const p = (u: number, v: number) => local(sign * r * (0.15 + u), v * h);
    b.line(...local(0, 0), ...p(1, 0), foil);
    for (let i = 0; i <= r * 1.6; i++) {
      const u = i / (r * 1.6);
      const flash = exp(-(((u - shine) * 7) ** 2));
      const col = blend([25, 55, 119], [111, 198, 255], clamp(0.24 + flash * 0.76 - 0.15 * cos(u * 18)));
      b.line(...p(u, -1), ...p(u, 1), col);
    }
    for (const j of [-1, 0, 1]) b.line(...p(0, j), ...p(1, j), j === -1 ? foil : shade);
    for (let i = 0; i <= 4; i++) b.line(...p(i / 4, -1), ...p(i / 4, 1), i % 2 ? steel : dark);
    if (shine > 0 && shine < 1) b.glint(...p(shine, -0.88), white, clamp(r / 18) * sin(shine * PI));
  }
  b.oval(cx, cy, max(1, r * 0.14), max(1, r * 0.19), shade);
  b.line(...local(0, -r * 0.17), ...local(0, r * 0.17), warm);
}

export const cityInOrbit: PixelScene = (b) => {
  const { space, sun, globe, line, dot, oval, box, glint, glow } = b;
  space(17, [85, 75, 157]);
  const home = globe(322, 0.64, -0.71, -0.25, -0.2);
  sun(311, 53, 1.37);
  const units = Array.from({ length: 104 }, (_, i) => ({
    angle: (i * tau) / 104,
    width: 3 + hash(i, 8) * 2,
    height: 3 + round(hash(i, 18) ** 2 * 13),
    park: i % 13 === 5,
    light: hash(i, 4) > 0.4 ? warm : cool,
  }));
  function tower(x: number, y: number, r: number, h: number, day: number) {
    box(x - r, y - h, 2 * r, h, dark);
    box(x - r + 1, y - h, 1.35 * r, h, day > 0.4 ? steel : shade);
    box(x + 0.4 * r, y - h, 0.6 * r, h, day > 0.5 ? foil : steel);
    for (let j = 2; j < h; j += 3) line(x - r + 1, y - j, x + r - 1, y - j, j % 2 ? warm : cool, 0.83);
    oval(x, y - h, r, max(1, r * 0.38), day > 0.3 ? white : foil);
    if (h > 10) {
      line(x, y - h, x, y - h - 5, foil);
      dot(x, y - h - 5, warm);
    }
  }
  return (t) => {
    home(239, 438, t * 0.44);
    const x = 185 + 7 * sin(t * 0.17),
      y = 86 - 5 * ease(t / 9);
    const turn = t * 0.052;
    const at = (a: number, r: number): Point => [x + r * cos(a), y + r * (0.383 * sin(a) - 0.187 * cos(a))];
    for (const front of [false, true]) {
      if (front) {
        // Stepped central docks, a spindle, and two elevator shafts.
        for (let i = -6; i <= 6; i++)
          line(x + i, y - 43, x + i, y + 29, i === 6 ? white : i < -1 ? shade : steel);
        for (let i = -40; i < 28; i += 3) dot(x - 3, y + i, cool);
        for (const [h, r] of [
          [22, 11],
          [10, 18],
          [1, 24],
          [-10, 16],
          [-16, 13],
          [-33, 8],
        ]) {
          const cy = y + h;
          oval(x, cy, r, 6, dark);
          for (let j = -r; j <= r; j++) {
            const arc = sqrt(1 - (j / r) ** 2);
            const k = cy + arc * r * 0.22;
            line(x + j, k - 6, x + j, k + 1, j % 5 === 0 ? shade : j > r * 0.38 ? foil : steel);
            dot(x + j, k - 2, j % 4 ? warm : dark);
          }
          oval(x, cy - 5, r, r * 0.23, foil);
          oval(x, cy - 5, r * 0.84, r * 0.19, shade);
        }
        tower(x, y - 35, 5, 9, 1);
        line(x, y - 44, x, y - 54, foil);
        glint(x, y - 54, warm, 0.93);
      }
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4 + turn;
        if (sin(a) > 0 !== front) continue;
        const [u, v] = at(a, 99);
        const [ax, ay] = at(a, 15);
        for (let j = -2; j < 3; j++) line(ax, ay + j, u, v + j, j === -2 ? foil : j === 1 ? steel : shade);
        for (let j = 4; j < 20; j++) {
          const [sx, sy] = at(a, j * 5);
          dot(sx, sy + 1, j % 3 ? cool : warm);
        }
        glint(...at(a, 20 + 76 * ((t * 0.17 + i * 0.21) % 1)), white, 0.62);
        const [px, py] = at(a, 132);
        line(u, v, px, py, foil);
        line(u, v + 1, px, py + 1, steel);
        line(u, v - 1, px, py - 1, brass);
        wings(
          b,
          px,
          py,
          Math.atan2(0.383 * cos(a) + 0.187 * sin(a), -sin(a)),
          15 + 3 * sin(a),
          0.31,
          0.45 + sin(t * 0.76 + a),
        );
      }
      // Continuous bands support the individual districts.
      for (let i = 0; i < 380; i++) {
        const a = (i / 380 + (front ? 0 : 1)) * PI;
        const [u, v] = at(a, 107);
        const [q, w] = at(a, 86);
        line(u, v, u, v + 10, shade);
        line(u, v, q, w, steel);
      }
      for (const [r, h, col] of [
        [107, 10, dark],
        [107, 6, cool],
        [107, 3, foil],
        [107, 0, white],
        [86, 0, brass],
      ] as const) {
        for (let i = 0; i < 190; i++) {
          const a = (i / 190 + (front ? 0 : 1)) * PI;
          const [u, v] = at(a, r),
            [q, w] = at(a + PI / 190, r);
          line(u, v + h, q, w + h, col, 0.88);
        }
      }
      for (const unit of units) {
        const a = unit.angle + turn;
        if (sin(a) > 0 !== front) continue;
        const [u, v] = at(a, 96);
        const day = 0.5 + 0.5 * cos(a + 0.4);
        const scale = 0.8 + 0.23 * sin(a);
        if (unit.park) {
          const r = 9 * scale;
          oval(u, v - 3, r, r, [22, 77, 83]);
          oval(u + 1, v - 4, r * 0.86, r * 0.83, [38, 155, 134]);
          for (let j = -6; j <= 6; j++) {
            const h = 7 * sqrt(1 - (j * j) / 49);
            line(
              u + j * scale,
              v - 4,
              u + j * scale,
              v - 4 - h * scale * (0.2 + 0.63 * hash(j, 3)),
              [65, 109, 66],
            );
            dot(u + j * scale, v - 4 - h * scale, aqua);
          }
          oval(u + 2, v - r, 2, 1, white);
          box(u - r, v - 3, r * 2, 4, shade);
          glint(u + 3, v - r, white, 0.72);
        } else {
          tower(u, v, unit.width * scale, unit.height * scale, day);
        }
        const [tx, ty] = at(a, 107);
        line(tx, ty + 1, tx, ty + 9, shade);
        dot(tx + 1, ty + 5, unit.light);
      }
    }
    const p = ease(t / 9);
    const u = mix(337, x + 17, p),
      v = mix(58, y + 2, p);
    glow(u + 9, v, 20, cool, 1 - p);
    oval(u, v, 9, 4, dark);
    oval(u, v - 1, 8, 2, foil);
    box(u + 3, v - 5, 4, 4, steel);
    box(u - 7, v - 1, 4, 1, cool);
    glint(u - 6, v, warm, 0.74);
    glow(310, 55, 89, warm, 0.65, 9);
  };
};

// Precompute the granulation on the photosphere. Two drifting layers
// and flares near the limb keep the silhouette alive without flicker.
export const engineers: PixelScene = (b) => {
  const { space, sun, globe, line, dot, glow, glint, oval, box } = b;
  space(13, [133, 50, 100]);
  const x = 181,
    y = 87,
    r = 33;
  glow(x, y, 189, [255, 76, 15], 1.28);
  glow(x, y, 78, warm, 1.6);
  const texture = Array.from({ length: 90 }, (_, j) =>
    Array.from(
      { length: 120 },
      (_, i) => 0.38 * noise(i / 6, j / 5) + 0.37 * noise(i / 2, j / 2) + 0.25 * hash(i, j),
    ),
  );
  const outpost = globe(22, -0.9, 0.26, -0.31, -0.1);
  function star(t: number) {
    for (let i = 0; i < 150; i++) {
      const a = (i * tau) / 150,
        p = 0.6 + 0.4 * cos(t * 1.3 + i);
      const d = r + 2 + hash(i, 2) * p * 10;
      line(x + r * cos(a), y + r * sin(a), x + d * cos(a), y + d * sin(a), warm, p * 0.51);
    }
    for (let j = -r; j <= r; j++) {
      const w = round(sqrt(r * r - j * j));
      for (let i = -w; i <= w; i++) {
        const n = texture[j + 35][(i + 60 + Math.floor(t * 0.86)) % 120];
        const f = clamp(
          1.9 * n - 0.31 + 0.33 * (1 - (i * i + j * j) / (r * r)) + 0.08 * sin(i * 0.36 + t + j * 0.13),
        );
        dot(
          x + i,
          y + j,
          f < 0.55 ? blend([228, 47, 19], warm, f / 0.55) : blend(warm, white, (f - 0.55) / 0.43),
        );
      }
    }
    for (let i = 0; i < 6; i++) {
      const angle = i * 1.07 + t * 0.025;
      for (let j = 0; j <= 32; j++) {
        const a = angle + j * 0.008,
          d = r - 1 + sin((j * PI) / 32) * (5 + 4 * sin(i + t));
        dot(x + d * cos(a), y + d * sin(a), warm);
      }
    }
    glow(x, y, 49, white, 0.74);
    sun(x + 27, y - 17, 0.88, 0.86);
  }
  return (t) => {
    const panels = [];
    for (let j = 0; j < 3; j++) {
      const radius = 65 + j * 27,
        tilt = j * 0.35 - 0.35,
        velocity = 0.23 * (66 / radius) ** 1.5;
      for (let i = 0; i < 22; i++) {
        const a = (tau * i) / 22 + t * velocity;
        const u = radius * cos(a),
          v = radius * 0.43 * sin(a);
        const depth = radius * sin(a);
        const scale = 1 / (1 - depth / 480);
        panels.push({
          x: x + scale * (u * cos(tilt) - v * sin(tilt)),
          y: y + scale * (v * cos(tilt) + u * sin(tilt)),
          depth,
          angle: tilt + Math.atan2(0.43 * cos(a), -sin(a)),
          scale,
          phase: a,
          j,
        });
      }
    }
    panels.sort((a, b) => a.depth - b.depth);
    let far = true;
    for (const p of panels) {
      if (far && p.depth > 0) {
        star(t);
        far = false;
      }
      const flash = 0.5 + 1.5 * sin(p.phase * 2 + t * 0.72 + p.j);
      wings(b, p.x, p.y, p.angle, (3 + p.j * 1.32) * p.scale ** 2, 0.35, flash);
    }
    // The nearest collectors occupy a much larger angle in the foreground.
    const a = t * 0.115;
    const u = 190 + 85 * sin(a),
      v = 133 + 5 * cos(a) - 0.09 * (u - 190);
    const tilt = -0.21 + 0.1 * sin(a);
    const size = 35 + 6 * cos(a);
    const beam = (t * 0.54) % 1;
    line(u, v, 324, 64, warm, 0.5);
    glint(mix(u, 324, beam), mix(v, 64, beam), warm, 1.5);
    glow(324, 64, 27, warm, beam ** 5);
    outpost(336, 51, t);
    wings(b, 321, 67, -0.26, 9, 0.29, 0.45 + 0.6 * cos(t));
    for (const h of [-6, 6]) wings(b, u + h * 0.2, v + h, tilt, size, 0.14, 0.5 + 0.93 * sin(t * 0.9));
    box(u - 6, v - 8, 13, 16, dark);
    for (let j = -5; j <= 5; j++) {
      line(u + j, v - 7, u + j, v + 7, j % 4 === 0 ? shade : j < 1 ? brass : foil);
    }
    oval(u, v, 6, 6, steel);
    oval(u, v, 4, 4, dark);
    for (const side of [-1, 1]) {
      const dx = side * 17 * cos(tilt),
        dy = side * 17 * sin(tilt);
      line(u, v + 7, u + dx, v + dy, steel);
      line(u, v + 6, u + dx, v + dy, foil);
      dot(u + dx, v + dy, warm);
    }
    glint(u, v, warm, 1.78);
    line(u - 1, v - 8, u + 4, v - 15, white);
    glint(u + 4, v - 15, cool, 0.74);
    glow(x, y, 130, warm, 0.26, 9);
  };
};
