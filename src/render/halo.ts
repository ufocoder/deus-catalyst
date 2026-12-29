import { pixelBrush } from './specimen.ts';

// Open arc, crescent, closed ring, feeding combs and the full adult crown.
export function drawHalo(c: CanvasRenderingContext2D, T: number, n: 0 | 1 | 2 | 3 | 4, w = 1, growth = 0) {
  const { dot, oval } = pixelBrush(c),
    { sin, cos, PI, round } = Math;
  const ink = '#231738',
    pearl = '#fff6bc',
    aqua = '#8dffed',
    dark = '#923450',
    mid = '#d85643',
    base = '#ff9842',
    lit = '#ffdc78';
  const a = n / 4,
    storm = Math.max(0, w - 1);
  function stroke(fn: (k: number) => [number, number], len: number, r: number, col: string) {
    for (let j = 0; j <= len; j++) dot(...fn(j / len), r, col);
  }
  function sac(x: number, y: number, r: number, h: number) {
    oval(x, y, r + 1, h + 1, ink);
    oval(x, y, r, h, dark);
    oval(x, y - h * 0.16, r - 1, h * 0.81, mid);
    oval(x - 1, y - h * 0.32, r * 0.85, h * 0.58, base);
    oval(x - r * 0.16, y - h * 0.52, r * 0.54, h * 0.31, lit);
    oval(x - r * 0.31, y - h * 0.62, r * 0.21, h * 0.1, pearl);
  }
  const tau = 2 * PI,
    beat = T * 1.7,
    turn = 0.06 * sin(beat * 0.63),
    pulse = cos(beat);
  const gap = [1.8, 0.92, 0, 0, 0][n],
    span = tau - 2 * gap,
    wide = 1 - 0.52 * storm;
  const R = [21, 27, 34, 41 + 4 * growth, 46][n] + (3 - 1.6 * w) * pulse;
  const r = [12, 10, 10, 12, 13][n],
    count = [3, 5, 7, 9, 11][n];
  function ring(u: number, d = 0): [number, number] {
    const angle = u + turn,
      rad = R + d + 1.6 * sin(3 * u - beat);
    return [wide * rad * cos(angle) + 0.14 * rad * sin(angle), rad * sin(angle)];
  }
  function path(f: number) {
    return PI / 2 + gap + span * f;
  }
  const cells = Array.from({ length: count }, (_, i) => path((i + 0.5) / count));
  // Hollow outer lobes carry the colony. Their membranes fold in a gust.
  for (const u of cells) {
    const lift = sin(beat - u * 2),
      length = (n === 4 ? 25 : n === 3 ? 17 + 6 * growth : 11) * (1 - 0.42 * storm);
    const blade = (k: number) => ring(u + k * (0.22 + 0.07 * lift), 5 + k * length);
    for (let pass = 0; pass < 4; pass++)
      for (let j = 0; j <= 32; j++) {
        const k = j / 32,
          [x, y] = blade(k),
          radius = (3 + 1.45 * n) * sin(PI * k) ** 0.65 * (1.4 - 0.85 * k);
        const v = round(radius) + 1 - pass;
        if (v >= 0) dot(x - pass * 0.6, y - pass * 0.6, v, [ink, dark, mid, base][pass]);
      }
    if (n > 1) {
      stroke((k) => blade(0.3 + 0.59 * k), 18, 0, lit);
      for (const side of [-1, 1]) {
        stroke(k => ring(u + .13 * k + side * .055 * sin(k * PI), 9 + k * (length - 5)), 20, 0, side > 0 ? mid : pearl);
      }
      dot(...blade(.85), 3, dark);
      dot(...blade(0.85), 2, cos(u - beat) > 0.45 ? aqua : pearl);
    }
  }
  if (n >= 3)
    for (const u of cells) {
      for (const d of [-1, 1]) {
        const tooth = (k: number) =>
          ring(
            u + 0.043 * d + k * (0.24 + 0.09 * sin(beat + u)),
            -r + 1 - k * (7 + 5 * a + 3 * sin(u * 3 + beat)) * (1 - 0.82 * storm),
          );
        stroke(tooth, 30, 2, ink);
        stroke(tooth, 30, 1, d === 1 ? base : mid);
        dot(...tooth(1), 1, pearl);
        if (w > 0.2 && storm < 0.6) dot(...tooth(1 - ((T * 0.65 + u * 2) % 1)), 1, aqua);
      }
    }
  // The central tube grows from a crescent into a continuous ring.
  for (let layer = 0; layer < 5; layer++)
    for (let j = 0; j <= 360; j++) {
      const u = path(j / 360),
        l = round(r + 1.3 * cos((count * (u - PI / 2 - gap) * tau) / span + PI));
      const [x, y] = ring(u, [0, 0, 1, 3, 5][layer]);
      dot(x, y - layer * 0.6, Math.max(0, l - [0, 2, 4, 7, 10][layer]), [ink, dark, mid, base, lit][layer]);
    }
  if (n >= 3) for (const u of cells) {
    const seam = u + PI / count;
    stroke(k => ring(seam + .065 * sin(PI * k), -r + 2 + k * (2 * r - 4)), 22, 1, dark);
    stroke(k => ring(seam + .042 * sin(PI * k) - .04, -r + 4 + k * (2 * r - 8)), 22, 0, lit);
    stroke(k => ring(u + (k - .5) * .4, -7 + 2 * sin(PI * k)), 24, 0, pearl);
    stroke(k => ring(u + (k - .5) * .36, 8 - 2 * sin(PI * k)), 24, 0, pearl);
  }
  for (const u of cells) {
    const [x, y] = ring(u, 0),
      litUp = cos(u - beat) > 0.72;
    dot(x, y, 6, dark);
    dot(x, y, 5, ink);
    dot(x, y, 5, '#0b455c');
    dot(x, y, 4, litUp ? aqua : '#168a9d');
    dot(x - 1, y - 1, 2, litUp ? '#ffffff' : aqua);
    if (n >= 2) for (const d of [-1, 1]) dot(...ring(u + 0.135 * d, 0), 1, litUp ? aqua : lit);
  }
  if (gap)
    for (const side of [0, 1]) {
      const [x, y] = ring(path(side));
      sac(x, y, 8, 7);
      for (const d of [-1, 1]) {
        const f = (k: number): [number, number] => [
          x + (side ? 1 : -1) * k * (7 + 3 * n) + d * 4 * k,
          y + 10 * k + 2 * sin(beat + d) * k,
        ];
        stroke(f, 20, 1, base);
        dot(...f(1), 1, aqua);
      }
    }
}
