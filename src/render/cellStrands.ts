import { pixelBrush } from './specimen';

// Draw the rungs behind the helix, then paint the near strand last at each crossing.
export function drawStrands(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  t: number,
  length: number,
  dna: boolean,
  tight: boolean,
) {
  const { cos, sin, round, abs } = Math;
  const { box, dot } = pixelBrush(c);
  const tilt = -0.34 + 0.1 * sin(t * 0.38 + x * 0.07);
  const size = r > 35 ? 2 : 1;
  const stride = r > 35 ? 4 : 2;
  for (let k = -Math.floor(length); k <= length; k++) {
    const u = k / r;
    const phase = u * (tight ? 16 : 9) + t;
    const offset = sin(phase) * r * (0.25 - 0.13 * u * u);
    const mid = y + tilt * k + r * 0.055 * sin(u * 6 + t * 0.46);
    const depth = cos(phase);
    if (dna && k % stride === 0) {
      const h = round(abs(offset));
      box(x + k, mid - h, 1, h * 2, '#63abcf');
      box(x + k, mid - h, 1, h, '#aaffec');
    }
    function strand(side: number) {
      const front = side * depth > 0;
      const py = mid + offset * side;
      const px = x + k;
      const blue = side < 0;
      const color = blue ? (front ? '#58eaff' : '#3078bb') : front ? '#ff8b41' : '#c34466';
      const width = front ? size : size - 1;
      dot(px, py, width + 1, blue ? '#3dbeff36' : '#ff674036');
      dot(px, py, width, color);
      if (front) box(px, py - width + 1, 1, 1, blue ? '#eaffff' : '#fff1aa');
    }
    if (!dna) strand(1);
    else {
      strand(depth > 0 ? -1 : 1);
      strand(depth > 0 ? 1 : -1);
    }
  }
}
