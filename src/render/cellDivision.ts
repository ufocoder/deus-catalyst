import { aqua, membrane, mineral } from './cellBody';
import { bell, contour, gate, mix, motionBrush, step, union, type Point } from './cellMotion';
import { light } from './hazardLight';
import { tau } from './specimen';

const { sin, cos, atan2, abs, hypot, round, PI } = Math;

export function drawDivision(c: CanvasRenderingContext2D, chemistry: readonly number[], time: number) {
  const t = time % 10,
    b = (t * tau) / 10;
  const { dot, box, line, vesicle } = motionBrush(c);
  const p = chemistry[15] === 1 ? mineral : aqua;
  const dna = chemistry[21] === 0;
  const replicate = step(t, 0.75, 3.98),
    part = step(t, 3.8, 7.9),
    pinch = step(t, 5.48, 7.22),
    drift = step(t, 7.03, 9.52);
  const a = -0.46 + 0.085 * sin(b),
    co = cos(a),
    si = sin(a);
  const pos = (u: number, v: number): Point => [120 + u * co - v * si, 120 + u * si + v * co];
  const radius = 56 - 17 * part,
    sep = part * 41 + drift * 9,
    waist = mix(32, 0.12, pinch);
  const edge = membrane(chemistry, radius, 2 * b, true);
  light(c, 120, 120, 99, p[8], 0.15);
  // The overlap becomes a narrow neck as the two copies move apart.
  const depth = (u: number, v: number) => {
    const upper = edge(atan2(v - sep, u)) - hypot(u, v - sep);
    const lower = edge(atan2(v + sep, u)) - hypot(u, v + sep);
    return union(upper, lower, waist) - 8 * (1 - part) - pinch * 6 * bell(v, 8);
  };
  contour(
    c,
    p,
    120,
    120,
    56,
    radius + sep,
    b,
    (x, y) => depth(x * co + y * si, y * co - x * si),
    1.19,
    80,
    100,
  );
  for (const sign of [-1, 1]) {
    const pores = chemistry[17] === 0 ? 7 : chemistry[17] === 2 ? 3 : 0;
    for (let j = 0; j < pores; j++) {
      const angle = (sign * PI * (j + 0.5)) / pores;
      // Keep pores on the actual outer rim as the two lobes separate.
      const dx = cos(angle),
        dy = sin(angle);
      let r = edge(angle);
      for (let i = 0; i < 3; i++) r += depth(r * dx, sign * sep + r * dy) - 1.4;
      vesicle(pos(r * dx, sign * sep + r * dy), 2.13, p);
    }
    for (let j = 0; j < 5; j++) {
      const angle = sign * ((PI * (j + 0.58)) / 5 + 0.09 * sin(b * 2 + j));
      vesicle(
        pos(cos(angle) * radius * 0.77, sign * sep + sin(angle) * radius * 0.76),
        mix(3.43, 2.5, part),
        p,
      );
    }
  }
  // Both copies share one strand ahead of the moving replication fork.
  const length = round(31 - 10 * part),
    amp = 8.75 - 2 * part;
  const fork = replicate * 2.88 - 1.42;
  const offset = (u: number, k: number) => k * (12.9 * step(fork, u - 0.39, u + 0.39) * (1 - part) + sep);
  for (const k of [-1, 1]) {
    const angle = (i: number) => (i / length) * 5.58 + 2 * b + k * part * 0.67;
    const point = (i: number, sign: number) => pos(i, offset(i / length, k) + amp * sign * sin(angle(i)));
    if (dna) for (let i = -length; i <= length; i += 4) line(point(i, 1), point(i, -1), '#6ab6cc');
    for (let pass = dna ? 0 : 1; pass < 2; pass++)
      for (let i = -length; i <= length; i++) {
        const front = !dna || (pass ? cos(angle(i)) > 0 : cos(angle(i)) <= 0);
        const [x, y] = point(i, front ? 1 : -1);
        dot(x, y, 1.66, front ? (pass ? '#ff925c' : '#b36e56') : pass ? '#b6ffff' : '#76b8ce');
        if (pass) box(x - 0.45, y - 1, 1, 1, front ? '#ffebbd' : '#edffff');
      }
  }
  if (abs(fork) < 1.17) {
    const f = 1 - step(abs(fork), 0.88, 1.17);
    light(c, ...pos(length * fork, 0), 21, '#ffc553', 0.7 * f);
    for (const sign of [-1, 1]) dot(...pos(length * fork, offset(fork, sign)), 1.65, '#fffbc3');
  }
  for (const sign of [-1, 1]) light(c, ...pos(0, sign * sep), radius * 0.96, '#259fd3', 0.085);
  light(c, 120, 120, 32, '#70eaff', gate(t, 5.28, 6.2, 6.88, 7.8) * 0.55);
}
