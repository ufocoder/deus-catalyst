import { hash } from './noise.ts';
import { ease } from './hazardLight.ts';
import {
  type PixelScene,
  type Point,
  type Color,
  blend,
  field,
  mix,
  clamp,
  white,
  warm,
  cool,
  dark,
} from './pixelScene.ts';

const { sin, exp, PI, sqrt } = Math;

// The observatory stays fixed while the outgoing call and the reply cross the sky.
export const firstContact: PixelScene = ({ dot, line, oval, glow, sun, glint, mountain, pebble }) => {
  function sky(top: Color, base: Color) {
    for (let y = 0; y < 180; y++)
      for (let x = 0; x < 400; x++) {
        const h = field(x / 75, 1 + y / 10 + x * 0.008);
        dot(x, y, blend(top, base, clamp((y / 124) ** 1.55 + 0.23 * (h - 0.52))));
        if (hash(x, y) > 0.997) dot(x, y, white, hash(y, x) * 0.7);
      }
  }

  sky([6, 9, 36], [224, 92, 82]);
  glow(236, 122, 130, warm, 0.53, 66);
  for (let i = 0; i < 650; i++) {
    const x = hash(i, 1) * 330 + 25,
      y = 145 - x * 0.4 + 52 * (hash(i, 2) - 0.5);
    dot(x, y, cool, 0.46 * hash(i, 5));
  }
  pebble(198, 46, 8, 1);
  mountain(125, 75, 1, [
    [76, 40, 75],
    [151, 72, 93],
    [245, 137, 111],
  ]);
  mountain(139, 76, 6, [
    [31, 23, 54],
    [78, 40, 67],
    [180, 85, 87],
  ]);
  mountain(151, 57, 14, [dark, [24, 24, 46], [89, 51, 78]]);
  function dish(x: number, y: number, s: number) {
    const reflector = (a: number, b: number): Point => [
      x + s * (a * 0.72 + b * 0.69),
      y + s * (-a * 0.69 + b * 0.72),
    ];
    const stand = (a: number, b: number): Point => [x + s * a, y + s * b];
    for (let i = 0; i <= 53; i++) {
      const w = s * (7 + i * 0.22);
      line(x - w, y + i * s, x + w, y + i * s, dark);
      dot(x + w, y + i * s, [178, 91, 96]);
      if (i % 11 === 1) line(x - w, y + i * s, x + w, y + i * s, [54, 44, 74]);
    }
    for (const k of [-1, 1]) {
      line(...stand(k * 7, 4), ...stand(k * 29, 53), dark);
      line(...stand(k * 8, 4), ...stand(k * 30, 53), [96, 62, 85]);
    }
    for (let j = -49; j <= 49; j++) {
      const a = j * j * 0.011;
      line(...reflector(a - 9, j), ...reflector(27, j), dark);
      line(...reflector(a - 6, j), ...reflector(25, j), [34, 32, 63]);
      if (j % 8 === 0) line(...reflector(-6, 0), ...reflector(25, j), [92, 70, 105]);
      dot(...reflector(a - 9, j), [119, 80, 95]);
    }
    for (let j = -49; j <= 49; j++) {
      const w = sqrt(1 - (j / 49) ** 2) * 9;
      line(...reflector(26 - w, j), ...reflector(26 + w, j), [98, 76, 111]);
      line(...reflector(26 - w * 0.76, j), ...reflector(26 + w * 0.87, j), [45, 41, 82]);
      dot(...reflector(26 + w, j), [253, 159, 127]);
      dot(...reflector(26 - w, j), cool, 0.84);
    }
    for (const k of [-42, 0, 42]) line(...reflector(25, k), ...reflector(55, 0), dark);
    line(...reflector(55, 0), ...reflector(59, 0), white);
    oval(x, y + 5 * s, 7 * s, 7 * s, dark);
    oval(x, y + 5 * s, 4 * s, 4 * s, [44, 39, 68]);
    return reflector(58, 0);
  }
  dish(272, 136, 0.39);
  dish(229, 135, 0.54);
  dish(87, 130, 0.49);
  const [x, y] = dish(137, 105, 1);
  const a = 286,
    b = 39;
  return (t) => {
    const u = t % 9,
      reply = u >= 4.5;
    const phase = u % 4.5,
      source = reply ? warm : cool;
    const v = clamp(phase / 3.5),
      p = reply ? 1 - v : v;
    const gain = 0.54 + 0.42 * exp(-(((u - 4.1) / 0.92) ** 2));
    sun(a, b, gain * 0.79, 1);
    glint(a, b, warm, 1.8);
    for (let i = 0; i < 3; i++) {
      const f = (phase - i * 0.27) / 3.48;
      if (f < 0 || f > 1) continue;
      const dist = reply ? 1 - f : f,
        dx = mix(x, a, dist),
        dy = mix(y, b, dist),
        r = 9 + f * 20;
      for (let j = -36; j <= 36; j++) {
        const h = j / 36,
          w = h * r * 0.51,
          q = (reply ? 1 : -1) * r * h * h * 0.11;
        dot(dx + q + w * 0.21, dy + w, source, (1 - h * h) * sin(f * PI) * 0.92);
      }
    }
    glow(mix(x, a, p), mix(y, b, p), 14, source, 0.69 * sin(v * PI));
    glow(x, y, 17, source, 0.27 + 0.71 * exp(-(((u - 8.3) / 0.67) ** 2)));
    dot(x, y, white);
    for (const [a, b] of [
      [137, 110],
      [229, 138],
      [272, 138],
      [87, 133],
    ]) {
      glow(a, b, 5, warm, 0.22 + 0.6 * ease((u - 7) / 0.8));
      dot(a, b, warm);
    }
  };
};
