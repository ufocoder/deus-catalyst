import type { Appearance } from './appearance';
import { deep, pixelBrush, tau, type SpecimenState } from './specimen.ts';

// Use the order of inherited traits, including the two visual subframes
// between habitat selection and specialization. No extra decisions are needed.
const earlySlots = [4, 5, 8, 7, 9, 10, 11, 12, 13, 14, 15, 16, 27] as const;

export function spiralStage({ biology, adaptation }: Pick<SpecimenState, 'biology' | 'adaptation'>, maturity: number) {
  if (adaptation === 0) return 22;
  if (biology[28] == null && maturity === 0) {
    for (let i = earlySlots.length - 1; i >= 0; i--) {
      if (biology[earlySlots[i]] != null) return 10 + i;
    }
    return 9;
  }
  if (adaptation != null && adaptation < 0.68 && biology[29] == null) {
    if (adaptation <= 0.31) return 22 + adaptation / 0.31;
    if (adaptation <= 0.49) return 23 + (adaptation - 0.31) / 0.18;
    return 24 + (adaptation - 0.49) / 0.19;
  }
  return 25 + 14 * maturity;
}

// A coiled body with a widening outer whorl. Every marking and filament
// follows the same moving centreline, including the mature sensory tip.
export function drawSpiral(
  c: CanvasRenderingContext2D,
  p: SpecimenState,
  look: Appearance,
  t: number,
  maturity: number,
  unfold = 0,
) {
  const { sin, cos, round } = Math;
  const { dot, oval } = pixelBrush(c);
  const {
    colors: [shadow, base, skin, light, accent],
    pigment,
  } = look;
  const rim = p.chemistry[15] === 1 ? '#ffbf6a' : accent;
  const nerve = p.stage >= 3 && p.biology[11] >= 0;
  const senses = nerve && p.biology[12] >= 0;
  const stellar = p.stellar;
  const curl = 0.13 * sin(t * 1.55) + 0.28 * (p.grip ?? 0);
  const n = spiralStage(p, maturity);
  const grow = (a: number, b: number) => Math.max(0, Math.min(1, (n - a) / (b - a)));
  const body = grow(9, 24),
    crown = grow(21, 39);
  function point(u: number, side = 0) {
    const angle = 0.34 + (u - 1) * tau * (0.85 + 0.75 * body + (stellar ? -.16 : .49) * crown) + curl * u * u;
    const r = 3 + 19 * u + ((stellar ? 30 : 25) + 6 * unfold) * u * u - 5 * curl * u;
    const thickness = (stellar ? 1.6 : 2) + body + (6 + 3 * body) * u + 0.5 * u * sin(41 * u - t * 3);
    const radius = r + side * thickness;
    return { x: radius * cos(angle) - 4, y: radius * sin(angle) + 4 };
  }

  // Fin roots remain attached to the outer turn while the body coils.
  for (let i = 0; i < 9; i++) {
    const u = 0.953 - i * 0.045,
      a = point(u),
      b = point(u, 1);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const bud = grow(13 + i * 0.7, 22 + i * 0.65);
    const fan = grow(22 + Math.abs(i - 4) * 1.3, 36 + Math.abs(i - 4) * 0.75);
    const size = 0.68 + 0.32 * sin((Math.PI * i) / 8);
    const length = look.env === 'land' ? 3 + bud * 2 : 6 + bud * 7 + fan * size * (stellar ? 18 : 17);
    const spread = look.env === 'land' ? 2 : 1 + 2 * bud + fan * size * (stellar ? 4 : 6);
    for (let layer = 0; layer < 3; layer++) {
      for (let j = 0; j <= length; j++) {
        const f = j / length;
        const bend = angle - f * (0.61 + 0.23 * sin(t * 2 + i * 0.65));
        const x = b.x + (j - 3) * cos(bend),
          y = b.y + (j - 3) * sin(bend);
        const w = Math.round(0.5 + spread * Math.pow(sin(Math.PI * f), 0.86) * (1.3 - 0.74 * f));
        if (layer === 0) dot(x, y, w + 1, shadow);
        if (layer === 1) dot(x, y, w, base);
        if (layer === 2) {
          const dx = sin(bend),
            dy = -cos(bend);
          dot(x + dx * w * 0.32, y + dy * w * 0.32, round(w * 0.6), skin);
          dot(x + dx * w * 0.64, y + dy * w * 0.64, round(w * 0.17), light);
          if (f > 0.8) dot(x, y, round(w * 0.64), i % 2 ? pigment : rim);
        }
      }
    }
  }
  for (const s of [-1, 1]) {
    const p = point(1);
    const length = grow(24, 38) * (stellar ? 1.1 : 1) * (s === 1 ? 22 : 29);
    for (let i = 0; i < length; i++) {
      const x = p.x + s * (6 + i * 0.41 + 4 * sin(i * 0.16 + t * 2 + s)),
        y = p.y + 4 + i;
      dot(x, y, i < 5 ? 2 : 1, skin);
      if (i + 1 >= length) dot(x, y, 2, rim);
    }
  }
  // Rounded cross sections get wider towards the open end. Layer entire
  // bands at once so that the highlights stay continuous around each bend.
  function band(outer: number, inner: number, color: string) {
    c.beginPath();
    for (const side of [outer, inner]) {
      for (let j = 0; j <= 220; j++) {
        const { x, y } = point(side === outer ? j / 220 : 1 - j / 220, side);
        c.lineTo(round(x), round(y));
      }
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  const core = point(0);
  dot(core.x, core.y, 4, shadow);
  band(1.16, -1.16, shadow);
  band(1, -0.96, base);
  band(0.96, -0.43, skin);
  band(0.91, 0.54, light);
  band(0.76, 0.6, rim);
  band(-0.43, -0.57, skin);

  const count = round(13 + 9 * body + 6 * crown);
  for (let i = 1; i < count; i++) {
    const u = Math.sqrt(i / count);
    const pulse = sin((29 + p.intellect * 0.12) * u - 3.2 * t);
    for (let j = -6; j <= 6; j++) {
      const rib = point(u + 0.00019 * j * j, j / 8);
      dot(rib.x, rib.y, 0, j < 0 ? shadow : j < 4 ? base : skin);
    }
    const cell = point(u - 0.006, 0.16);
    dot(cell.x, cell.y, u > 0.68 ? 2 : 1, base);
    dot(cell.x, cell.y, u > 0.68 ? 1 : 0, nerve && pulse > 0.65 ? '#ffffff' : i % 3 ? light : pigment);
  }
  const hub = 2 + round(3 * body + 3 * crown);
  dot(core.x, core.y, hub + 2, shadow);
  dot(core.x, core.y, hub, light);
  dot(core.x, core.y, hub - 1, base);
  dot(core.x, core.y, round(hub * 0.65), pigment);
  dot(core.x - 1, core.y - 1, round(hub * 0.32), accent);
  const tip = point(1);
  // A fan of paired sensory lobes, aligned across the last segment.
  c.save();
  c.translate(round(tip.x), round(tip.y));
  c.scale(0.55 + 0.45 * body, 0.55 + 0.45 * body);
  for (const side of [-1, 1]) {
    const lift = sin(2.4 * t + side * 0.4) * 2;
    for (let j = 0; j < 17; j++) {
      const u = j / 16,
        x = side * (5 + j);
      const y = 2 - (13 + 8 * unfold) * u ** 2 + (lift + side * curl * 6) * u;
      const h = round(8 * (1 - u ** 2));
      oval(x, y, 0, h + 1, shadow);
      oval(x, y, 0, h, skin);
      dot(x, y - h, 0, light);
      dot(x, y - h * 0.55, 0, rim);
      dot(x, y - h * 0.15, 0, base);
    }
  }
  oval(0, 0, 15, 9, shadow);
  oval(0, -1, 14, 8, base);
  oval(0, -2, 13, 6, skin);
  for (const side of [-1, 1]) {
    const x = side * 8;
    oval(x, 0, 6, 6, shadow);
    oval(x, -1, 5, 5, light);
    if (senses && p.biology[12] === 0) {
      dot(x, 0, 4, deep);
      dot(x + 1, -2, 1, '#ffffff');
      dot(x - 1, 2, 0, rim);
    } else {
      dot(x, 0, 4, base);
      oval(x, 0, 3, 1, pigment);
      if (senses) {
        for (let j = 0; j <= 15; j++) {
          const dx = side * j * 0.63 + j * sin(t * 2 + j * 0.15) * 0.22;
          dot(x + dx, j + 4, j === 15 ? 2 : 1, j === 15 ? pigment : light);
        }
      }
    }
    for (let j = 0; j < 5; j++) dot(side * j, -3 - j, 1, rim);
  }
  oval(0, 5, 3, 1, deep);
  c.restore();
}
