import { hash } from './noise.ts';
import { ease } from './hazardLight.ts';
import { firstGesture } from './octopods.ts';
import { water } from './legacyLandscapes.ts';
import { aqua, blend, cool, dark, mix, warm, white, type PixelScene, type Point } from './pixelScene.ts';

const { sin, cos, PI } = Math;
const iris = [169, 104, 243], rose = [253, 96, 123];

const newVoice: PixelScene = b => {
  b.space(56, [66, 38, 133]);
  b.glow(218, 112, 220, [46, 102, 194], 1, 117);
  b.mountain(118, 49, 5, [[16, 26, 68], [58, 52, 124], iris]);
  for (let j = 0; j < 140; j++) {
    const x = 25 + j * 2.5;
    const h = 6 + hash(j, 1) * (18 + 29 * cos(j * .081 + 1.6) ** 4);
    b.box(x, 132 - h, 5, h, dark);
    b.line(x, 132 - h, x + 4, 132 - h, iris);
    for (let k = 3; k < h; k += 3)
      b.line(x, 132 - h + k, x + 2, 132 - h + k, k % 2 ? aqua : warm, hash(j, k));
  }
  const reflect = water(b, 132, [7, 19, 51]);
  return t => {
    for (const [a, z, h, delay] of [[82, 298, 77, 0], [112, 314, 54, 0], [186, 82, 41, 4], [186, 298, 57, 6]]) {
      const col = delay ? warm : cool;
      const path = (u: number): Point => [mix(a, z, u), 106 - h * sin(PI * u) - (a === 186 ? -8 : 13) * (1 - u)];
      const reach = ease((t - delay) / 2.8);
      for (let j = 0; j < 156 * reach; j++) b.line(...path(j / 156), ...path((j + 1) / 156), col, .62);
      if (reach) {
        b.glow(...path(0), 22, col, .75);
        b.glint(...path(reach < 1 ? reach : ((t - delay - 2.8) * .36) % 1), col, 1.03);
      }
    }
    const p = ease((t - 3) / 2);
    b.glow(186, 114, 55, warm, p * (.91 + .2 * sin(t * 3)));
    reflect(t);
  };
};

const spark: PixelScene = b => {
  b.space(14, [73, 47, 133]);
  b.glow(244, 115, 214, rose, .86, 108);
  b.mountain(150, 43, 52, [[15, 20, 54], [97, 40, 92], rose]);
  const branch = (u: number): Point => [32 + 203 * u, 162 - 87 * u - 21 * sin(u * 5)];
  for (let j = 0; j < 260; j++) {
    const f = j / 260, [x, y] = branch(f);
    const w = (1 - f) * 14;
    b.line(x, y - w, x, y + w, dark);
    b.dot(x, y - w, iris);
    for (let k = 0; k < 4; k++) b.dot(x, y + w * sin(k * 4 + 8 * f), cool, .62);
    if (j % 26 === 12) {
      const d = j % 52 === 12 ? 1 : -1;
      for (let k = 0; k < 5; k++) {
        const u = x + sin(k * 3) * 26, v = y + d * (30 + hash(j, k) * 37);
        b.line(x, y, u, v, iris, .56);
        b.glint(u, v, cool, .74);
      }
    }
  }
  return t => {
    const p = ease((t - 1) / 4);
    const [x, y] = branch(1);
    b.sun(299, 152 - p * 48, 1.04);
    b.glint(...branch(p), aqua, 1.44);
    const open = ease((t - 4.7) / 3.8);
    b.glow(x, y, 62, warm, open);
    for (let j = 0; j < 12; j++) {
      const a = j * PI / 6 + t * .17;
      for (let k = 0; k < open * 50; k++) {
        const u = k / 50;
        const r = 43 * u;
        const angle = a + .68 * u;
        const col = blend(white, j % 2 ? warm : aqua, u);
        b.dot(x + cos(angle) * r, y + sin(angle) * r, col, 1 - u * .55);
        if (k % 9 === 0) b.glow(x + cos(angle) * r, y + sin(angle) * r, 9, col, .47);
      }
    }
    if (p === 1) b.glint(x, y, warm, 1.58 + .36 * sin(t * 3));
  };
};

export const digitalEpilogues = { dialogue: firstGesture, network: newVoice, tree: spark };
