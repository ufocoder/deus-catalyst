import { drawBranch } from './branches.ts';
import type { IceForm } from '../morphology';
import type { Appearance } from './appearance';
import { pixelBrush } from './specimen.ts';

const { sin, cos, PI, round, sqrt, abs } = Math;
const sides = [-1, 1];

// The young sprite faces right before its canvas is mirrored.
export function drawWalkerEye(c: CanvasRenderingContext2D, t: number, x: number, y: number, young = false) {
  const { oval, dot, box } = pixelBrush(c);
  const front = young ? 1 : -1;
  const r = young ? 6 : 8;
  const lid = Math.min(1, (1 + cos(t * 1.45)) * 30);
  const h = round(r * lid);
  oval(x, y, r + 3, h + 1, '#283363');
  if (h < 2) return;
  oval(x, y, r + 1, h, '#07182f');
  oval(x + front, y, r - 2, h - 1, '#1cbec3');
  oval(x + front, y + round(h * .3), r - 3, round(h * .5), '#76ffe3');
  oval(x + front * 2, y, young ? 2 : 3, h - 1, '#07182f');
  if (h >= 4) {
    dot(x + front * 4, y - 2, 1, '#ffffff');
    box(x - front, y + 2, 1, 1, '#b9fff4');
  }
}

