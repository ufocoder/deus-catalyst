import { legPose } from './steps.ts';
import type { Appearance } from './appearance';
import { pixelBrush } from './specimen';

export function drawHumanoid(c: CanvasRenderingContext2D, t: number, look: Appearance, heavy: boolean, torsoOnly = false, reach?: DOMPointInit, backView = false, age = 1, portrait = false, phase?: number) {
  const { oval, dot, box } = pixelBrush(c);
  const { colors: [ink, shade, skin, light, gleam], pigment } = look;
  const breath = Math.round(Math.sin(t * 2));
  const gaze = Math.round(Math.sin(t * 0.9) * 2);
  const blink = !portrait && Math.cos(t * 1.65) > 0.993;

  // Taper each limb between its joints, keeping the feet planted.
  function limb(x: number, y: number, u: number, v: number, start: number, end: number) {
    const steps = Math.ceil(Math.hypot(u - x, v - y));
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const r = Math.round(start + (end - start) * f);
      const px = x + (u - x) * f;
      const py = y + (v - y) * f;
      box(px - r, py, 2 * r + 1, 2, ink);
      box(px - r + 1, py, 2 * r - 1, 1, shade);
      box(px - r + 1, py, r, 1, skin);
      box(px - r + 1, py, 1, 1, light);
    }
  }

  c.save();
  const kneeY = 22 + Math.round(9 * age), footY = 39 + Math.round(19 * age);
  if (!torsoOnly) oval(0, footY + 2, 29, 4, '#03091988');
  for (const side of [-1, 1]) {
    const { shift, lift, bend } = legPose(side, phase);
    if (!torsoOnly) {
      const knee = side * (heavy ? 16 : 12) + bend;
      limb(side * 7, 7, knee, kneeY - lift * .55, 7, 4);
      limb(knee, kneeY - lift * .55, side * 14 + shift, footY - lift - 2, 5, 3);
      oval(knee, kneeY - lift * .55, 4, 4, skin);
      oval(knee, kneeY - lift * .55 - 2, 3, 1, light);
      oval(side * 17 + shift, footY - lift, 7, 3, ink);
      oval(side * 17 + shift, footY - lift - 1, 6, 2, skin);
    }
    if (reach && side > 0) {
      const { x, y } = c.getTransform().inverse().transformPoint(reach);
      const elbow = (15 + x) / 2 - 4, bend = (y - 20) / 2 + 9;
      limb(15, -20 + breath, elbow, bend, 5, 3);
      limb(elbow, bend, x, y, 4, 3);
      oval(x, y, 5, 5, skin);
      for (let i = -1; i <= 1; i++) dot(x + 3, y + i * 3, 2, light);
      continue;
    }
    const wrist = side * (26 + Math.round(2 * Math.sin(t * 1.7 + side))) - shift * .65;
    limb(side * 15, -20 + breath, side * 22, 0, 5, 3);
    limb(side * 22, 0, wrist, 17 + breath, 4, 2);
    oval(wrist, 20 + breath, 3, 4, skin);
    for (const digit of [-1, 0, 1]) {
      const length = digit === -side ? 24 : digit === 0 ? 29 : 27;
      box(wrist + digit * 3 - 1, 21 + breath, 2, length - 21, light);
      dot(wrist + digit * 3 - 1, length + breath, 1, pigment);
    }
  }

  oval(0, 7, 12, 9, shade);
  limb(0, -20 + breath, 0, 7, 14, 8);
  c.translate(0, breath);
  oval(0, -19, 19, 9, skin);
  oval(0, -18, 14, 10, shade);
  for (const side of [-1, 1]) {
    oval(side * 15, -22, 5, 3, light);
    for (let i = 0; i < 3; i++)
      oval(side * (9 - i), -19 + i * 5, 6 - i, 2, skin);
  }
  for (let i = 0; i < 4; i++) dot(0, -15 + i * 6, i ? 1 : 2, pigment);
  limb(0, -35, 0, -22, 4, 6);

  c.translate(gaze, 0);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5 + Math.round(9 * age); i++) {
      const y = -44 - i;
      box(side * (10 + i), y, 1, 15 - i, shade);
      box(side * (10 + i), y, 1, 2, pigment);
    }
  }
  oval(0, -46, 15, 17, ink);
  oval(0, -47, 14, 15, skin);
  oval(-2, -52, 11, 9, light);
  oval(-4, -58, 5, 1, gleam);
  if (backView) {
    oval(0, -39, 11, 6, shade);
    c.restore();
    return;
  }
  oval(0, -40, 10, 10, shade);
  for (const side of [-1, 1]) {
    oval(side * 7, -44, 6, blink ? 1 : 5, '#081222');
    if (!blink) {
      oval(side * 7 + gaze, -44, 2, 3, pigment);
      dot(side * 7 + gaze - 1, -46, 1, gleam);
    }
    box(side * 8, -38, 2, 1, pigment);
  }
  box(-3, -34, 7, 1, ink);
  c.restore();
}
