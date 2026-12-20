import { ease } from './hazardLight.ts';
import { aqua, blend, clamp, cool, dark, mix, warm, white, type Color, type PixelScene, type Point } from './pixelScene.ts';

type Brush = Parameters<PixelScene>[0];
const { abs, sin, cos, exp, max, sqrt, PI, round } = Math;
const brass = [212, 103, 37], slate = [48, 57, 91], pearl = [191, 210, 224];
const stripe = (x: number) => exp(-x * x);

// Both vehicles catch warm light from the right and a blue reflection on the shaded edge.
function metal(u: number, enamel: Color) {
  const rim = stripe((u + 0.94) * 12);
  const c = blend(slate, enamel, clamp(0.33 + 0.69 * u + 0.26 * stripe((u + 0.56) * 7)));
  return blend(blend(c, cool, rim * 0.62), white, 0.84 * stripe((u - 0.78) * 8));
}

export function capsule(b: Brush, cx: number, cy: number, scale: number, t: number) {
  const { dot, line, oval, glow, glint } = b;
  const open = ease((t - 0.35) / 3.1);
  const p = (x: number, y: number): Point => [cx + x * scale, cy + y * scale];
  const rod = (x: number, y: number, u: number, v: number, c: Color) => line(...p(x, y), ...p(u, v), c);
  const disc = (x: number, y: number, r: number, h: number, c: Color) =>
    oval(...p(x, y), r * scale, max(1, h * scale), c);

  // The pontoons stay at the waterline while the upper section rocks on its suspension.
  const bob = 0.46 * sin(2.4 * t);
  for (const s of [-1, 1]) {
    const foot = 19 * s;
    disc(foot, 0, 5, 1.4, dark);
    disc(foot, -0.75, 4.7, 0.7, slate);
    rod(foot - 3, -1, foot + 3, -1, cool);
    for (const j of [-1, 0, 1]) {
      rod(7 * s, -9 + j + bob, 15 * s, -6 + j, j === -1 ? pearl : dark);
      rod(15 * s, -6 + j, foot, -1 + j, j === -1 ? warm : dark);
    }
    rod(8 * s, -3 + bob, 15 * s, -6, brass);
    rod(8 * s, -3 + bob, foot, -1, pearl);
    disc(15 * s, -6, 1.7, 1.7, dark);
    disc(15 * s, -6, 0.9, 0.9, warm);
    glint(...p(foot, -1), aqua, 0.48 * scale);
  }
  cy += bob * scale;
  // Spun shells. The visible front edge curves down around each collar.
  function shell(y: number, h: number, bottom: number, top: number, color: Color, ribs = 0) {
    for (let i = -36; i <= 36; i++) {
      const u = i / 36, z = sqrt(1 - u * u);
      const a = y + bottom * z * 0.19, v = y - h + top * z * 0.19;
      const seam = ribs && abs(sin(Math.asin(u) * ribs + 0.72)) < 0.13;
      rod(u * bottom, a, u * top, v, seam ? slate : metal(u, color));
      dot(...p(u * bottom, a), dark);
      dot(...p(u * top, v), u < 0 ? pearl : white);
    }
  }
  disc(0, -4, 10, 2.5, dark);
  shell(-4, 3.2, 9.5, 11.6, brass, 8);
  shell(-7.3, 1.6, 11.6, 11.6, pearl);
  shell(-9, 8, 8.5, 7.3, [19, 129, 165], 10);
  // A sealed luminous chamber rises between the opening side panels.
  const lift = open * 3.5;
  shell(-14, 3 + lift, 7.3, 6.8, pearl);
  const cap = -17 - lift;
  shell(cap, 2.8, 8.3, 6.4, brass, 7);
  shell(cap - 2.8, 1.9, 6.4, 4.2, pearl);
  disc(0, cap - 4.7, 4.2, 0.85, slate);
  rod(1, cap - 4.4, 1, cap - 10, pearl);
  rod(1.5, cap - 4.4, 1.5, cap - 7, brass);
  glint(...p(1, cap - 10), [255, 76, 47], scale * (0.54 + 0.41 * cos(t * 3) ** 8));
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.33 + 0.14;
    const x = 7.6 * sin(a), y = -11.9 + cos(a) * 1.5;
    rod(x, y, x * 0.96, y - 2.7, j % 3 ? aqua : white);
    dot(...p(x, cap + 2.1 + cos(a)), j % 2 ? dark : warm);
  }
  for (const s of [-1, 1]) {
    // Hinge and hydraulic link move together. The underside is copper, the inner surface ceramic.
    const a = 1.56 * open - 0.23;
    const panel = (u: number, v: number): Point =>
      p(s * (9 + u * sin(a) + v * cos(a)), -8.7 - u * cos(a) + v * sin(a));
    line(...p(s * 10, -5), ...panel(8, 1), dark);
    line(...p(s * 11, -5), ...panel(8, 1.5), warm);
    for (let j = 0; j <= 42; j++) {
      const f = j / 42, u = 13 * f, w = 1.15 + 1.1 * sin(PI * f);
      line(...panel(u, -w), ...panel(u, w), j % 14 < 2 ? slate : metal(f, pearl));
      line(...panel(u, 0.6), ...panel(u, w), j % 14 < 2 ? dark : brass);
      dot(...panel(u, -w), s < 0 ? cool : white);
      dot(...panel(u, w), dark);
    }
    disc(s * 9, -8.7, 1.7, 1.7, slate);
    disc(s * 9, -8.7, 0.8, 0.8, warm);
    glint(...panel(12.8, -1), white, 0.46 * scale);
  }
  const power = open * (0.81 + 0.17 * cos(t * 2.7));
  glow(...p(0, -11), 12 * scale, aqua, power, 7 * scale);
  glow(cx, cy, 29 * scale, aqua, power, 7 * scale);
  glow(cx, cy, 14 * scale, white, power, 2);
}

