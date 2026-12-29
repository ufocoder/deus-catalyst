import { legPose } from './steps.ts';
import type { Appearance } from './appearance';
import { pixelBrush } from './specimen';

export function drawClimber(c: CanvasRenderingContext2D, t: number, look: Appearance, target?: DOMPointInit, age = 1, phase?: number) {
  const { colors: [ink, shade, fur, light, gold], pigment } = look;
  const { dot, oval, box } = pixelBrush(c);
  const { sin, cos, round } = Math;
  const lean = round(2 * sin(t * 1.3));
  const breath = round(1.3 * sin(t * 2.6));
  const glance = round(sin(t * .85));
  const blink = cos(t * 1.9 + .6) > .994;

  function limb(x: number, y: number, u: number, v: number, a: number, b: number) {
    const n = Math.ceil(Math.hypot(u-x, v-y));
    for (let i = 0; i <= n; i++) {
      const f = i / n, px = x + (u-x)*f, py = y + (v-y)*f;
      const r = round(a + (b-a)*f + sin(f*Math.PI));
      box(px-r, py, 2*r+1, 2, ink);
      box(px-r+1, py, 2*r-1, 1, shade);
      box(px-r+1, py, r+1, 1, fur);
      box(px-r+1, py, 1, 1, light);
    }
  }

  // The tail counterbalances the torso. Its tip follows with a slight delay.
  for (let i = 0; i <= 88; i++) {
    const f = i / 88, a = f * (2 + .4 * age);
    const x = (45 + 11 * age) * sin(a) - lean*f + f*f*5*cos(t*1.6);
    const y = 12 + 29*sin(2*a) + 7*f*sin(t*1.6-f*3);
    const r = round(5 - 3*f);
    dot(x, y, r+1, ink);
    dot(x, y, r, i % 12 < 4 ? shade : fur);
    dot(x+1, y-1, 1, i > 80 ? pigment : light);
  }

  for (const s of [1, -1]) {
    const { shift, lift, bend } = legPose(s, phase);
    const knee = s * (s < 0 ? 21 : 15) + lean + bend;
    const foot = s * (s < 0 ? 16 : 21) + shift;
    limb(s*7+lean, 9, knee, 32 - lift * .5, 7, 5);
    limb(knee, 32 - lift * .5, foot, 57 - lift, 5, 3);
    oval(knee-1, 32 - lift * .5, 4, 3, fur);
    oval(knee-2, 31 - lift * .5, 3, 1, light);
    oval(foot + s*2, 59 - lift, 8, 4, ink);
    oval(foot + s*2, 58 - lift, 7, 3, fur);
    for (let j = 0; j < 4; j++) box(foot + s*(j*3-2), 60 - lift, 2, 2, light);
  }
  c.translate(lean, breath);
  // A short mantle, with a pale stripe carried down each forearm.
  oval(0, 9, 14, 11, ink);
  oval(0, 8, 13, 10, shade);
  limb(0, -20, 0, 9, 16, 10);
  oval(0, -19, 20, 10, ink);
  oval(0, -19, 19, 9, fur);
  oval(0, -20, 15, 7, light);
  oval(0, -11, 10, 14, fur);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      oval(s*(6-i), -14+i*5, 5-i, 3, light);
      dot(s*(10-i), -15+i*5, 1, pigment);
    }
    const reach = round(3 * sin(1.6*t+s));
    const hand = s > 0 && target ? c.getTransform().inverse().transformPoint(target) : undefined;
    const wrist = hand?.x ?? s*31 + reach - lean;
    const palm = hand?.y ?? 25+reach;
    const elbow = hand ? (16 + wrist) / 2 - 5 : s*25;
    const bend = hand ? palm / 2 : 3;
    limb(s*16, -19, elbow, bend, 6, 4);
    limb(elbow, bend, wrist, palm-4, 5, 3);
    oval(s*16-1, -20, 5, 5, fur);
    oval(s*16-2, -22, 4, 2, light);
    box(elbow-3, bend-1, 5, 2, pigment);
    oval(wrist, palm, 6, 6, ink);
    oval(wrist, palm-1, 5, 5, fur);
    for (let j = 0; j < 4; j++) {
      const x = wrist + s*(j*3-4);
      const len = [7, 9, 8, 5][j] + (j > 1 ? 0 : round(sin(t*2)));
      box(x-1, palm+2, 3, len, ink);
      box(x, palm+2, 1, len-1, light);
      box(x-s, palm+len, 2, 1, gold);
    }
    oval(wrist-s*6, palm+1, 2, 4, shade);
    box(wrist-s*7, palm-1, 2, 4, light);
  }

  c.translate(glance*2, 0);
  // Swept-back fur frames the face, leaving a pronounced brow and small chin.
  oval(0, -42, 18, 19, ink);
  for (const s of [-1, 1]) {
    oval(s*17, -42, 5, 7, ink);
    oval(s*17, -42, 4, 5, fur);
    oval(s*17, -42, 2, 3, shade);
    for (let i = 0; i < 5; i++) {
      const x = s*(16-i*2), y = -38+i*3;
      oval(x, y, 4, 9, ink);
      oval(x-1, y, 2, 6, shade);
      dot(x-1, y+1, 1, light);
    }
  }
  oval(0, -42, 15, 17, shade);
  oval(-1, -42, 14, 16, fur);
  oval(-2, -45, 12, 12, light);
  oval(0, -35, 10, 10, light);
  for (let i = -4; i <= 4; i++) {
    const y = -58 + Math.abs(i)*2;
    oval(i*3+1, y, 4, 6, ink);
    oval(i*3, y-2, 3, 3, shade);
    box(i*3-1, y-5, 2, 2, i%2 ? fur : light);
  }
  for (const s of [-1, 1]) {
    const eye = s*7;
    oval(eye, -44, 6, 2, shade);
    oval(eye, -42, 5, blink ? 1 : 4, ink);
    if (!blink) {
      dot(eye+glance, -42, 3, pigment);
      dot(eye+glance, -42, 2, ink);
      box(eye+glance-1, -44, 2, 2, '#fffcea');
    }
    for (let i = 0; i < 3; i++) box(s*(12-i*2), -37+i, 1, 2, shade);
  }
  dot(0, -49, 2, pigment);
  box(-1, -42, 2, 6, gold);
  box(-2, -36, 5, 2, fur);
  box(-3, -35, 2, 1, ink);
  box(2, -35, 2, 1, ink);
  box(-3, -31, 7, 1, shade);
  box(-2, -29, 4, 1, gold);
}
