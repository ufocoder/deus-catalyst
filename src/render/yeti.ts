import type { Appearance } from './appearance';
import { pixelBrush } from './specimen';

const ink = '#10162f', face = '#283354', shadow = '#465680', dusk = '#6884ac',
  blue = '#92b8d5', frost = '#c9e6ef', snow = '#fffbee';

export function drawYeti(c: CanvasRenderingContext2D, t: number, look: Appearance, heavy: boolean, reach?: DOMPointInit, backView = false) {
  const { oval, box, dot } = pixelBrush(c);
  const breath = Math.round(1.6 * Math.sin(2 * t));
  const gaze = Math.round(Math.sin(.9 * t) * 2);
  const blink = Math.cos(1.65 * t) > .994;
  const sides = [-1, 1];

  // Overlapping tapered locks catch the light along their outer edge.
  function lock(x: number, y: number, width: number, length: number, curl: number, base: string, light: string) {
    for (let i = 0; i < length; i++) {
      const f = i / length, r = width * (1 - f * f);
      const left = x + curl * f * f - r;
      box(left, y + i, 2 * r + 1, 1, base);
      box(left, y + i, r * .8 + 1, 1, light);
    }
  }

  function limb(x: number, y: number, u: number, v: number, start: number, end: number) {
    const n = Math.ceil(Math.hypot(u - x, v - y) / 4) || 1;
    for (const outline of [true, false]) {
      for (let i = 0; i <= n; i++) {
        const f = i / n, px = x + (u - x) * f, py = y + (v - y) * f, r = start + (end - start) * f;
        if (outline) dot(px, py, r + 1, ink);
        else {
          dot(px, py, r, dusk);
          dot(px - 2, py - 1, r - 2, blue);
        }
      }
    }
    for (let i = 0; i < n; i += 2) {
      const f = i / n, px = x + (u - x) * f, py = y + (v - y) * f;
      lock(px - 4, py, 4, 12, -3, blue, frost);
      lock(px + 4, py + 1, 4, 10, 3, dusk, blue);
      lock(px, py + 4, 3, 10 + i % 4, 2, blue, frost);
    }
  }

  c.save();
  if (heavy) {
    c.translate(0, 9);
    c.scale(1.08, .85);
  }
  oval(0, 60, 38, 4, '#03091988');
  for (const s of sides) {
    limb(s * 11, 12, s * 17, 33, 12, 9);
    limb(s * 17, 33, s * 16, 51, 9, 7);
    oval(s * 18, 56, 12, 6, ink);
    oval(s * 18, 55, 11, 5, shadow);
    for (let i = 0; i < 4; i++) oval(s * (12 + i * 5), 57, 2, 2, dusk);
  }
  oval(0, 0, 24, 26, shadow);
  c.translate(0, breath);
  for (const s of sides) {
    const target = s > 0 && reach ? c.getTransform().inverse().transformPoint(reach) : undefined;
    if (backView && target) {
      // A pointing gesture turns the arm as a unit, with a slight bend at the elbow.
      const angle = Math.atan2(target.y + 19, target.x - 25);
      const elbowX = 25 + 23 * Math.cos(angle + .24);
      const elbowY = -19 + 23 * Math.sin(angle + .24);
      const handX = elbowX + 20 * Math.cos(angle - .28);
      const handY = elbowY + 20 * Math.sin(angle - .28);
      limb(25, -19, elbowX, elbowY, 13, 9);
      limb(elbowX, elbowY, handX, handY, 9, 7);
      dot(handX, handY, 7, ink);
      dot(handX, handY - 1, 6, shadow);
      for (let i = 4; i <= 13; i++)
        dot(handX + i * Math.cos(angle), handY + i * Math.sin(angle), 3, frost);
      continue;
    }
    const x = target?.x ?? s * (39 + Math.round(2 * Math.sin(t * 1.6 + s)));
    const y = target?.y ?? 31;
    const elbow = target ? (x + 25) / 2 : s * 37, bend = target ? y / 2 + 5 : 6;
    limb(s * 25, -19, elbow, bend, 13, 9);
    limb(elbow, bend, x, y - 6, 9, 8);
    oval(x, y, 7, 7, ink);
    oval(x - 1, y - 1, 6, 6, shadow);
    for (let i = -1; i <= 1; i++) {
      oval(x + 4 * i, y + 4 - i * i, 2, 5, face);
      dot(x + 4 * i, y + 7 - i * i, 1, dusk);
    }
    oval(x - s * 6, y, 2, 4, dusk);
  }
  oval(0, -16, 34, 24, dusk);
  oval(0, -22, 32, 19, blue);
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      lock(s * (5 + i * 5), -3 - i, 6, 28 - i * 3, -s * 4, dusk, blue);
      lock(s * (6 + i * 7), -22, 7, 27 - i * 2, s * 5, blue, frost);
    }
    oval(s * 22, -24, 15, 11, frost);
    for (let i = 0; i < 3; i++)
      lock(s * (19 + 6 * i), -31 + i * 2, 5, 23 - i * 2, s * (6 + i), frost, snow);
  }
  lock(0, -12, 10, 27, -2, frost, snow);
  c.translate(gaze, 0);
  oval(0, -37, 22, 23, blue);
  oval(-1, -39, 20, 21, frost);
  for (let i = -2; i <= 2; i++)
    lock(i * 5, -63 + Math.abs(i * 3), 4, 13, 4, frost, snow);
  for (const s of sides) {
    lock(s * 16, -43, 6, 26, s * 6, blue, frost);
    lock(s * 13, -35, 5, 24, -s * 4, frost, snow);
    if (backView) {
      for (let i = 0; i < 3; i++)
        lock(s * (2 + 5 * i), -50 + i * 2, 6, 32 - i * 3, s * 3, blue, frost);
      continue;
    }
    oval(s * 7, -39, 9, 8, shadow);
    oval(s * 7, -38, 8, 7, face);
    oval(s * 7, -38, 5, blink ? 1 : 4, ink);
    if (!blink) {
      dot(s * 7 + gaze, -38, 2, '#ffc868');
      dot(s * 7 + gaze - 1, -39, 1, snow);
    }
    lock(s * 8, -51, 6, 7, -s * 4, frost, snow);
    dot(s * 12, -31, 1, look.pigment);
  }
  if (backView) {
    lock(0, -51, 6, 36, 1, frost, snow);
    c.restore();
    return;
  }
  oval(0, -30, 10, 7, shadow);
  oval(0, -33, 5, 3, ink);
  box(-3, -35, 5, 1, dusk);
  box(-4, -27, 9, 1, face);
  lock(0, -23, 7, 15, 1, snow, frost);
  c.restore();
}