export function observer(b: Brush, t: number) {
  const { line, dot, glint, glow } = b;
  const orbit = 0.07 * t - 0.25;
  const x = 215 - 117 * cos(orbit), y = 100 - 65 * sin(orbit);
  const a = -0.42 + 0.12 * sin(orbit * 2), c = cos(a), s = sin(a);
  const p = (u: number, v: number): Point => [x + c * u - s * v, y + s * u + c * v];
  const rod = (u: number, v: number, i: number, j: number, color: Color) =>
    line(...p(u, v), ...p(i, j), color);
  // Segmented arrays track the star independently of the instrument bus.
  const h = 7.4 + 1.9 * sin(t * 0.51);
  const flash = (t * 0.34) % 2;
  for (const side of [-1, 1]) {
    rod(0, 1, 49 * side, 1, dark);
    rod(0, 0, 49 * side, 0, pearl);
    for (let k = 0; k < 4; k++) {
      const start = 13 + k * 9.5, end = start + 8.3;
      for (let j = 0; j <= 16; j++) {
        const u = mix(start, end, j / 16);
        const sheen = stripe((flash - u / 53) * 9);
        const col = blend([28, 54, 123], [111, 212, 255], 0.14 + 0.69 * sheen + j * 0.009);
        rod(side * u, -h, side * u, h, col);
      }
      for (const v of [-h, -h / 2, 0, h / 2, h])
        rod(start * side, v, end * side, v, v === -h ? white : v === h ? dark : slate);
      rod(start * side, -h, start * side, h, [107, 151, 204]);
      rod(end * side, -h, end * side, h, dark);
    }
    if (flash > 0.25 && flash < 0.92) glint(...p(side * flash * 53, -h), cool, 0.9);
  }
  for (let j = -20; j <= 20; j++) {
    const u = j / 2, edge = sqrt(1 - (u / 10) ** 2);
    const top = -6 - edge * 4, base = 7 + edge * 3;
    rod(u, top, u, base, metal(u / 10, [255, 159, 38]));
    if (j % 9 === 0) rod(u, top, u, base, slate);
    rod(u, top, u, top + 2, metal(u / 10, pearl));
    rod(u, base - 4, u, base, metal(u / 10, pearl));
    dot(...p(u, base), dark);
  }
  for (let i = -3; i <= 3; i++) rod(i, 8, i, 13, i < 1 ? slate : pearl);
  rod(-3, 13, 3, 13, dark);
  glint(...p(0, 12), cool, 0.86);
  for (let j = 0; j < 4; j++) dot(...p(-5 + j * 2, -2), j === round(t * 3) % 4 ? aqua : dark);
  rod(-10, 4, -10, -5, pearl);
  rod(10, -5, 10, 3, warm);
  glint(...p(10, -5), warm, 0.68);
  // Parabolic dish, its feed and the outgoing wavefronts share a pointing axis.
  const angle = -2.79 - 0.18 * ease(t / 7);
  const dx = cos(angle), dy = sin(angle);
  const dish = (u: number, v: number): Point => [x - 8 + dx * u - dy * v, y - 19 + dy * u + dx * v];
  for (const k of [-2, 0, 2]) line(...p(k, -7), ...dish(-6 + k, 0), k ? pearl : slate);
  rod(-6, -6, -5, -12, warm);
  for (let j = -24; j <= 24; j++) {
    const v = j / 2, z = sqrt(1 - (v / 12) ** 2);
    line(...dish(-9 * z, v), ...dish(0, v), metal(-v / 12, pearl));
    line(...dish(-4 * z, v), ...dish(4 * z, v), blend(slate, cool, (v + 12) / 31));
    dot(...dish(-2.2 * z, v), pearl, 0.53);
    dot(...dish(4 * z, v), white);
    dot(...dish(-4 * z, v), pearl);
  }
  for (const v of [-9, 0, 9]) line(...dish(0, v), ...dish(9, 0), v ? pearl : dark);
  const send = ease((t - 7) / 1.2);
  glint(...dish(9, 0), warm, 0.7 + send * (0.9 + 0.4 * cos(t * 5)));
  if (!send) return;
  for (let i = 0; i < 3; i++) {
    const f = ((t - 7) / 3.6 + i / 3) % 1;
    const r = 9 + 58 * f, power = sin(PI * f) * send;
    for (let j = -40; j <= 40; j++) {
      const theta = j * 0.015;
      dot(...dish(7 + r * cos(theta), r * sin(theta)), warm, power * (1 - (j / 40) ** 2));
    }
    glow(...dish(r + 7, 0), 6, warm, 0.56 * power, 14);
  }
}
