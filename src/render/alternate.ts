import { engineers } from './orbitalScenes.ts';
import { heirs } from './lunarRidge.ts';
import type { Alternate } from '../game/alternateEndings';
import { hash } from './noise.ts';
import { aqua, cool, dark, warm, white, mix, type PixelScene } from './pixelScene.ts';

const { sin, cos, PI } = Math;
const tau = PI * 2;

const planetMind: PixelScene = ({ space, globe, glow, line, glint }) => {
  space(15, [45, 114, 139]);
  const home = globe(69, -.77, -.63, -.38, .1);
  glow(200, 90, 116, aqua, .42);
  // A staggered mesh of relays turns with the visible hemisphere.
  const nodes = Array.from({ length: 60 }, (_, i) => ({
    lon: i * tau / 12 + (Math.floor(i / 12) % 2) * .28 + hash(3, i) * .17,
    lat: (Math.floor(i / 12) - 2) * .51 + (hash(4, i) - .5) * .3,
  }));
  return t => {
    home(200, 90, t);
    const chord = Math.max(0, cos(t * tau / 8 + PI)) ** 6;
    glow(200, 90, 133, aqua, chord * .32);
    const points = nodes.map(({ lon, lat }) => {
      const a = lon + t * .0037 * tau;
      return { x: 200 + 70 * cos(lat) * sin(a), y: 90 + 70 * sin(lat), z: cos(a) * cos(lat) };
    });
    points.forEach(({ x, y, z }, i) => {
      if (z < .04) return;
      const right = i % 12 === 11 ? i - 11 : i + 1;
      for (const k of [right, i + 12]) {
        const to = points[k];
        if (!to || to.z < .04) continue;
        line(x, y, to.x, to.y, aqua, .48 + .5 * chord);
        const p = (t * .43 + hash(i, k)) % 1;
        glint(mix(x, to.x, p), mix(y, to.y, p), aqua, .42);
      }
      glint(x, y, aqua, .9 + .32 * sin(t * 3 + i) + .8 * chord);
      glow(x, y, 18, aqua, chord * .68);
    });
  };
};

const cycle: PixelScene = ({ space, globe, glow, line, glint, sun }) => {
  space(27, [81, 60, 156]);
  const source = globe(42, .78, -.55, .28, -.16);
  const target = globe(54, -.73, -.52, .31, .68);
  sun(212, 54, 1.1);
  return t => {
    source(92, 111, t);
    target(307, 90, t + 91, false);
    for (let i = 0; i < 6; i++) {
      const p = (t / 8 + i / 6) % 1;
      const arc = (u: number) => mix(96, 93, u) - (54 + 20 * (i % 3)) * sin(PI * u);
      for (let j = 0; j < 36; j++) {
        const u = p - j / 240;
        if (u < 0) break;
        line(130 + 127 * u, arc(u), 130 + 127 * (u+.005), arc(u+.005), aqua, 1 - j/36);
      }
      glint(130 + 127 * p, arc(p), white, 1.1);
    }
    glow(258, 94, 15 + sin(t*2)*4, aqua, .75);
  };
};

const garden: PixelScene = ({ space, glow, oval, line, mountain, dot, data, glint }) => {
  space(18, [105, 78, 159]);
  glow(220, 96, 255, [250, 105, 116], .9, 110);
  glow(222, 90, 106, warm, .98);
  oval(222, 87, 30, 30, [255, 223, 153]);
  mountain(102, 78, 6, [[95, 78, 120], [179, 105, 136], warm]);
  mountain(118, 56, 1, [[22, 72, 81], [48, 132, 115], aqua]);
  for (let i = 0; i < 29; i++) {
    const x = 35 + hash(i, 1) * 330;
    const h = (16 + 77 * hash(i, 9)) * Math.min(1, Math.abs(x-212) / 94);
    const y = 127 - h;
    for (let j = -2; j <= 2; j++) {
      const a = x + j*h*.14, b = y + Math.abs(j)*h*.092;
      line(x, 129, a, b, dark);
      for (let k = 0; k < 14; k++) {
        const r = 1 + h * hash(k, i) * .1;
        oval(a + (hash(i+j,k)-.5)*h*.23, b + (hash(k,j)-.5)*h*.16, r, r*.56,
          k < 9 ? [10, 55, 62] : [32, 132, 96]);
      }
      glint(a, b - 2, j === 0 ? warm : aqua, .7);
    }
  }
  mountain(127, 12, 4, [[7, 34, 48], [16, 87, 89], aqua]);
  return t => {
    for (let y = 132; y < 180; y++) {
      for (let x = 0; x < 400; x++) {
        const dx = Math.round(sin(y*7+t*2+x*.05) * 3);
        const i = ((263-y)*400 + x + dx)*4;
        dot(x, y, [data[i], data[i+1], data[i+2]], .7);
        if (hash(x >> 2, y) > .89) dot(x, y, cool, .23);
      }
    }
    for (let i = 0; i < 29; i++)
      glint(65 + hash(i, 6)*270 + 4*sin(i+t), 75 + hash(i, 17)*61 + 5*cos(i+t), warm, .5+.3*sin(t+i));
  };
};

const network: PixelScene = ({ space, globe, glow, line, glint }) => {
  space(47, [65, 81, 169]);
  const worlds = [
    { x: 82, y: 112, r: 43, color: aqua, paint: globe(43, .81, -.48, .16, -.25) },
    { x: 199, y: 44, r: 29, color: warm, paint: globe(29, .42, .84, .2, .5) },
    { x: 314, y: 108, r: 37, color: cool, paint: globe(37, -.83, -.45, .26, -.8) },
  ];
  return t => {
    worlds.forEach((from, i) => {
      from.paint(from.x, from.y, t + i * 57);
      const to = worlds[(i + 1) % worlds.length];
      const angle = Math.atan2(to.y - from.y, to.x - from.x);
      const x = from.x + cos(angle) * from.r, y = from.y + sin(angle) * from.r;
      const endX = to.x - cos(angle) * to.r, endY = to.y - sin(angle) * to.r;
      line(x, y, endX, endY, from.color, .3);
      const phase = (t / 4 + i * .38) % 1;
      for (let j = 0; j < 3; j++) {
        const p = (phase + 1 - j * .09) % 1;
        const u = mix(x, endX, p), v = mix(y, endY, p);
        glow(u, v, 9 - j, from.color, .66);
        glint(u, v, white, j ? .55 : 1);
      }
      glow(endX, endY, 20, from.color, .85 * phase ** 6);
    });
  };
};

export const alternateScenes: Record<Alternate, PixelScene> = { planetMind, garden, engineers, heirs, cycle, network };
