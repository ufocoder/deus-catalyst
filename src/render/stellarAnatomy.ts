import type { FormId } from '../game/formTraits.ts';
import { blend, type Color } from './pixelScene.ts';

const { sin, cos, abs, round, max, PI } = Math;
type Organ = 'lens' | 'pearl' | 'lobe' | 'prism' | 'gland';
type Part = [Organ, number, number, number, number, number];
const lens = (x: number, y: number, r = 6): Part => ['lens', x, y, r, r * .88, 0];
const pearl = (x: number, y: number, r = 7): Part => ['pearl', x, y, r, r, 0];
const lobe = (x: number, y: number, w: number, h: number, a = 0): Part => ['lobe', x, y, w, h, a];
const prism = (x: number, y: number, w: number, h: number, a = 0): Part => ['prism', x, y, w, h, a];
const gland = (x: number, y: number, w: number, h = w): Part => ['gland', x, y, w, h, 0];
function ring(count: number, radius: number, r: number, angle = 0) {
  return Array.from({length: count}, (_, i) => {
    const a = angle + i * 2 * PI / count;
    return lobe(radius * cos(a), radius * sin(a), r * 1.5, r, a);
  });
}

// Organ beds on the 180 px anatomical grid, before elongation and flexion.
// Order is back to front. Paired lobes and lenses share the host's motion.
const anatomy: Record<FormId, Part[]> = {
  spindle: [lobe(-18, -6, 17, 6), lobe(-13, 7, 16, 5), gland(9, 0, 9), lens(35, 0, 8)],
  kamnezvon: [prism(0,-8,17,14), pearl(0,-10,6), lens(52,-61,4)],
  echolov: [gland(0,25,17,8), lens(-20,-47,10), lens(42,-26,7), lens(-44,-3,5)],
  glider: [lobe(-12, -6, 13, 5, -.5), lobe(-10, 7, 11, 5, .5), pearl(-27, 0), lens(-51, -3, 7)],
  flapper: [lobe(-5, 0, 5, 13, -.2), lobe(5, 0, 5, 13, .2), pearl(0, -13, 5), lens(-8, -24, 4), lens(8, -24, 4)],
  fourWinged: [prism(0, -1, 10, 17), pearl(0, -7, 5), lens(-7, -25), lens(7, -25), gland(0, 18, 4, 9)],
  sail: [lobe(2, -26, 4, 15, -.22), lobe(-31, -15, 14, 4, .44), lobe(32, -4, 12, 3, -.52), lens(0, 9, 8)],
  sixLegged: [prism(0,-39,11,14), prism(-19,-28,9,13,-.45), prism(19,-28,9,13,.45), gland(0,8,11,8), lens(-8,-5,4), lens(8,-5,4)],
  armoured: [prism(0,7,19,17), lobe(-12,1,11,5,.35), lobe(12,1,11,5,-.35), pearl(0,4,6), lens(-15,-20), lens(15,-20)],
  upright: [lobe(0,-26,7,11), pearl(0,-26,4), lens(0,-52,8), gland(0,-9,4)],
  combTail: [lobe(-7,-3,8,19,.32), gland(-4,-13,6), lens(24,-55,6)],
  fanWing: [lobe(12,-10,15,7), pearl(-7,-15,6), lens(-35,-60,5)],
  climber: [lobe(-6,-8,5,12,-.2), lobe(6,-8,5,12,.2), gland(0,-9,5), lens(0,-37,7)],
  rayDisc: [...ring(10,25,4), gland(0,0,13), pearl(0,0,7)],
  spider: [gland(0,-20,15,13), prism(0,-20,7,12), lens(-8,9), lens(8,9), pearl(0,-3,4)],
  network: [lobe(3,0,22,6), gland(-29,0,13), lens(-31,-6,4), lens(-31,6,4), pearl(56,4,5)],
  braid: [lobe(-1,-2,10,6), pearl(0,-1,7), lens(46,8,6)],
  ribbon: [lobe(0,-16,13,5), gland(-27,5,6), lens(55,-12,6)],
  polyp: [lobe(2,-3,6,26), pearl(2,-14,6), pearl(0,10,5), gland(0,30,6)],
  spiral: [pearl(-5,4,7), lobe(-26,-13,10,4,-.78), gland(7,-32,7,5), lobe(34,-17,10,5,.85), lens(45,19,7)],
  crown: [lobe(27,0,5,3), lobe(19,19,4,3,.78), lobe(2,24,4,2,1.57), lobe(-19,19,4,3,-.78), lobe(-27,0,5,3), lobe(-19,-16,4,3,.78), lobe(5,-25,4,2,1.57), lobe(21,-18,4,2,-.78), gland(0,0,12), pearl(0,0,6)],
  octopus: [lobe(-9,-25,9,15,-.3), lobe(9,-25,9,15,.3), pearl(0,-19,8), lens(-16,-3), lens(16,-3)],
  wing: [lobe(-17,0,17,8), gland(3,0,7), lens(24,-5,5), lens(24,6,5)],
  rosette: [...ring(7,28,6,-1.8), pearl(0,0,11)],
  fan: [gland(0,25,9,5), ...[-2,-1,0,1,2].map(i=>pearl(i*18,-25+abs(i)*2,4))],
  webbedOctopus: [gland(15,-6,10), pearl(15,-6,5), lobe(3,-30,14,5,-.4), lobe(36,-13,6,11,-.32), lens(-35,6,8)],
  segmented: [gland(-26,-4,6), gland(-7,0,7), gland(12,3,8), lens(34,0), lens(34,13,5)],
  jellyfish: [lobe(0,-15,18,8), gland(0,-5,8,6), pearl(-22,-17,5), pearl(22,-17,5)],
  bubbles: [lobe(5,-31,10,8,-1.42), lobe(27,-17,12,8,-.52), lobe(34,5,9,6,.38), lobe(7,31,10,7,1.27), lobe(-18,26,12,8,2.17), lobe(-31,2,12,8,3.07), lobe(-21,-23,12,8,3.96), gland(0,0,14), pearl(0,0,6)],
  leaf: [lobe(-17,0,16,6,.45), lobe(17,0,16,6,-.45), pearl(0,16), prism(0,-12,5,15)],
  lightSail: [lobe(-22,-3,18,6,.53), lobe(22,-3,18,6,-.53), gland(0,14,16,7), pearl(0,12,5)],
  balloon: [lobe(-28,-13,10,23,-.27), lobe(28,-13,10,23,.27), lobe(0,-28,15,24), gland(0,12,11,6)],
  star: [lobe(29,0,7,5), lobe(13,25,7,5,1.25), lobe(-23,17,7,5,2.51), lobe(-24,-14,6,4,.63), lobe(17,-27,6,4,-1.25), pearl(0,0,12)],
  vortex: [...ring(6,24,4), gland(0,0,12), pearl(0,0,7)],
  amoeba: [lobe(0,-20,15,7), lobe(-20,12,11,6,-.5), lobe(21,12,11,6,.5), pearl(0,3,10)],
  skyReef: [lobe(-28,3,11,9), lobe(28,3,11,9), gland(0,8,17,11), pearl(0,6,8)],
  thunder: [lobe(-19,-27,14,5,-.26), lobe(19,-27,14,5,.26), prism(-1,-22,7,12), pearl(0,-20,5)],
  halo: [...ring(12,42,4,.32)],
  cloudWhale: [lobe(-27,-2,13,9), lobe(-3,-8,14,12), lobe(22,-5,10,9), lens(46,5,5)],
  flipper: [gland(0,-4,10,13), pearl(0,-9,5), lens(-7,-25,4), lens(7,-25,4)],
  lightTrap: [lobe(-25,-20,6,16,-.71), lobe(25,-20,6,16,.71), gland(0,0,15,9), pearl(0,0,6)],
  iceBorer: [prism(-5,0,9,17), prism(13,0,8,14), prism(29,1,7,10), lens(-34,-6,5), lens(-34,9,5)],
  crystalCrab: [prism(0,-31,10,21), prism(-19,-27,7,15,-.46), prism(19,-27,7,15,.46), gland(0,6,18,7), lens(0,-5), lens(-14,-2,4), lens(14,-2,4)],
  lightWeaver: [prism(0,-16,11,19), pearl(0,-16,7), gland(0,5,7)],
  iceSeal: [lobe(-6,-4,15,8,.28), lobe(18,3,12,6,.3), gland(-20,-8,7), lens(-52,-20), lens(-29,-20)],
  deepSinger: [lens(-52,-31,6), gland(-38,-10,7), lobe(0,27,17,6,.18), pearl(28,19,4)],
  iceWalker: [prism(-16,-13,10,16), prism(3,-16,11,18), prism(23,-11,9,14), lens(-48,0,8)],
  yeti: [lobe(-8,-9,7,17,-.22), lobe(8,-9,7,17,.22), gland(0,-14,6), lens(0,-34,8)],
};

