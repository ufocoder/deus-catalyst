export const W = 400,
  H = 240;
const { PI, sin, cos, abs, round: r, min, max, pow, sqrt, floor } = Math;
export function layer(w = W, h = H) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el.getContext('2d', { willReadFrequently: true })!;
}
export function filmArt(c: CanvasRenderingContext2D) {
  function bake(f: () => void, w = W, h = H) {
    let a = c;
    c = layer(w, h);
    f();
    let z = c.canvas;
    c = a;
    return z;
  }
  // Rotate finished sprites, never their individual strips. A second surface
  // is needed when a hinged part moves relative to its rotating parent.
  const parts: CanvasRenderingContext2D[] = [];
  let depth = 0;
  function rotate(x: number, y: number, angle: number, draw: () => void, facing = 1) {
    const parent = c;
    c = parts[depth++] ??= layer(112, 112);
    c.clearRect(0, 0, 112, 112);
    c.save();
    c.translate(56, 56);
    draw();
    c.restore();
    const sprite = c.canvas;
    c = parent;
    depth--;
    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(r(x), r(y));
    c.scale(facing, 1);
    c.rotate(angle);
    c.drawImage(sprite, -56, -56);
    c.restore();
  }
  function clamp(x: number) {
    return min(1, max(0, x));
  }
  function smooth(a: number, b: number, t: number) {
    let u = clamp((t - a) / (b - a));
    return u * u * (3 - 2 * u);
  }
  function mix(a: number, b: number, x: number) {
    return a + (b - a) * x;
  }
  function rand(i: number) {
    let z = sin(i * 159.89 + 14.56) * 7534.979;
    return z - floor(z);
  }
  function noise(t: number) {
    let n = floor(t);
    return mix(rand(n), rand(n + 1), smooth(n, n + 1, t));
  }
  function box(x: number, y: number, w: number, h: number, k: string | CanvasGradient) {
    c.fillStyle = k;
    c.fillRect(r(x), r(y), r(w), r(h));
  }
  function pixel(x: number, y: number, k: string) {
    box(x, y, 1, 1, k);
  }
  function oval(x: number, y: number, w: number, h: number, k: string) {
    for (let j = -floor(h); j <= h; j++) {
      let v = r(w * sqrt(max(0, 1 - (j / (h + 0.15)) ** 2)));
      box(x - v, y + j, 2 * v + 1, 1, k);
    }
  }
  function line(x: number, y: number, u: number, v: number, k: string, w = 1) {
    let n = max(1, Math.ceil(max(abs(u - x), abs(v - y))));
    for (let i = 0; i <= n; i++) box(mix(x, u, i / n), mix(y, v, i / n), w, w, k);
  }
  function grad(y: number, z: number, colors: [number, string][], w = W) {
    let g = c.createLinearGradient(0, y, 0, z);
    for (let [f, col] of colors) g.addColorStop(f, col);
    box(0, y, w, z - y, g);
  }
  function glow(x: number, y: number, w: number, col: string) {
    let g = c.createRadialGradient(x, y, 0, x, y, w);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + '00');
    box(x - w, y - w, w * 2, w * 2, g);
  }
  function alpha(a: number, f: () => void) {
    c.save();
    c.globalAlpha *= clamp(a);
    f();
    c.restore();
  }
  function flare(x: number, y: number, s: number, k: string) {
    line(x - s, y, x + s, y, k);
    line(x, y - s, x, y + s, k);
    pixel(x, y, '#ffffff');
  }
  function cloud(x: number, y: number, w: number, h: number, k: string, l: string, n: number) {
    for (let j = 0; j < w; j++) {
      let a = j / w;
      let d =
        h *
        pow(sin(PI * a), 0.6) *
        (0.32 + 0.68 * noise(n + a * 5) + 0.2 * noise(n + a * 17) + 0.08 * rand(j));
      let v = y - d + 0.5 * noise(j / 18 + n);
      box(x + j, v, 1, y - v + 1, k);
      box(x + j, v, 1, 1 + rand(j) * 1.5, l);
      if (rand(j + n) < 0.22) box(x + j, y + 2, 5, 1, l);
    }
  }
  function sky(air: boolean) {
    grad(
      0,
      240,
      air
        ? [
            [0, '#100d3d'],
            [0.28, '#39347c'],
            [0.48, '#a35492'],
            [0.65, '#fe9266'],
            [0.74, '#ffdea3'],
            [1, '#74408a'],
          ]
        : [
            [0, '#151337'],
            [0.18, '#733457'],
            [0.36, '#ff805a'],
            [0.48, '#ffdc8c'],
            [1, '#ff7961'],
          ],
      air ? 425 : W,
    );
    for (let i = 0; i < 320; i++) {
      let x = rand(i) * W,
        y = rand(i + 60) * 90;
      alpha(rand(i * 2) * (1 - y / 90), () => {
        if (i % 39) pixel(x, y, '#fff4d8');
        else flare(x, y, 1, '#fffada');
      });
    }
    if (air) {
      let x = 98,
        y = 33;
      glow(x, y, 82, '#a090ff65');
      for (let i = -54; i <= 54; i++)
        for (let j = -54; j <= 54; j++) {
          let d = Math.hypot(i, j);
          if (d > 54) continue;
          let z = sqrt(54 ** 2 - d ** 2);
          let v = (i * 0.84 + j * 0.55 - 0.28 * z) / 54;
          if (v > 0)
            alpha(v * 0.6, () =>
              pixel(
                x + i,
                y + j,
                d > 52 ? '#ffe9e8' : noise((j - 0.25 * i + z * 0.24) * 0.21) > 0.46 ? '#b68ad4' : '#e79fce',
              ),
            );
        }
    }
    let X = air ? 294 : 264,
      Y = air ? 123 : 94,
      R = air ? 19 : 27;
    glow(X, Y, 110, '#ff6948af');
    glow(X, Y, 60, '#ffb239d0');
    oval(X, Y, R, R, '#ffecaa');
    oval(X, Y - 1, R - 1, R - 1, '#fff9ce');
    for (let i = 0; i < 24; i++) {
      let x = rand(i + 40) * 470 - 90,
        y = rand(i + 2) * (air ? 95 : 58) + (air ? 55 : 36);
      alpha(0.16 + rand(i) * 0.45, () =>
        cloud(
          x,
          y,
          24 + rand(i + 22) * 118,
          2 + rand(i + 10) * 8,
          air ? '#9e619c' : '#b3515b',
          '#ffd18a',
          i * 3,
        ),
      );
    }
  }
  function ridge(z: number, h: number, k: string, l: string, s: number, seed: number, w = 850) {
    for (let x = 0; x < w; x++) {
      let v =
        z -
        h *
          (0.6 * noise(x / s + seed) +
            0.26 * noise((x / s) * 3 + seed) +
            0.08 * noise(x * 0.22) +
            0.04 * rand(x));
      box(x, v, 1, 280, k);
      if (rand(x) > 0.36) box(x, v, 1, rand(x + seed) * 4, l);
    }
  }
  function spire(x: number, y: number, h: number, w: number, col: string[], n: number) {
    for (let j = 0; j < h; j++) {
      let v = j / h,
        depth = pow(v, 0.47),
        u = x + 5 * (noise(j / 30 + n) - 0.5) + 3 * noise(j / 6);
      let width = w * (0.45 + depth * 0.55 + noise(j / 13) * 0.14) * min(1, 0.32 + j * 0.18);
      let left = r(u - width),
        right = r(u + width);
      box(left, y + j, right - left, 1, col[0]);
      for (let i = left; i <= right; i++) {
        let m =
          (i - u) / width +
          0.6 * noise(i * 0.19 + n + j * 0.008) +
          0.2 * noise(j * 0.11 + i * 0.09) +
          0.15 * rand(j * 20 + i) -
          0.41 * v;
        if (m > 1.49) pixel(i, y + j, col[3]);
        else if (m > 1.18) pixel(i, y + j, col[2]);
        else if (m > 0.42) pixel(i, y + j, col[1]);
      }
    }
  }
  function petal(x: number, y: number, a: number, d: number, w: number, k: string, l: string) {
    let q = cos(a),
      u = sin(a);
    for (let j = 0; j <= d; j++) {
      let m = w * pow(sin((j / d) * PI), 0.8);
      line(x + j * q - m * u, y + j * u + m * q, x + j * q + m * u, y + j * u - m * q, k);
    }
    line(x, y, x + d * q, y + d * u, l);
  }
  function grass(x: number, y: number, s: number, n: number, dark = false) {
    for (let i = 0; i < 7; i++) {
      let a = -2.95 + rand(n + i) * 2.65;
      let len = (5 + rand(n + i * 3) * 11) * s;
      petal(
        x,
        y,
        a,
        len,
        max(1, s * 1.6),
        dark ? '#0c1027' : i % 2 ? '#332450' : '#1c1738',
        dark ? '#251935' : '#905066',
      );
    }
  }
  function vignette(t: number) {
    let g = c.createRadialGradient(204, 119, 74, 204, 119, 241);
    g.addColorStop(0, '#06052400');
    g.addColorStop(0.68, '#04062228');
    g.addColorStop(1, '#05061caa');
    box(0, 0, W, H, g);
    alpha(1 - smooth(0, 0.35, t) + smooth(9.58, 10, t), () => box(0, 0, W, H, '#030609'));
  }

  return {
    box,
    oval,
    pixel,
    line,
    glow,
    grad,
    sky,
    alpha,
    cloud,
    ridge,
    spire,
    grass,
    petal,
    vignette,
    bake,
    rotate,
    flare,
    noise,
    rand,
    smooth,
    clamp,
    mix,
  };
}
