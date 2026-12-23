import { garden } from './eternalGarden.ts';
import { engineers } from './orbitalScenes.ts';
import { heirs } from './lunarRidge.ts';
import type { Alternate } from '../game/alternateEndings';
import { hash } from './noise.ts';
import { aqua, cool, warm, white, mix, type PixelScene } from './pixelScene.ts';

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

export const alternateScenes: Record<Exclude<Alternate, 'lastOrder'>, PixelScene> = { planetMind, garden, engineers, heirs, cycle, network };
