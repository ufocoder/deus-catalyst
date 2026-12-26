import type { IceForm } from '../morphology';
import type { Appearance } from './appearance';
import { pixelBrush } from './specimen.ts';

const { sin, cos, PI, round, sqrt, abs } = Math;
const sides = [-1, 1];

// Draw in the same 180px specimen space as the other specialists. Juveniles
// inherit the parent's colours and scale, including the little signal spots.
export function drawIceForm(c: CanvasRenderingContext2D, t: number, form: IceForm, look: Appearance, grip = 0) {
  const { dot, box, oval } = pixelBrush(c);
  const { colors: [ink, shade, skin, light, pearl], pigment } = look;
  const dark = '#060e27', glow = '#73fff5', blue = '#1984bf';
  const beat = t * 1.8;
  function line(x: number, y: number, u: number, v: number, r: number, color: string) {
    const n = Math.ceil(Math.max(1, abs(u - x), abs(v - y)));
    for (let i = 0; i <= n; i++) dot(x + (u - x) * i / n, y + (v - y) * i / n, r, color);
  }
  function eye(x: number, y: number, r: number) {
    oval(x, y + 1, r + 2, r + 2, light);
    if (cos(t * 1.55) < -.992) return box(x - r, y, 2 * r, 2, dark);
    dot(x, y, r + 1, ink);
    dot(x, y, r, dark);
    oval(x, y + r * .55, r * .62, 1, blue);
    dot(x - r * .32, y - r * .44, r > 5 ? 2 : 1, pearl);
    dot(x + r * .5, y, 0, pearl);
  }
  function plate(x: number, y: number, w: number, h: number) {
    oval(x, y, w + 1, h + 1, ink);
    oval(x, y, w, h, shade);
    oval(x, y - h * .18, w - 1, h * .8, skin);
    oval(x - w * .1, y - h * .53, w * .72, h * .35, light);
    oval(x - w * .2, y - h * .72, w * .36, 1, pearl);
  }

  if (form === 'lightWeaver') {
    // Two freely trailing filaments carry a pulse out from the comb rows.
    for (const d of sides) {
      for (let i = 0; i < 96; i++) {
        const f = i / 95;
        const x = d * (13 + 36 * sin(f * 2.4) + f * 13 * cos(beat - f * 8));
        const y = 5 + f * 61 + f * 8 * sin(beat - f * 7);
        dot(x, y, 1, shade);
        dot(x, y, 0, sin(beat * 2 - f * 9) > .3 ? glow : light);
        if (i % 12 === 0) dot(x, y, 1, pigment);
      }
    }
    const w = 34 + 3 * sin(beat), h = 41 - 2 * sin(beat);
    oval(0, -16, w + 1, h + 1, glow);
    oval(0, -16, w, h, skin);
    oval(0, -15, w - 3, h - 2, shade);
    oval(0, -14, w * .58, h - 6, ink);
    for (let j = -3; j <= 3; j++) {
      for (let i = 1; i < 48; i++) {
        const f = PI * i / 48, x = sin(f) * w * j / 3, y = -16 - h * cos(f);
        const hue = [glow, pearl, '#ffb8e4', '#b49aff', light, blue][Math.floor(i / 3 + t * 4 + abs(j)) % 6];
        box(x - 1, y, 3, 2, hue);
      }
    }
    for (const d of sides) eye(10 * d, -12, 4);
    return;
  }

  if (form === 'crystalCrab') {
    for (const d of sides) {
      for (let i = 0; i < 3; i++) {
        const x = d * (59 - i * 7), y = 1 + i * 10 + 3 * sin(beat + i);
        const foot = x + d * (11 - i * 2);
        for (const [r, color] of [[4, ink], [3, skin], [1, light]] as const) {
          line(21 * d, 11, x, y, r, color);
          line(x, y, foot, 32 + i * 5, r - 1, color);
        }
        plate(x, y, 5, 5);
      }
    }
    for (let j = -3; j <= 3; j++) {
      const height = 50 - 8 * abs(j) + 5 * cos(j * PI);
      for (let i = 0; i < height; i++) {
        const x = j * (9 + i * .12), y = -8 - i;
        const r = round(Math.min(8, (height - i) * .55));
        box(x - r - 1, y, 2 * r + 3, 1, light);
        box(x - r, y, r, 1, i > height * .6 ? pearl : '#90dcff');
        box(x, y, r + 1, 1, i > height * .75 ? glow : '#8766d5');
        if (i === round(height * (.55 + .3 * sin(beat + j)))) box(x - r, y, 2 * r, 1, pearl);
      }
    }
    plate(0, 3, 40, 23);
    for (const d of sides) {
      eye(d * 19, -4, 7);
      const x = d * (48 - grip * 16), y = -13 + 4 * sin(beat + d) + grip * 27;
      line(d * 31, 12, x, y, 5, shade);
      plate(x, y, 14, 11);
      for (const jaw of sides) {
        const end = x + jaw * (6 + 4 * sin(beat * 2) - 5 * grip);
        line(x + jaw * 9, y - 3, end, y - 19, 3, ink);
        line(x + jaw * 9, y - 4, end, y - 19, 2, light);
      }
      box(d * 7, 10, 4, 2, pigment);
    }
    return;
  }

  if (form === 'iceBorer') {
    for (let i = 14; i >= 0; i--) {
      const f = i / 14, a = beat - i * .7;
      const x = -26 + f * 80 + 3 * sin(a), y = -18 + 46 * sin(f * 2.9) + 4 * sin(a);
      const r = 17 - f * 10;
      if (i % 2 === 0) {
        const dx = (r + 5) * cos(f * PI);
        line(x, y, x - dx, y + r + 6 + 3 * sin(a), 1, pigment);
      }
      plate(x, y, r, r);
      dot(x + 4, y - 3, 1, glow);
    }
    const x = -26 + 3 * sin(beat), y = -18 + 4 * sin(beat);
    for (let i = 0; i < 46; i++) {
      const r = round(12 * (1 - i / 46));
      box(x - 9 - i, y - i * .59 - r, 1, r * 2 + 1, '#a35b36');
      box(x - 9 - i, y - i * .59 - r, 1, r * (1.2 + .6 * sin(i * .6 + t * 6)), '#ffbd62');
      box(x - 9 - i, y - i * .59 - r, 1, 2, pearl);
    }
    plate(x, y, 21, 17);
    eye(x - 8, y, 5);
    eye(x + 9, y, 5);
    return;
  }

  const walker = form === 'iceWalker', deep = form === 'deepSinger';
  const wave = sin(beat);
  const headY = (walker ? -17 : deep ? -4 : -12) + 2 * wave + grip * 10;
  // Taper the fins along a curved stroke. The far pair passes behind the body.
  function fin(x: number, y: number, dx: number, dy: number, width: number, far = false) {
    const n = Math.ceil(Math.hypot(dx, dy) * 1.5);
    // Lay down the whole outline before filling it so strokes do not stripe each other.
    for (let pass = 0; pass < (far ? 2 : 3); pass++) {
      for (let i = 0; i <= n; i++) {
        const f = i / n, r = (1 - f) * 3 + width * sin(f * PI);
        const u = x + f * dx, v = y + f * dy + 3 * sin(f * PI);
        if (!pass) oval(u, v, r + 1, r * .75 + 1, ink);
        else if (pass === 1) oval(u, v, r, r * .75, far ? shade : skin);
        else dot(u, v - r * .44, r > 4 ? 1 : 0, light);
      }
    }
  }
  const tail = walker ? 9 : 3 + 10 * sin(beat - 2);
  if (!walker) for (const d of sides) fin(46, tail, 29, d * (19 + wave * 4), 6);
  else fin(31, 5, 33, 14, 6);
  function limbs(far: boolean) {
    for (let j = 0; j < (deep ? 1 : 2); j++) {
      const x = -23 + j * 47 + (far ? -10 : 4), a = beat + j * PI + (far ? PI : 0);
      if (walker) {
        const end = x + sin(a) * 6, y = 39 - Math.max(0, cos(a)) * 4;
        fin(x, 6, end - x, y - 6, 8, far);
        oval(end - 2, y, 9, 4, far ? shade : light);
        for (let k = 0; k < 3; k++) box(end - 10 + k * 4, y, 2, 4, dark);
      } else fin(x, 7, (far ? -22 : 14) + 10 * sin(a) - grip * 14, 30 - j * 8 + 6 * cos(a), 7 - j, far);
    }
  }
  limbs(true);
  for (let i = 0; i <= 100; i++) {
    const f = i / 100, x = i - 50;
    const r = 4 + (deep ? 26 : 23) * sqrt(4 * f * (1 - f)) * (1.4 - f);
    const y = headY * (1 - f) ** 3 + tail * f ** 3;
    const top = y - r, belly = y + r;
    box(x, top - 1, 1, 2 * r + 3, ink);
    box(x, top, 1, 2 * r, shade);
    box(x, top, 1, r * .34, skin);
    box(x, top, 1, 1, light);
    const cut = y + r * (.12 + .1 * sin(f * 14)) + (walker ? i % 4 : 0);
    box(x, cut, 1, belly - cut, deep ? skin : light);
    if (!deep) box(x, cut + 1, 1, (belly - cut) * .38, pearl);
    if (i % 4 === 0) dot(x, y - r * (.48 + .27 * sin(i * 5)), i % 3 ? 1 : 0, i % 12 ? glow : pigment);
    if (walker && i % 3 === 0) box(x, top - 1 - i % 5, 2, 6, light);
  }
  limbs(false);
  if (deep) {
    plate(-39, headY, 29, 22);
    eye(-45, headY - 5, 4);
    for (let j = 0; j < 5; j++) line(-62 + j * 4, headY + 9, -53 + j * 4, headY + 16, 1, shade);
    line(-67, headY + 3, -33, headY + 9, 1, ink);
    for (let j = 0; j < 4; j++) dot(-19 + j * 5, 10 + 2 * j, 2, sin(beat * 2 - j) > 0 ? glow : blue);
    return;
  }
  plate(-37, headY, 25, 23);
  for (const d of sides) {
    eye(-42 + d * 12, headY - 3, 6);
    oval(-43 + d * 6, headY + 8, 9, 6, pearl);
    for (let j = 0; j < 3; j++) {
      const x = -43 + d * 10, y = headY + 7 + j * 2;
      for (let i = 0; i < 23; i++)
        dot(x + i * d, y + i * (.3 * j - .33 + .09 * sin(beat + j)) + sin(i / 6), 0, glow);
    }
  }
  for (const d of sides) line(-43, headY + 10, -43 + d * 4, headY + 9, 0, shade);
  oval(-43, headY + 5, 4, 2, dark);
  box(-44, headY + 7, 2, 3, ink);
  for (let i = 0; i < 5; i++) dot(-42 + 4 * i, headY - 15 + i % 2, 1, i === 2 ? pigment : glow);
}
