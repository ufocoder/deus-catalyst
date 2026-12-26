import type { Appearance } from './appearance';
import { pixelBrush } from './specimen';

export function drawShoreForm(c: CanvasRenderingContext2D, mode: 'paws' | 'bird', t: number, look: Appearance, peck = 0, growth = 1, age = 1) {
  const { oval, dot, box } = pixelBrush(c);
  const { colors: [ink, shade, skin, light, tip], pigment } = look;
  const { sin, cos, round } = Math;
  const bird = mode === 'bird';
  const beat = t * (bird ? 4 : 5);
  const bob = round(2 * cos(beat * 2));

  function stroke(x: number, y: number, u: number, v: number, a: number, b: number, color = skin) {
    const n = Math.ceil(Math.hypot(u-x, v-y)) || 1;
    for (let i = 0; i <= n; i++) {
      const f = i/n;
      dot(x+(u-x)*f, y+(v-y)*f, round(a+(b-a)*f), color);
    }
  }
  function shell(x: number, y: number, w: number, h: number) {
    oval(x, y, w, h, ink);
    oval(x, y-1, w-2, h-2, shade);
    oval(x, y-3, w-3, h-5, skin);
    oval(x-2, y-h+5, round(w*.55), 2, light);
  }
  function eye(x: number, y: number) {
    dot(x, y, 6, ink);
    dot(x, y, 4, pigment);
    oval(x+1, y, 1, 4, ink);
    dot(x-1, y-2, 1, tip);
    dot(x-8, y+1, 2, tip);
  }
  function feet(near: boolean) {
    for (const sign of bird ? [near ? 1 : -1] : [-1, 1]) {
      const phase = beat + (sign < 0 ? Math.PI : 0) + (!bird && !near ? Math.PI : 0);
      const hip = bird ? 0 : sign*23 - 7;
      // In the tracking view a planted foot travels left, then swings forward in the air.
      const lift = Math.max(0, sin(phase));
      const x = hip + (near ? -3 : 3) - (bird ? 6 + 9 * growth : 11)*cos(phase);
      const y = (bird ? 24 + 33 * growth : 32) - (bird ? 10 : 7)*lift;
      const knee = hip + (x-hip)*.55 - (bird ? 11 : 9) - 3*lift;
      const mid = bird ? 15 + 17 * growth : 20;
      const r = bird ? 3 : 5;
      const color = near ? skin : shade;
      stroke(hip, bob+4, knee, mid, r+2, r, color);
      stroke(knee, mid, x, y, r, 2, color);
      oval(x+2, y, r+2, 3, ink);
      for (const toe of [-1, 1]) stroke(x, y-2, x+toe*9+3, y+1, 2, 1, near ? light : skin);
    }
  }
  feet(false);
  c.translate(0, bob);
  if (bird) {
    const neck = round(26 * (1 - growth));
    const tail = round(28 * (1 - growth));
    for (let i = 0; i < 3; i++) {
      const y = -24 + i*14 + 4*sin(t+i);
      stroke(-13, 1, -69+tail+i*6, y, 9, 1, i === 1 ? pigment : shade);
      dot(-65+tail+i*6, y, 3, tip);
    }
    stroke(11, -6, 27 + 8 * peck, -39 + neck + 20 * peck, 15, 9);
    shell(0, -3, 32 + 8 * (1-growth), 23);
    for (let i = 0; i < 5; i++) {
      const y = -10+i*6+2*sin(t*2);
      stroke(7, -9, -42+tail*.6+i*5, y, 10-i, 2, i%2 ? skin : shade);
      dot(-36+tail*.6+i*5, y, 2, pigment);
    }
    c.save();
    c.translate(28 + peck * 8, -41 + neck + peck * 20);
    c.rotate(peck * .62);
    c.translate(-28, 41);
    for (let i = 0; i < 3; i++) stroke(27, -48, -4+i*8+tail*.7, -56-i*6*growth, 5, 1, i===1 ? pigment : light);
    stroke(36, -39, 66-tail*.7, -33, 9, 1, light);
    stroke(39, -37, 61-tail*.7, -33, 2, 0, shade);
    shell(28, -41, 18, 15);
    eye(32, -43);
    c.restore();
  } else {
    for (let i = 0; i <= 29 + Math.round(26 * age); i++) {
      const y = 4+10*sin(i*.08)+i*.16*sin(t*3+i*.06);
      dot(-26-i, y, round(13-i*12/(29+26*age)), shade);
      dot(-26-i, y-2, round(11-i*11/(29+26*age)), i%10<3 ? light : skin);
    }
    for (let i = -4; i <= 4; i++) {
      const x = i*8, y = -20-13*age+Math.abs(i)*3;
      stroke(x, -8, x-7, y, 6, 1, shade);
      dot(x-7, y, 2, pigment);
    }
    shell(-3, 0, 42, 17);
    for (let i = -3; i <= 3; i++) dot(i*8, -4+3*sin(i), 3, pigment);
    shell(42, -7, 23, 15);
    stroke(53, -6, 72, -3, 10, 4);
    box(49, 0, 23, 2, ink);
    eye(46, -11);
  }
  c.translate(0, -bob);
  feet(true);
}
