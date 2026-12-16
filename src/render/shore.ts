import type { Appearance } from './appearance';
import { pixelBrush } from './specimen';

export function drawShoreForm(c: CanvasRenderingContext2D, mode: 'paws' | 'bird' | 'hoof', t: number, look: Appearance, heavy: boolean) {
  const { oval, dot, box } = pixelBrush(c);
  const { colors: [ink, shade, skin, light, tip], pigment } = look;
  const { sin, cos, round } = Math;
  const bulky = mode === 'hoof', bird = mode === 'bird';
  const beat = t * (bulky ? 2 : bird ? 4 : 5);
  const bob = round(2 * cos(beat * 2));
  if (heavy) c.scale(1.04, .84);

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
      const x = hip + (near ? -10 : 10) + 5*cos(phase);
      const y = (bird ? 57 : bulky ? 43 : 32) - 7*Math.max(0, sin(phase));
      const knee = bird ? x-11 : bulky ? x : x-12;
      const mid = bird ? 32 : 20;
      const r = bird ? 3 : bulky ? 9 : 5;
      const color = near ? skin : shade;
      stroke(hip, bob+4, knee, mid, r+2, r, color);
      stroke(knee, mid, x, y, r, bulky ? 8 : 2, color);
      oval(x+2, y, r+2, 3, ink);
      if (bulky) box(x-6, y-3, 15, 3, near ? light : skin);
      else for (const toe of [-1, 1]) stroke(x, y-2, x+toe*9+3, y+1, 2, 1, near ? light : skin);
    }
  }
  feet(false);
  c.translate(0, bob);
  if (bird) {
    for (let i = 0; i < 3; i++) {
      const y = -24 + i*14 + 4*sin(t+i);
      stroke(-13, 1, -69+i*6, y, 9, 1, i === 1 ? pigment : shade);
      dot(-65+i*6, y, 3, tip);
    }
    stroke(11, -6, 27, -39, 15, 9);
    shell(0, -3, 32, 23);
    for (let i = 0; i < 5; i++) {
      const y = -10+i*6+2*sin(t*2);
      stroke(7, -9, -42+i*5, y, 10-i, 2, i%2 ? skin : shade);
      dot(-36+i*5, y, 2, pigment);
    }
    for (let i = 0; i < 3; i++) stroke(27, -48, -4+i*8, -56-i*6, 5, 1, i===1 ? pigment : light);
    stroke(36, -39, 66, -33, 9, 1, light);
    stroke(39, -37, 61, -33, 2, 0, shade);
    shell(28, -41, 18, 15);
    eye(32, -43);
  } else if (bulky) {
    shell(-12, -9, 47, 34);
    for (let i = 0; i < 4; i++) {
      const x = -44+i*13, y = -30-i*2;
      stroke(x, y, x+6, y+15, 5, 1, shade);
      dot(x, y, 2, pigment);
    }
    shell(34, -13, 26, 26);
    for (let i = 0; i < 5; i++) {
      const x = 1+round(3*sin(t+i*.4)), y = -42+i*11;
      stroke(27, -19, x, y, 10, 4, i%2 ? shade : skin);
      dot(x, y, 3, pigment);
    }
    eye(43, -18);
    for (let i = 0; i <= 50; i++) {
      const x = 51+14*sin(i*.047)+i*.12*sin(t*2);
      const y = -6+i-14*(i/50)**5;
      dot(x, y, round(11-i*.13), shade);
      dot(x+1, y, round(9-i*.13), i%7===0 ? light : skin);
      if (i===50) for (const s of [-1,1]) stroke(x,y,x+s*6,y-7,3,1,pigment);
    }
    stroke(37, 2, 55, 17, 5, 1, tip);
  } else {
    for (let i = 0; i <= 55; i++) {
      const y = 4+10*sin(i*.08)+i*.16*sin(t*3+i*.06);
      dot(-26-i, y, round(13-i*.22), shade);
      dot(-26-i, y-2, round(11-i*.2), i%10<3 ? light : skin);
    }
    for (let i = -4; i <= 4; i++) {
      const x = i*8, y = -33+Math.abs(i)*4;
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
