import { blade } from './ribbon';
import type { Appearance } from './appearance';
import { light } from './hazardLight';
import { deep, pixelBrush, tau, type SpecimenState } from './specimen';

// Three living strands wind around a common axis and merge at both poles.
export function drawBraid(c: CanvasRenderingContext2D, p: SpecimenState, look: Appearance, t: number, maturity: number, unfold = 0, age = 0) {
  const { sin, cos, round, sqrt } = Math;
  const { dot, oval, box } = pixelBrush(c);
  const { colors: [shade, base, skin, glint, spot], pigment, env } = look;
  const nerve = p.stage >= 3 && p.biology[11] >= 0;
  const senses = nerve && p.biology[12] >= 0;
  const land = env === 'land';
  // Slow the travelling wave so thin strands remain legible on small group members.
  t *= .72;
  const span = 41 + 13 * maturity;
  const axis = (x: number) => (land ? 3 : 8) * sin(.079 * x + 1.65 * t);
  const phase = (x: number, strand: number) => .098 * x + strand * tau / 3 + t * 1.35;
  const spread = (x: number) => (5 + 9 * maturity + 6 * unfold) * (1 - (x / span) ** 4) * (1 + .09 * cos(x * .16 + t * 3));

  // Short, paired filaments flex with the outermost coil.
  if (!land) {
    for (const side of [-1, 1]) {
      if (age > 0) {
        const lift = sin(2 * t + side * .4);
        blade(c, look, 32, axis(32), -age * (27 + 6 * lift), side * age * (50 + 5 * lift), 12 * age, side * 7 * age);
      }
      for (let x = -36; x <= 36; x += 12) {
        const a = phase(x, 0);
        const outer = Math.max(side * sin(a), side * sin(a + tau / 3), side * sin(a - tau / 3));
        const y = axis(x) + side * outer * spread(x);
        const length = 9 + (x % 24 ? 6 : 1) * maturity + (env === 'air' && side > 0 ? 9 : 0);
        for (let j = 0; j <= length; j++) {
          const u = j / length;
          const bend = u * (4 * sin(t * 2 + x / 11 + u * 2) - j * .35);
          dot(x + bend, y + j * side, j < 6 ? 1 : 0, u > .82 ? spot : glint);
        }
      }
      const root = span - 1;
      for (let j = 0; j <= 32; j++) {
        const u = j / 32;
        const x = root + (12 + 6 * maturity) * (1 - (1 - u) ** 1.5);
        const y = axis(root) + side * ((11 + 10 * unfold) * u * u + 3 * u) + 4 * u * sin(2 * t + side + u * 3);
        dot(x, y, u < .35 ? 2 : 1, u < .35 ? base : skin);
        dot(x, y - 1, 0, glint);
        if (j === 32) {
          light(c, x, y, 7, pigment, .44);
          dot(x, y, 2, glint);
          dot(x, y - 1, 1, spot);
        }
      }
    }
    // Three trailing fins fan out from a single flexible tail.
    for (const ray of [-1, 1, 0]) {
      const length = round((ray ? 21 : 26) * (.7 + .3 * maturity));
      for (let j = 0; j <= length; j++) {
        const u = j / length;
        const x = -span + 4 - j;
        const sweep = ray * (14 + 10 * unfold + 6 * age + 3 * sin(2 * t)) * u ** 1.35;
        const y = axis(-span) + sweep + 6 * u * sin(3 * u - 2 * t);
        const r = round((ray ? 5 + 4 * age : 3 + 2 * age) * sin(Math.PI * u));
        box(x, y - r - 1, 1, r * 2 + 3, shade);
        box(x, y - r, 1, r * 2 + 1, ray ? skin : base);
        dot(x, y - r, 0, glint);
        dot(x, y, 0, nerve ? pigment : spot);
      }
    }
  }

  // At a crossing, the nearer strand occludes both the edge and the
  // luminous markings of the farther one. Narrow the entire helix at once.
  const strands = [0, 1, 2];
  for (let x = -span; x <= span; x++) {
    const middle = axis(x), amplitude = spread(x);
    const cap = sqrt(1 - (x / span) ** 6);
    strands.sort((a, b) => cos(phase(x, a)) - cos(phase(x, b)));
    for (const strand of strands) {
      const angle = phase(x, strand), depth = cos(angle);
      const y = round(middle + amplitude * sin(angle));
      const r = round((6.4 + 2 * age + depth + 1.4 * depth ** 2) * cap);
      box(x, y - r - 1, 1, 2 * r + 4, shade);
      if (!r) continue;
      box(x, y - r, 1, 2 * r + 1, depth < -.6 ? shade : base);
      box(x, y - r, 1, round(1.48 * r), depth > -.25 ? skin : base);
      box(x, y - r, 1, 1, depth > -.1 ? glint : skin);
      if (r < 3) continue;
      const vein = y - round(r * .43);
      box(x, vein, 1, 2, depth > 0 ? glint : skin);
      if (nerve && depth > 0) {
        const pulse = cos(.3 * x + 4 * t + strand * tau / 3);
        box(x, vein, 1, pulse > .75 ? 2 : 1, pulse > .92 ? spot : pigment);
      }
      if ((x + strand * 3) % 8 === 0 && depth > -.4) {
        const radius = maturity === 0 ? 2 : 1;
        dot(x, y + 2, radius, depth > .4 ? pigment : glint);
      }
    }
  }

  const core = axis(0);
  oval(0, core, 12, 10, shade);
  oval(0, core - 1, 11, 9, glint);
  oval(0, core, 10, 8, base);
  oval(0, core, 8, 7, skin);
  const glow = nerve ? pigment : glint;
  light(c, 0, core, 16, glow, .4);
  oval(0, core, 6 + sin(3 * t), 5, glow);
  if (p.biology[5] === 1) oval(0, core, 3, 2, deep);
  dot(-2, core - 2, 1, spot);
  if (maturity === 1) {
    const count = 3 + Math.floor(p.intellect / 15);
    for (let i = 0; i < count; i++) {
      const a = tau * i / count;
      dot(10 * cos(a), core + 8 * sin(a), 1, i === Math.floor(t * 4) % count ? spot : pigment);
    }
  }
  if (age > 0) {
    const x = span - 9, y = axis(x);
    oval(x, y, 17 * age, 18 * age, shade);
    oval(x, y, 15 * age, 16 * age, base);
    oval(x + age, y - age, 13 * age, 14 * age, skin);
    for (const sign of [-1, 1]) {
      blade(c, look, x - 5, y + sign * 9 * age, -17 * age, sign * 13 * age, 4 * age, sign * 3 * age);
      oval(x + age, y + sign * 11 * age, 6 * age, 2 * age, glint);
    }
  }
  if (senses) {
    for (const sign of [-1, 1]) {
      const x = 43 + 5 * age, y = axis(x) + (5 + age) * sign;
      if (p.biology[12] === 0) {
        dot(x, y, 5, shade);
        dot(x, y, 4, glint);
        dot(x, y, 3, deep);
        dot(x + 1, y - 1, 1, spot);
      } else {
        for (let i = 0; i <= 13; i++) {
          const v = y + sign * i + sin(t * 2 + i * .2);
          dot(x + i * .6, v, i === 13 ? 2 : 1, i === 13 && p.biology[12] === 1 ? pigment : glint);
        }
      }
    }
  }
}
