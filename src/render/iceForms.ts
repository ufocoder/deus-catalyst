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
export function drawIceForm(c: CanvasRenderingContext2D, t: number, form: IceForm, look: Appearance, grip = 0, age = 1, walking = false, pup?: number, portrait = false) {
  const { dot, box, oval } = pixelBrush(c);
  const {
    colors: [ink, shade, skin, light, pearl],
    pigment,
  } = look;
  const dark = '#060e27',
    glow = '#73fff5',
    blue = '#1984bf';
  const beat = t * 1.8;
  function line(x: number, y: number, u: number, v: number, r: number, color: string) {
    const n = Math.ceil(Math.max(1, abs(u - x), abs(v - y)));
    for (let i = 0; i <= n; i++) dot(x + ((u - x) * i) / n, y + ((v - y) * i) / n, r, color);
  }
  function eye(x: number, y: number, r: number) {
    oval(x, y + 1, r + 2, r + 2, light);
    if (!portrait && cos(t * 1.55) < -0.992) return box(x - r, y, 2 * r, 2, dark);
    dot(x, y, r + 1, ink);
    dot(x, y, r, dark);
    oval(x, y + r * 0.55, r * 0.62, 1, blue);
    dot(x - r * 0.32, y - r * 0.44, r > 5 ? 2 : 1, pearl);
    dot(x + r * 0.5, y, 0, pearl);
  }
  function plate(x: number, y: number, w: number, h: number) {
    oval(x, y, w + 1, h + 1, ink);
    oval(x, y, w, h, shade);
    oval(x, y - h * 0.18, w - 1, h * 0.8, skin);
    oval(x - w * 0.1, y - h * 0.53, w * 0.72, h * 0.35, light);
    oval(x - w * 0.2, y - h * 0.72, w * 0.36, 1, pearl);
  }

  if (form === 'lightWeaver') {
    // A pleated skirt opens behind the two luminous combs.
    for (const d of sides) {
      for (let j = 0; j < 43 * age; j++) {
        const u = j / 43,
          x = d * (21 + j);
        const y = -14 + u * (24 + 6 * sin(beat - 3 * u));
        const r = (1 - u) * age * (25 + 4 * sin(19 * u));
        box(x, y - r - 1, 1, 2 * r + 3, ink);
        box(x, y - r, 1, 2 * r, j % 6 ? shade : skin);
        box(x, y - r, 1, 2, glow);
        box(x, y + r * 0.25, 1, 2, light);
      }
    }
    // Two freely trailing filaments carry a pulse out from the comb rows.
    for (const d of sides) {
      for (let i = 0; i < 96; i++) {
        const f = (i / 95) * (0.54 + 0.46 * age);
        const x = d * (13 + 36 * sin(f * 2.4) + f * 13 * cos(beat - f * 8));
        const y = 5 + f * 61 + f * 8 * sin(beat - f * 7);
        dot(x, y, 1, shade);
        dot(x, y, 0, sin(beat * 2 - f * 9) > 0.3 ? glow : light);
        if (i % 12 === 0) dot(x, y, 1, pigment);
        if (i === 95 && age > 0) {
          oval(x, y, 5 * age, 7 * age, shade);
          oval(x, y, 3 * age, 5 * age, glow);
          dot(x, y - 1, 1, pearl);
        }
      }
    }
    const w = 34 + 3 * sin(beat),
      h = 41 - 2 * sin(beat);
    oval(0, -16, w + 1, h + 1, glow);
    oval(0, -16, w, h, skin);
    oval(0, -15, w - 3, h - 2, shade);
    oval(0, -14, w * 0.58, h - 6, ink);
    for (let j = -3; j <= 3; j++) {
      for (let i = 1; i < 48; i++) {
        const f = (PI * i) / 48,
          x = (sin(f) * w * j) / 3,
          y = -16 - h * cos(f);
        const hue = [glow, pearl, '#ffb8e4', '#b49aff', light, blue][Math.floor(i / 3 + t * 4 + abs(j)) % 6];
        box(x - 1, y, 3, 2, hue);
      }
    }
    if (age > 0) {
      const pulse = 1 + 0.15 * sin(beat * 2);
      oval(0, -15, 14 * age, 21 * age, ink);
      oval(0, -15, 11 * age, 18 * age, blue);
      oval(0, -15, 7 * age * pulse, 13 * age * pulse, glow);
      oval(-2, -18, 3 * age, 7 * age, pearl);
    }
    // A continuous photosensitive belt carries the signal to the comb rows.
    for (let x = -w + 3; x <= w - 3; x++) {
      const y = -9 - 11 * (x / w) ** 2 + sin(beat + x * 0.12);
      box(x, y - 3, 1, 7, ink);
      box(x, y - 1, 1, 3, sin(x * 0.14 - beat * 2) > 0.3 ? pearl : glow);
    }
    return;
  }

  if (form === 'crystalCrab') {
    for (const d of sides) {
      for (let i = 0; i < 3; i++) {
        const x = d * (59 - i * 7),
          y = 1 + i * 10 + 3 * sin(beat + i);
        const foot = x + d * (11 - i * 2);
        for (const [r, color] of [
          [4, ink],
          [3, skin],
          [1, light],
        ] as const) {
          line(21 * d, 11, x, y, r, color);
          line(x, y, foot, 32 + i * 5, r - 1, color);
        }
        plate(x, y, 5, 5);
      }
    }
    for (let j = -3; j <= 3; j++) {
      const height = (50 - 8 * abs(j) + 5 * cos(j * PI)) * (0.38 + 0.62 * age);
      for (let i = 0; i < height; i++) {
        const x = j * (9 + i * 0.12),
          y = -8 - i;
        const r = round(Math.min(8, (height - i) * 0.55));
        box(x - r - 1, y, 2 * r + 3, 1, light);
        box(x - r, y, r, 1, i > height * 0.6 ? pearl : '#90dcff');
        box(x, y, r + 1, 1, i > height * 0.75 ? glow : '#8766d5');
        if (i === round(height * (0.55 + 0.3 * sin(beat + j)))) box(x - r, y, 2 * r, 1, pearl);
      }
    }
    plate(0, 3, 40, 23);
    for (let k = -2; k <= 2; k++) eye(k * 12, -5 + k * k * 1.6, 6 - abs(k));
    for (const d of sides) {
      const x = d * (48 - grip * 16),
        y = -13 + 4 * sin(beat + d) + grip * 27;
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
    const sweep = Math.max(grip, 0.5 + 0.5 * sin(beat * 2));
    // A translucent fan opens behind the last tergite.
    for (const d of sides) {
      for (let i = 0; i < 24; i++) {
        const f = i / 24, x = 45 + i;
        const y = 2 + d * (2 + f * (12 + 4 * cos(beat * .8)));
        const w = round(8 * sin(PI * f) ** .68);
        box(x, y - w - 1, 1, 2 * w + 3, ink);
        box(x, y - w, 1, 2 * w + 1, '#297baf');
        box(x, y - w, 1, w + 1, '#51d4dd');
        box(x, y - 1, 1, 1, pearl);
      }
    }
    for (let j = 5; j >= 0; j--) {
      const x = -18 + j * 13,
        y = 3 + round(3 * sin(beat - j * 0.6));
      const h = 26 - j * 3;
      for (const side of sides) {
        const reach = 6 * cos(beat * 2 + j * 1.4);
        line(x, y, x + reach, y + side * (h + 9), 3, ink);
        line(x, y, x + reach, y + side * (h + 8), 2, blue);
        for (let i = 0; i <= 12; i++) {
          const f = i / 12, u = x + reach + f * 10, v = y + side * (h + 6 + 9 * f + 3 * sin(f * PI));
          const r = round(3 * (1 - f));
          box(u, v - r, 1, 2 * r + 1, shade);
          box(u, v - side * r, 1, 2, glow);
        }
      }
      plate(x, y, 15, h);
      // Curved ridges echo the shell and meet along a pearly dorsal seam.
      for (const side of sides) {
        for (let i = 0; i < h - 2; i++) {
          const u = i / h, v = y + side * i;
          const ridge = x + round(10 - 13 * u * u);
          box(ridge - 4, v, 5, 1, side < 0 ? '#439bd5' : '#3e5eaa');
          box(ridge, v, 2, 1, side < 0 ? pearl : light);
          if (i > 2) box(ridge - 7, v, 1, 1, shade);
        }
        const u = x + 2, v = y + side * h * .56;
        dot(u, v, 3, ink); dot(u, v, 2, cos(beat - j * .75) > .4 ? glow : '#46aac7');
        box(u - 1, v - 1, 2, 1, pearl);
      }
      oval(x + 6, y, 5, 3, shade);
      oval(x + 6, y - 1, 4, 2, glow);
      box(x + 3, y - 2, 4, 1, pearl);
    }
    for (const d of sides) {
      const length = 20 + 13 * age;
      for (let j = 0; j <= length; j++) {
        const u = j / length,
          x = -35 - j;
        const y = d * (10 + u * (23 - 20 * sweep) + 7 * sin(u * PI));
        const r = round(3 + 6 * sin(PI * u));
        box(x, y - r - 1, 1, 2 * r + 3, ink);
        box(x, y - r, 1, 2 * r, '#cb704c');
        box(x, y - r, 1, r, '#ffc477');
        box(x, y + d * (r - 1), 1, 2, '#ff934d');
        box(x, y + d * (r - 3), 1, 1, '#fff6bb');
        if (j > length * .28) {
          const tooth = round((j % 5) * 1.1);
          line(x, y - d * 2, x, y - d * (r + tooth), 0, '#ffcd79');
          box(x, y - d * (r + tooth), 1, 2, '#fffadb');
        }
      }
    }
    plate(-31, 0, 17, 21);
    for (const d of sides) {
      line(-38, d * 16, -29, d * 12, 2, shade);
      line(-37, d * 16, -28, d * 12, 0, pearl);
      oval(-37, d * 8, 7, 5, ink);
      oval(-38, d * 8, 5, 4, glow);
      oval(-39, d * 8, 2, 3, dark);
      dot(-40, d * 8 - 2, 1, pearl);
      for (let j = 0; j < 3; j++)dot(-27 + j * 2, d * (5 + j * 3), 1, glow);
    }
    return;
  }

  if (form === 'iceWalker') {
    // Plant all six flippers in portraits. Only step during actual travel.
    const stride = beat * 1.65;
    const back = walking ? round(2 * cos(2 * stride)) : round(1.3 * sin(beat * 0.72));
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
        if (!far) {
          plate(knee, 21, 10, 8);
          line(knee - 5, 21, knee + 2, 24, 1, blue);
          dot(knee + 3, 23, 1, glow);
          line(knee - 3, 27, x - 2, y - 6, 1, light);
        }
        oval(x, y - 2, 13, 5, ink);
        oval(x - 1, y - 3, 11, 3, far ? shade : light);
        for (let j = -1; j <= 1; j++) {
          const u = x + j * 7;
          line(u, y - 3, u - 3, y + 1, 2, far ? shade : blue);
          line(u, y - 3, u - 4, y + 2, 1, far ? skin : light);
          box(u - 6, y + 2, 3, 1, pearl);
        }
      }
    }
    feet(true);
    for (let j = 0; j < 5; j++) {
      const x = -32 + j * 16;
      const h = round((24 - 3 * (j - 2) ** 2) * (0.48 + 0.52 * age));
      const y = back - 28 + (j - 2) ** 2 * 4;
      for (let i = 0; i < h + 8; i++) {
        const r = round((10 * i) / h),
          u = x + round(0.55 * (h - i));
        box(u - r - 1, y - h + i, 2 * r + 3, 1, ink);
        box(u - r, y - h + i, r + 1, 1, glow);
        box(u + 1, y - h + i, r, 1, blue);
        if (r > 2) {
          box(u - r, y - h + i, 2, 1, pearl);
          box(u + 1, y - h + i, r * .45, 1, '#55ccf4');
        }
      }
    }
    plate(0, back - 5, 54, 32);
    for (let i = 2; i >= -2; i--) {
      const y = back - 9 + i * i * 3;
      plate(i * 19, y, 14, 26 - i * i * 2);
      const u = i * 19;
      for (let j = -13; j <= 12; j++) {
        const x = u + round(8 - j * j / 34);
        box(x - 1, y + j, 3, 1, blue);
        box(x - 2, y + j, 1, 1, glow);
      }
      line(u - 8, y - 10, u - 2, y - 15, 1, pearl);
      for (let j = 0; j < 3; j++)dot(u - 6 + j * 4, y - 4 + j, 1, j === 1 ? glow : light);
      line(i * 19 - 7, y, i * 19 + 3, y + 7, 2, shade);
      line(i * 19 + 3, y + 7, i * 19 + 8, y, 1, glow);
    }
    feet(false);
    const y = back + 2 + round(grip * 6);
    plate(-46, y, 22, 16);
    line(-63, y - 10, -49, y - 14, 1, pearl);
    line(-42, y - 10, -34, y - 5, 1, blue);
    drawWalkerEye(c, t, -52, y - 2);
    line(-65, y + 6, -57, y + 8, 1, shade);
    for (let i = 0; i < 3; i++) dot(-40 + i * 3, y + 2 - i * 2, 1, pearl);
    return;
  }

  if (form === 'deepSinger') return drawBranch(c, 'deepSinger', t, age, { grip });
  // Two extra larval poses share the existing habitat and feeding turns.
  const n = pup === undefined ? 25 + age * 14 : 22 + pup;
  const grow = (a: number, z: number) => Math.max(0, Math.min(1, (n - a) / (z - a)));
  const hatch = grow(21, 25),
    swim = grow(22, 31),
    adult = grow(26, 39),
    wave = sin(beat),
    fork = grow(23, 30);
  const l = 20 + round(14 * hatch + 10 * swim + 4 * adult),
    hx = -l * 0.82,
    hy = -4 - 13 * swim + 2 * wave + grip * 10,
    tail = 3 + sin(beat - 2) * (4 + 5 * swim);
  function blade(x: number, y: number, dx: number, dy: number, w: number, col: string, curve = 0) {
    const size = Math.hypot(dx, dy),
      cs = dx / size,
      sn = dy / size;
    for (let layer = 0; layer < 3; layer++)
      for (let i = 0; i <= Math.ceil(size); i++) {
        const u = i / Math.ceil(size),
          a = sin(PI * u),
          r = round(2 * (1 - u) + w * Math.pow(a, 0.81) * (1.13 - 0.46 * u));
        const X = x + dx * u - sn * curve * a,
          Y = y + dy * u + cs * curve * a;
        if (!layer) dot(X, Y, r + 1, ink);
        else if (layer === 1) dot(X, Y, r, col);
        else {
          dot(X + sn * r * 0.45, Y - cs * r * 0.45, round(0.37 * r), light);
          if (u > 0.84) dot(X, Y, round(r * 0.69), glow);
        }
      }
  }
  if (n < 22) {
    for (const d of sides) {
      for (let i = 0; i < 8; i++) {
        const x = i * 7 - 27,
          y = d * (16 - abs(i - 3) * 2);
        const u = x + 6 + wave * 3,
          v = y + d * 13;
        line(x, y, u, v, 1, blue);
        dot(u, v, 1, glow);
      }
      blade(-7, 8 * d, 12, 22 * d + wave * 3, 5, skin, d * 3);
      blade(13, 6 * d, 9, 15 * d - wave * 2, 4, skin);
    }
    blade(20, 0, 20, wave * 8, 9, skin);
    oval(0, 0, 33, 19, ink);
    oval(0, 0, 31, 17, '#fac575');
    oval(0, 0, 30, 16, blue);
    oval(-2, 0, 25, 13, shade);
    for (let j = 0; j < 5; j++)
      for (const d of sides) {
        const x = -13 + j * 7,
          y = d * (8 - abs(j - 2) * 2);
        dot(x, y, 3, skin);
        dot(x - 1, y, 1, glow);
      }
    plate(-20, 0, 13, 14);
    for (const d of sides) eye(-23, d * 6, 3);
    dot(1, 0, 5, light);
    dot(1, 0, 3, pigment);
    return;
  }
  const rear = grow(25, 36),
    bulk = grow(23, 39);
  function paw(x: number, y: number, dx: number, dy: number, w: number, far: boolean) {
    const size = Math.hypot(dx, dy),
      cs = dx / size,
      sn = dy / size;
    for (let pass = 0; pass < 3; pass++)
      for (let i = 0; i <= Math.ceil(size); i++) {
        const f = i / Math.ceil(size),
          a = sin(PI * f),
          r = round(w * (0.48 + 0.38 * f + 0.25 * a));
        const X = x + cs * i - sn * 3 * a,
          Y = y + sn * i + cs * 3 * a;
        if (!pass) dot(X, Y, r + 1, ink);
        else if (pass === 1) dot(X, Y, r, far ? shade : skin);
        else if (!far) dot(X + sn * r * 0.58, Y - cs * r * 0.58, round(0.29 * r), light);
      }
    for (let j = -1; j <= 1; j++) {
      const u = x + dx - j * w * 0.53 * sn,
        v = y + dy + j * w * 0.53 * cs;
      line(u - 4 * cs, v - 4 * sn, u + cs * (j + 2), v + sn * (j + 2), 0, far ? ink : shade);
    }
  }
  const rem = 1 - grow(26, 35);
  if (n <= 24) blade(l - 6, tail, 11 + 6 * hatch, 2 * wave, 7 - 3 * hatch, skin);
  if (n >= 22.5 && rem > 0)
    for (const d of sides)
      blade(
        l - 7,
        tail,
        6 + round(17 * rem * swim),
        d * rem * ((n === 22.5 ? 3 : 5) + fork * 9 + 2 * wave),
        2 + 3 * rem,
        skin,
        -d * 2,
      );
  {
    const a = beat + PI;
    for (const sign of [-1, 1])
      paw(
        l * (0.53 + 0.27 * rear),
        8 + (tail - 8) * rear,
        8 + 21 * rear + sign * 3 * sin(a),
        14 * (1 - rear) + sign * (5 + 5 * rear) + 3 * cos(a + sign),
        4 + 4 * rear,
        sign < 0,
      );

    paw(-l * 0.54, 7, -9 - 5 * swim + 5 * sin(a), 13 + 12 * swim + 4 * cos(a), 4 + 5 * bulk, true);
  }

  for (let i = 0; i <= 2 * l; i++) {
    const u = i / (2 * l),
      x = i - l,
      y = hy * (1 - u) ** 3 + tail * u ** 3 + bulk * 5 * sin(PI * u);
    const r = 4 + (14 + 4 * hatch + 7 * bulk) * sqrt(4 * u * (1 - u)) * (1.3 - 0.59 * u);
    box(x, y - r - 1, 1, r * 2 + 3, ink);
    box(x, y - r, 1, 2 * r, shade);
    box(x, y - r, 1, r * (0.42 + 0.69 * bulk), skin);
    box(x, y - r, 1, 2, light);
    const cut = y + r * 0.15 + 2 * sin(14 * u);
    box(x, cut, 1, y + r - cut, light);
    box(x, cut + 1, 1, (y + r - cut) * 0.55, pearl);
  }
  for (let i = 0; i < 14; i++) {
    const f = i / 14,
      x = l * (-0.3 + 1.12 * f),
      y = -5 + sin(i * 4.5) * (8 - 4 * f) + tail * f * f;
    oval(x, y, i % 3 === 0 ? 2 : 1, 1, i % 3 ? shade : light);
  }

  paw(-l * 0.37, 7, 9 + 14 * bulk + 6 * sin(beat), 12 + 18 * bulk + 4 * cos(beat), 5 + 5 * bulk, false);
  if (n <= 24) {
    for (const d of sides)
      for (let j = 0; j < 3; j++) {
        const x = -5 + j * 7,
          y = d * (16 - j * 2),
          z = y + d * (9 - 6 * hatch + sin(t * 3 + j));
        line(x, y, x + 4, z, 1, blue);
        dot(x + 4, z, 1, glow);
      }
  }
  const face = 14 + 5 * hatch + 5 * swim;
  plate(hx, hy, face, face - 2);
  for (const d of sides) {
    eye(hx - 3 + d * (face * 0.48 + 1), hy - 3, 4 + round(2 * hatch));
    oval(hx - 3 + d * 5, hy + 7, 6 + 4 * swim, 4 + 3 * swim, pearl);
    for (let j = 0; j < 3; j++) {
      const x = hx - 4 + d * 9,
        y = hy + 5 + j * 2;
      const len = 6 + round(6 * hatch + 6 * swim + 5 * adult);
      for (let i = 0; i < len; i++) dot(x + d * i, y + (j - 1) * i * 0.29 + sin(i * 0.18 + beat + j), 0, glow);
    }
  }
  if (n > 24) for (let j = -1; j <= 1; j++) dot(hx - 3 + j * 5, hy - 13 + j * j, 1 + round(adult), glow);
  const smallFace = portrait && n >= 25;
  oval(hx - 3, hy + 5, smallFace ? 4 : 3, smallFace ? 3 : 2, dark);
  box(hx - 4, hy + 6, 2, 3, ink);
  for (const d of sides) line(hx - 3, hy + 9, hx - 3 + 4 * d, hy + 10, 0, ink);
}