// Draw in the same 180px specimen space as the other specialists. Juveniles
// inherit the parent's colours and scale, including the little signal spots.
export function drawIceForm(c: CanvasRenderingContext2D, t: number, form: IceForm, look: Appearance, grip = 0, age = 1, walking = false, pup?: number) {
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
    // A pleated skirt opens behind the two luminous combs.
    for (const d of sides) {
      for (let j = 0; j < 43 * age; j++) {
        const u = j / 43, x = d * (21 + j);
        const y = -14 + u * (24 + 6 * sin(beat - 3 * u));
        const r = (1 - u) * age * (25 + 4 * sin(19 * u));
        box(x, y - r - 1, 1, 2 * r + 3, ink);
        box(x, y - r, 1, 2 * r, j % 6 ? shade : skin);
        box(x, y - r, 1, 2, glow);
        box(x, y + r * .25, 1, 2, light);
      }
    }
    // Two freely trailing filaments carry a pulse out from the comb rows.
    for (const d of sides) {
      for (let i = 0; i < 96; i++) {
        const f = i / 95 * (.54 + .46 * age);
        const x = d * (13 + 36 * sin(f * 2.4) + f * 13 * cos(beat - f * 8));
        const y = 5 + f * 61 + f * 8 * sin(beat - f * 7);
        dot(x, y, 1, shade);
        dot(x, y, 0, sin(beat * 2 - f * 9) > .3 ? glow : light);
        if (i % 12 === 0) dot(x, y, 1, pigment);
        if (i === 95 && age > 0) {
          oval(x, y, 5 * age, 7 * age, shade);
          oval(x, y, 3 * age, 5 * age, glow);
          dot(x, y - 1, 1, pearl);
        }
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
    if (age > 0) {
      const pulse = 1 + .15 * sin(beat * 2);
      oval(0, -15, 14 * age, 21 * age, ink);
      oval(0, -15, 11 * age, 18 * age, blue);
      oval(0, -15, 7 * age * pulse, 13 * age * pulse, glow);
      oval(-2, -18, 3 * age, 7 * age, pearl);
    }
    // A continuous photosensitive belt carries the signal to the comb rows.
    for (let x = -w + 3; x <= w - 3; x++) {
      const y = -9 - 11 * (x / w) ** 2 + sin(beat + x * .12);
      box(x, y - 3, 1, 7, ink);
      box(x, y - 1, 1, 3, sin(x * .14 - beat * 2) > .3 ? pearl : glow);
    }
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
      const height = (50 - 8 * abs(j) + 5 * cos(j * PI)) * (.38 + .62 * age);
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
    for (let k = -2; k <= 2; k++) eye(k * 12, -5 + k * k * 1.6, 6 - abs(k));
    for (const d of sides) {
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
    // A low grazing animal. Paired chitin blades rake food back to the mouth.
    const sweep = Math.max(grip, .5 + .5 * sin(beat * 2));
    for (let j = 5; j >= 0; j--) {
      const x = -18 + j * 13, y = 3 + round(3 * sin(beat - j * .6));
      const h = 26 - j * 3;
      for (const side of sides) {
        const reach = 6 * cos(beat * 2 + j * 1.4);
        line(x, y, x + reach, y + side * (h + 9), 3, ink);
        line(x, y, x + reach, y + side * (h + 8), 2, blue);
        line(x + reach, y + side * (h + 8), x + reach + 6, y + side * (h + 13), 1, glow);
      }
      plate(x, y, 15, h);
      for (const side of sides) dot(x + 2, y + side * h * .55, 2, pigment);
    }
    for (const d of sides) {
      const length = 20 + 13 * age;
      for (let j = 0; j <= length; j++) {
        const u = j / length, x = -35 - j;
        const y = d * (10 + u * (23 - 20 * sweep) + 7 * sin(u * PI));
        const r = round(3 + 6 * sin(PI * u));
        box(x, y - r - 1, 1, 2 * r + 3, ink);
        box(x, y - r, 1, 2 * r, '#cb704c');
        box(x, y - r, 1, r, '#ffc477');
        if (j > length * .35 && j % 4 === 0) line(x, y, x + 1, y - d * (r + 4), 1, '#fff3c0');
      }
    }
    plate(-31, 0, 17, 21);
    for (const d of sides) {
      oval(-37, d * 9, 6, 4, dark);
      dot(-39, d * 9, 2, glow);
    }
    return;
  }

  if (form === 'iceWalker') {
    // Plant all six flippers in portraits. Only step during actual travel.
    const stride = beat * 1.65;
    const back = walking ? round(2 * cos(2 * stride)) : round(1.3 * sin(beat * .72));
    function feet(far: boolean) {
      for (let i = -1; i <= 1; i++) {
        const a = stride + (far ? PI : 0) + i * PI;
        const hip = i * 31 + (far ? 8 : -6);
        const x = hip + (walking ? round(8 * sin(a)) : far ? 3 : -2);
        const y = (far ? 37 : 42) - (walking ? round(11 * Math.max(0, cos(a))) : 0);
        const knee = hip + 11;
        line(hip, 5 + back, knee, 21, 8, ink);
        line(hip, 5 + back, knee, 21, 6, far ? shade : skin);
        line(knee, 21, x, y - 5, 6, ink);
        line(knee, 21, x, y - 5, 4, blue);
        if (!far) plate(knee, 21, 9, 7);
        oval(x, y - 2, 13, 5, ink);
        oval(x - 1, y - 3, 11, 3, far ? shade : light);
        for (let j = -1; j <= 1; j++) line(x + j * 7, y - 3, x + j * 7 - 4, y + 3, 1, pearl);
      }
    }
    feet(true);
    for (let j = 0; j < 5; j++) {
      const x = -32 + j * 16;
      const h = round((24 - 3 * (j - 2) ** 2) * (.48 + .52 * age));
      const y = back - 28 + (j - 2) ** 2 * 4;
      for (let i = 0; i < h + 8; i++) {
        const r = round(10 * i / h), u = x + round(.55 * (h - i));
        box(u - r - 1,y - h + i,2 * r + 3,1,ink);
        box(u - r,y - h + i,r + 1,1,glow);
        box(u + 1,y - h + i,r,1,blue);
      }
    }
    plate(0, back - 5, 54, 32);
    for (let i = 2; i >= -2; i--) {
      const y = back - 9 + i * i * 3;
      plate(i * 19, y, 14, 26 - i * i * 2);
      line(i * 19 - 7, y, i * 19 + 3, y + 7, 2, shade);
      line(i * 19 + 3, y + 7, i * 19 + 8, y, 1, glow);
    }
    feet(false);
    const y = back + 2 + round(grip * 6);
    plate(-46, y, 22, 16);
    drawWalkerEye(c, t, -52, y - 2);
    line(-65, y + 6, -57, y + 8, 1, shade);
    for (let i = 0; i < 3; i++) dot(-40 + i * 3, y + 2 - i * 2, 1, pearl);
    return;
  }

  if (form === 'deepSinger') return drawBranch(c, 'deepSinger', t, age, { grip });
  const wave = sin(beat);
  // A pup has a round chest, short paired paddles and a broad face from birth.
  const young = pup !== undefined;
  const length = young ? 29 + 10 * pup : 50;
  const headX = young ? -20 - 8 * pup : -37;
  const headY = (young ? -5 - 4 * pup : -12) + 2 * wave + grip * 10;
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
  const tail = 3 + (young ? 5 : 10) * sin(beat - 2);
  for (const d of sides) fin(length - 4, tail, young ? 11 + 4 * pup : 16 + 13 * age, d * (8 + 11 * age + wave * 4), 6);
  function limbs(far: boolean) {
    for (let j = 0; j < 2; j++) {
      const x = (-23 + j * 47 + (far ? -10 : 4)) * length / 50, a = beat + j * PI + (far ? PI : 0);
      if (young) {
        fin(x, 9, (far ? -18 : 12) + 6 * sin(a), 19 + 3 * pup - j * 6 + 4 * cos(a), 7 - j, far);
        continue;
      }
      fin(x, 7, (far ? -22 : 14) + 10 * sin(a) - grip * 14, 19 + 11 * age - j * 8 + 6 * cos(a), 7 - j, far);
    }
  }
  limbs(true);
  for (let i = 0; i <= 2 * length; i++) {
    const f = i / (2 * length), x = i - length;
    const r = 4 + (young ? 19 + pup * 2 : 23) * sqrt(4 * f * (1 - f)) * (1.4 - f);
    const y = headY * (1 - f) ** 3 + tail * f ** 3;
    const top = y - r, belly = y + r;
    box(x, top - 1, 1, 2 * r + 3, ink);
    box(x, top, 1, 2 * r, shade);
    box(x, top, 1, r * .34, skin);
    box(x, top, 1, 1, light);
    const cut = y + r * (.12 + .1 * sin(f * 14));
    box(x, cut, 1, belly - cut, light);
    box(x, cut + 1, 1, (belly - cut) * .38, pearl);
    if (i % (young ? 8 : 4) === 0) dot(x, y - r * (.48 + .27 * sin(i * 5)), i % 3 ? 1 : 0, i % 12 ? glow : pigment);
  }
  limbs(false);
  if (young) {
    plate(headX, headY, 21 + 2 * pup, 19 + 2 * pup);
    for (const d of sides) {
      eye(headX - 3 + d * 10, headY - 2, 5);
      oval(headX - 3 + d * 5, headY + 8, 8, 5, pearl);
      for (let j = 0; j < 2; j++) {
        const x = headX - 3 + d * 10, y = headY + 7 + j * 3;
        line(x, y, x + d * (8 + 5 * pup), y + j * 3 - 1 + wave, 0, glow);
      }
    }
    oval(headX - 3, headY + 5, 3, 2, dark);
    box(headX - 4, headY + 7, 2, 3, ink);
    if (pup > .5) for (const d of sides) dot(headX + d * 4, headY - 12, 1, glow);
    return;
  }
  plate(-37, headY, 25, 23);
  for (const d of sides) {
    eye(-42 + d * 12, headY - 3, 6);
    oval(-43 + d * 6, headY + 8, 9, 6, pearl);
    for (let j = 0; j < 3; j++) {
      const x = -43 + d * 10, y = headY + 7 + j * 2;
      for (let i = 0; i < 8 + 15 * age; i++)
        dot(x + i * d, y + i * (.3 * j - .33 + .09 * sin(beat + j)) + sin(i / 6), 0, glow);
    }
  }
  for (const d of sides) line(-43, headY + 10, -43 + d * 4, headY + 9, 0, shade);
  oval(-43, headY + 5, 4, 2, dark);
  box(-44, headY + 7, 2, 3, ink);
  for (let i = 0; i < 5; i++) dot(-42 + 4 * i, headY - 15 + i % 2, 1, i === 2 ? pigment : glow);
}