// Paint into the same local coordinates as the veins. The caller clips every
// plate, lens and highlight to the current frame, including the smallest young.
export function stellarAnatomy(id: FormId, pixels: Uint8ClampedArray, t: number, light: Color) {
  const map = new Uint8Array(180 * 180);
  const glow = new Uint8Array(map.length);
  const gold = light[0] > light[2];
  const pool = gold ? [255,134,91] : [104,100,241];
  const ice = gold ? [255,228,124] : [87,252,238];
  const amber = gold ? [255,249,193] : [255,193,113];
  const palette = [[0,0,0], [15,16,58], blend(pool, light, .24), blend(ice, light, .28),
    ice, [247,254,255], amber, blend(amber, pool, .55), [20,32,67]];
  const opacity = [0,.54,.56,.67,.85,.96,.93,.74,.96];
  for (const [i,[kind,x,y,rx,ry,angle]] of anatomy[id].entries()) {
    const cx = round(x) + 90, cy = round(y) + 90;
    const c = cos(angle), s = sin(angle);
    const pulse = sin(2 * t - i * .83);
    const radius = Math.ceil(max(rx,ry) * 1.95);
    for (let j = -radius; j <= radius; j++) for (let k = -radius; k <= radius; k++) {
      const u = (k*c+j*s)/rx, v = (j*c-k*s)/ry;
      const d = kind === 'prism' ? abs(u)+abs(v) : Math.sqrt(u*u+v*v);
      if (d > 1.9) continue;
      const col = cx + k, row = cy + j;
      if (col < 0 || col >= 180 || row < 0 || row >= 180) continue;
      const offset = row*180+col;
      if (pixels[4 * offset + 3] < 128) continue;
      glow[offset] = max(glow[offset], round((1.9 - d) * (92 + 20 * pulse)));
      if (d > (kind === 'lens' ? 1.13 : 1)) continue;
      let color = 1;
      if (d < .98) {
        const gleam = (u+.32)**2 + (v+.42)**2 < .065;
        if (kind === 'lens') {
          color = d > .72 ? 4 : 8;
          if (abs(u) < .16 && abs(v) < .48) color = 6;
          if (gleam) color = 5;
        } else if (kind === 'prism') {
          color = u < 0 ? (v < 0 ? 5 : 3) : (v < 0 ? 4 : 2);
          if (d > .8) color = v < 0 ? 5 : 1;
        } else if (kind === 'lobe') {
          color = v < -.51 ? 4 : v < .17 ? 3 : 2;
          if (abs(v + .08 + u*u*.24) < .12) color = 5;
          if (d > .87 && v > 0) color = 2;
        } else {
          color = d > .78 ? 3 : d > .57 ? 1 : d < .31 + .09*pulse ? 5 : 6;
          if (kind === 'gland') color = d > .8 ? 2 : v > .34 ? 7 : d < .43 + .09*pulse ? 6 : 3;
          if (gleam) color = 5;
        }
      }
      map[offset] = color;
    }
  }
  return { map, palette, opacity, glow };
}
