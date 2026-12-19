import { msg } from '../../locales/index.ts';
import { bodyForm } from '../../morphology';
import type { SpecimenState } from '../specimen';
import { filmCreature } from './filmCreature';
import { filmArt, W, H } from './landscape';
const { PI, sin, cos, abs, round: r, min, max, pow, sqrt, floor } = Math;

export function firstShore(c: CanvasRenderingContext2D, specimen: SpecimenState) {
  const {
    box,
    oval,
    pixel,
    line,
    glow,
    grad,
    sky,
    alpha,
    ridge,
    spire,
    grass,
    vignette,
    bake,
    flare,
    noise,
    rand,
    smooth,
    clamp,
    mix,
  } = filmArt(c);
  const rays = 5 + (Math.floor(specimen.home.terrainSeed) % 3);
  const visitor =
    bodyForm(specimen.home, specimen.biology) === msg.forms.star ? undefined : filmCreature(c, specimen);
  function star(x: number, y: number, t: number, walk: number, dry: number, reach: number, cam: number) {
    const arms = [];
    for (let i = 0; i < rays; i++) {
      const p = t * 6 + i * PI,
        a = (i * 2 * PI) / rays + sin(t * 2) * 0.034,
        dx = cos(a),
        dy = sin(a) * 0.8,
        ground = i === 1 || i === 2;
      const len = 43 + (i === 0 ? reach * 9 : 0);
      const pts = [];
      for (let j = 0; j <= len; j++) {
        const f = j / len,
          bend = sin(PI * f),
          wave = sin(4 * t + i * 0.83 - f * 3);
        let X = x + j * dx + -dy * wave * 3 * bend + (ground ? -walk * 10 * cos(p) * f : f * wave * 1.35);
        let Y = y + j * dy + dx * wave * (f * 4) + 0.04 * j * dx;
        if (ground) Y = mix(Y, mix(y, shore(X + cam) - 6 - 10 * max(0, sin(p)) * walk, f) + 3 * bend, dry);
        if (i === 0) Y += reach * f * 9;
        pts.push([r(X), r(Y)]);
      }
      arms.push(pts);
    }
    for (let pass = 0; pass < 2; pass++)
      for (let i = 0; i < arms.length; i++) {
        let a = arms[i],
          n = a.length - 1,
          bright = i > rays / 2;
        for (let j = 4; j <= n; j++) {
          let f = j / n,
            [u, v] = a[j],
            w = 4.8 + 3.9 * f + 2.7 * sin(PI * f);
          if (j > n - 7) w *= sqrt(1 - ((j - n + 7) / 7.4) ** 2);
          if (!pass) oval(u, v, w + 1.6, w * 0.83 + 2, '#170e2a');
          else {
            oval(u, v, w, w * 0.84 + 1, '#75253c');
            oval(u, v - 1, w - 0.5, w * 0.81, bright ? '#ffb03f' : '#ed6837');
            oval(u, v - 1, w - 1.6, w * 0.68, f > 0.55 ? '#b04432' : '#551737');
            if (f < 0.6) oval(u, v - 1, w - 2, w * 0.55, '#301331');
          }
        }
        if (pass) {
          for (let j = 8; j < 25; j += 5) {
            let [u, v] = a[j];
            oval(u, v, 2, 1.4, '#ff9342');
            pixel(u, v - 1, '#fff5b0');
          }
          let [u, v] = a[n - 9];
          oval(u, v, 7, 5.8, '#743332');
          oval(u, v - 1, 6, 5, '#ffdb72');
          oval(u, v - 1, 5, 4, '#fff5ba');
          let blink = 1 - smooth(0.05, 0.0, abs(sin(t * 1.34 + 0.035 * i)));
          oval(u + 1, v, 4, max(1, 4 * blink), '#10132a');
          box(u + 2, v - 2, 2, 1, '#d7fafd');
          pixel(u, v + 1, '#518095');
          for (let j = n - 7; j < n; j++) {
            let [u, v] = a[j];
            pixel(u + 2, v - 3, '#ffdd72');
          }
        }
      }
    oval(x, y, 11, 8, '#b13e2d');
    oval(x, y - 1, 9, 7, '#ff9132');
    oval(x, y - 1, 6, 4, '#ffdb79');
    oval(x, y, 4, 3, '#36172a');
    for (let i = 0; i < rays; i++) {
      let a = (i * 2 * PI) / rays + 0.5;
      let u = x + 13 * cos(a),
        v = y + 10 * sin(a);
      oval(u, v, 2, 1.6, '#ffe295');
      pixel(u, v, '#fffbe6');
    }
  }
  const shore = (u: number) => 211 - 0.2 * (u - 110) - 6 * smooth(220, 270, u) + 2 * sin(u * 0.035);
  const sunset = bake(() => {
    sky(false);
    ridge(118, 38, '#b64f58', '#f58762', 70, 66);
    ridge(119, 28, '#75345a', '#ae515c', 46, 33);
    for (let [x, y, w] of [
      [60, 71, 7],
      [42, 50, 14],
      [115, 90, 8],
      [382, 58, 14],
      [329, 80, 7],
      [360, 75, 10],
    ])
      spire(x, y, 125 - y, w, ['#512149', '#752746', '#b4414a', '#ff9460'], x);
    grad(116, H, [
      [0, '#ffba73'],
      [0.11, '#bd5670'],
      [0.33, '#704061'],
      [0.72, '#302347'],
      [1, '#130f27'],
    ]);
    for (let i = 0; i < 900; i++) {
      let x = rand(i) * W,
        y = 116 + rand(i + 130) * 62;
      alpha(rand(i) * 0.45, () => box(x, y, rand(i + 960) * 14, 1, '#ffa77c'));
    }
  });
  const shoreRock = bake(() => {
    for (let x = 0; x < 600; x++) {
      let y = shore(x);
      box(x, y, 1, 145, '#161029');
      box(x, y, 1, 12 + noise(x / 8) * 10, '#392047');
      box(x, y, 1, 7 + rand(x) * 6, '#743046');
      box(x, y, 1, 2 + noise(x / 7) * 4, '#bb4944');
      box(x, y, 1, rand(x) + 1.2, '#ffa45e');
      for (let j = 0; j < 20; j++) {
        let u = rand(j + x * 30);
        if (u > 0.72) box(x, y + rand(x * 20 + j + 8) * 47, 1 + u * 3, 1, j % 3 ? '#220e2985' : '#e65b483b');
      }
    }
    for (let i = 0; i < 130; i++) {
      let x = rand(i) * 600,
        y = shore(x) + 5 + rand(i + 56) * 23,
        w = 1 + rand(i * 3) * 6;
      oval(x, y, w, w * 0.5, '#21152f');
      box(x - w * 0.55, y - w * 0.5, w * 0.9, 1, '#9b4352');
    }
    for (let i = 0; i < 22; i++) grass(455 + i * 6, shore(455 + i * 6), 1, 4 * i);
  }, 600);
  const waterline = new Float32Array(W);
  const seabed = new Float32Array(W);
  const scanline = new Uint8ClampedArray(W * 4);
  function tide(t: number) {
    c.drawImage(sunset, 0, 0);
    let run = smooth(1, 8.65, t),
      cam = r(134 * run),
      X = 94 + 316 * run,
      x = X - cam;
    let sea = 119 + 85 * smooth(1, 6, t) + 6 * sin(3 * t) + 6 * sin(1.65 * t),
      surface = (u: number) =>
        sea + 2.6 * sin(0.072 * (u + cam) + 2.4 * t) + 1.2 * sin(0.19 * (u + cam) - t * 4);
    for (let i = 0; i < 160; i++) {
      let x = 267 + (rand(i) - 0.5) * (12 + rand(i + 1) * 74),
        y = 117 + rand(i + 16) * 50;
      alpha(0.3 + 0.32 * sin(4 * t + i), () =>
        box(x + sin(i + 2 * t) * 5, y, rand(i + 11) * 9, 1, '#fff8b6'),
      );
    }
    c.drawImage(shoreRock, -cam, 0);
    const dry = smooth(2.1, 4.2, t),
      walk = smooth(1.7, 3, t) * (1 - smooth(7.7, 8.65, t)),
      reach = smooth(8.35, 9.3, t),
      y = shore(X) - 31 - (1 - dry) * (6 + 3 * sin(3 * t)) - 2 * walk * abs(sin(6 * t)) + reach * 1.5;
    const food = 461 - cam,
      fy = shore(461) - 17;
    for (let j = 0; j < 5; j++) {
      let a = food + j * 5,
        Y = fy - 5 - 9 * sin(j * 1.43) + 2 * sin(t * 3 + j);
      if (!j) {
        a += reach * 4;
        Y -= reach * 4;
      }
      line(a, shore(a + cam), a + sin(t * 3) * 2, Y, '#43183c', 2);
      glow(a, Y, 10, '#ff774685');
      oval(a, Y, 3, 2, '#ff8032');
      oval(a, Y - 1, 2, 1, '#fff4a8');
    }
    for (let i = 0; i < 80; i++) {
      let u = rand(i * 2) * 430 - cam * 0.5 + sin(t + i) * 4,
        v = shore(u + cam) - rand(i * 3 + 13) * 82 - t * 1.6;
      alpha((0.5 + 0.5 * sin(i + t * 2)) * smooth(2, 5, t), () => pixel(u, v, '#ffde87'));
    }
    for (let i = 0; i < rays; i++) {
      let a = t - 0.36 * i;
      if (a < 3 || a > 8.5) continue;
      let u = 94 + 316 * smooth(1, 8.65, a);
      box(u - cam, shore(u) - 1, 5, 2, '#421938');
    }
    oval(x, shore(X), 35, 3.8, '#250d24b0');
    glow(x, y, 66, '#ff793225');
    if (visitor)
      visitor(
        t,
        x + reach * 4,
        shore(X) - 3 - 6 * (1 - dry) - 2 * walk * abs(sin(6 * t)),
        0.77,
        -0.12 + walk * 0.055 * sin(t * 6),
        true,
      );
    else star(x, y, t, walk, dry, reach, cam);
    for (let j = 0; j < 18; j++) {
      let z = (t * 1.4 + j * 0.117) % 1,
        u = x - 22 - 12 * z + rand(j) * 41,
        v = shore(u + cam) - 1 - z * 12 * (1 - z) * 4 * rand(j);
      alpha(walk * (1 - z), () => box(u, v, 1.5, 1.5, '#ffc177'));
    }
    // Refraction shifts individual scan lines below the moving tide.
    const top = floor(sea) - 5;
    for (let i = 0; i < W; i++) {
      waterline[i] = surface(i);
      seabed[i] = shore(i + cam) + 7 + 4 * sin(0.05 * i + t);
    }
    const img = c.getImageData(0, top, W, H - top);
    for (let j = top; j < H; j++) {
      const offset = (j - top) * W * 4;
      scanline.set(img.data.subarray(offset, offset + W * 4));
      const shift = r(1.1 * sin(0.4 * j + t * 4) + 0.3 * cos(j * 2 + t * 3));
      for (let i = 0; i < W; i++) {
        const d = j - waterline[i];
        if (d < 0 || j > seabed[i]) continue;
        const a = offset + i * 4,
          m = max(0, min(W - 1, i + shift)) * 4;
        let z = smooth(0, 105, d),
          b = 0.35 + 0.16 * sin(0.076 * i + 0.041 * j + t) * sin(i * 0.28 - j * 0.04 + t);
        let crest =
          pow(0.5 + 0.5 * sin(j * 0.3 + sin(i * 0.1 + t) * 1.8 + t * 4), 10) *
          (0.4 + 0.5 * sin(i * 0.27 + t));
        img.data[a] = scanline[m] * 0.48 + 8 + 14 * crest;
        img.data[a + 1] = scanline[m + 1] * 0.6 + 105 * (b + 0.43 + 0.24 * crest) * (1 - z);
        img.data[a + 2] = scanline[m + 2] * 0.74 + 107 - 61 * z + 22 * crest;
      }
    }
    c.putImageData(img, 0, top);
    for (let i = 0; i < W; i++) {
      let v = waterline[i],
        d = shore(i + cam) - v;
      if (d < -7) continue;
      box(i, v, 1, 2, '#51bfce');
      box(i, v, 1, 1, '#fff0bd');
      if (d < 5 || sin(i * 0.1 + 2 * t) > 0.67) box(i, v - 1, 1, 2 + rand(i) * 3, '#e1fff6');
      if (d > 0 && rand(i) > 0.77) box(i, v + rand(i + 6) * d, 3, 1, '#57d5ef66');
    }
    for (let i = 0; i < 70; i++) {
      let u = rand(i) * 395 - cam * 0.55 + 3 * sin(i + t * 2);
      let v = 213 - ((rand(i + 44) * 107 + t * 16) % 106);
      if (v < surface(u) || v > shore(u + cam)) continue;
      if (i % 5 === 0) {
        oval(u, v, 2, 2, '#6cf1ff72');
        pixel(u + 1, v - 1, '#fdfff4');
      } else pixel(u, v, '#a1f2eb');
    }
    for (let i = 0; i < 26; i++) {
      let a = (t * 1.35 + i * 0.13) % 1,
        u = x + rand(i) * 65 - 30 - a * 22,
        v = surface(u) - a * (1 - a) * 95 * rand(i + 3);
      alpha(smooth(0.9, 1.9, t) * (1 - smooth(3.4, 4.42, t)) * (1 - a), () => box(u, v, 1.4, 2, '#dcfff7'));
    }
    for (let i = 0; i < 50; i++) {
      let u = i * 14 - cam * 1.45;
      grass(u, shore(u + cam) + 45 + rand(i) * 19, 2 + rand(i) * 1.4, i, true);
    }
    glow(food, fy, 17, '#ffb039b0');
    for (let i = 0; i < 18; i++) {
      const z = clamp((t - 8.78 - 0.38 * rand(i)) * 1.12);
      if (z > 0 && z < 1)
        alpha(1 - z * z, () => {
          let u = food + z * (rand(i + 8) - 0.4) * 72,
            v = fy - 7 - z * (30 + 36 * rand(i + 51)) + 21 * z * z;
          glow(u, v, 6, '#ff993395');
          oval(u, v, 0.85, 1.3, '#fff484');
        });
    }
    if (reach > 0.4) flare(food, fy - 5, r(4 * sin((reach - 0.4) * 5)), '#fffcca');
    vignette(t);
  }

  return tide;
}
