import { hash, noise } from './noise.ts';
import { ease } from './hazardLight.ts';
import { sail } from './eternalGarden.ts';
import { aqua, blend, clamp, cool, dark, mix, warm, white, type PixelScene, type Point } from './pixelScene.ts';

type Brush = Parameters<PixelScene>[0];
const { abs, sin, cos, sqrt, PI, floor } = Math;
const steel = [56, 70, 113], copper = [232, 117, 61], teal = [25, 144, 161];

export const refuge: PixelScene = b => {
  b.space(92, [53, 97, 144]);
  const home = b.globe(134, -.69, -.77, -.43, -.15);
  b.sun(116, 56, 1.14);
  return t => {
    home(330, 205, t, false);
    const cx = 180 + t * 3, cy = 123 - t * 1.05;
    // The transparent canopy hangs from the keel of the living sail.
    for (let j = -84; j <= 84; j++) {
      const arc = sqrt(1 - (j / 84) ** 2);
      const x = cx + j, y = cy - j * .24;
      b.line(x, y, x, y + arc * 23, blend(dark, teal, noise(j / 5, 1)));
      b.dot(x, y + 23 * arc, aqua, .73);
      b.line(x, y, x, y - 43 * arc, aqua, .09);
      b.dot(x, y - 43 * arc, cool, .84);
      const h = arc * (7 + noise(j / 6, 9) * 29);
      b.line(x, y, x, y - h, [11, 55, 59]);
      for (let k = 0; k < h * .65; k++) {
        const d = hash(j, k);
        const leaf = blend([21, 100, 79], [194, 242, 122], clamp(d - k / h + .14));
        b.dot(x, y - h + k, leaf);
      }
      if (j % 7 === 0) b.dot(x, y + arc * 6, warm);
    }
    for (let i = -7; i <= 7; i++) {
      const dx = i * 10, y = cy - dx * .24, x = cx + dx;
      const h = (16 + 17 * hash(i, 2)) * (1 - .04 * abs(i));
      b.line(x, y, x, y - h, [13, 61, 58]);
      for (let k = 0; k < h * .84; k++) {
        const w = k * .33 * (.68 + .27 * sin(k));
        b.line(x - w, y - h + k, x + w, y - h + k, [8, 84, 74]);
        b.line(x - w, y - h + k, x, y - h + k, blend([63, 154, 87], [204, 249, 114], hash(i, k) * .79));
      }
    }
    for (const d of [-1, 1]) b.line(cx + d * 60, cy - d * 15, cx + d * 79, cy - 51 - d * 20, aqua, .84);
    sail(b, cx, cy - 51, 185, -.048 + .023 * sin(t * .58), .38);
    for (let j = 0; j < 5; j++) {
      const f = ease((t - j * 1.48 - 1) / 5);
      if (!f) continue;
      const x = cx + 19 + 107 * f, y = cy + 14 + f * (43 - j * 4) + 10 * sin(PI * f);
      b.line(x - 15, y - 4, x, y, aqua, .46);
      b.glint(x, y, warm, 1.16);
    }
  };
};

// Hull sections share a local axis. The near rim passes in front of the fuselage.
function ark(b: Brush, cx: number, cy: number, tilt: number, t: number) {
  const pos = (x: number, y: number): Point => [cx + x * cos(tilt) - y * sin(tilt), cy + x * sin(tilt) + y * cos(tilt)];
  function rim(front: boolean) {
    for (const x of [-23, 3]) {
      for (let j = 0; j <= 244; j++) {
        const a = PI * j / 244 + (front ? 0 : PI);
        const u = x + sin(a) * 12, v = cos(a) * 39;
        b.line(...pos(u - 6, v), ...pos(u + 6, v), dark);
        b.line(...pos(u - 4, v), ...pos(u + 5, v), blend(steel, white, (.5 + .5 * sin(a - 1.7)) * .9));
        if ((j + floor(t * 3)) % 10 < 3) b.dot(...pos(u, v), aqua);
        if (j % 41 === 0) b.line(...pos(x, 0), ...pos(u, v), steel);
      }
    }
  }
  rim(false);
  for (let j = -80; j < 90; j++) {
    const radius = j < -62 ? 13 : j < -35 ? 9 : j < 21 ? 12 : j < 45 ? 7 : 16 * sqrt(1 - ((j - 45) / 45) ** 2);
    for (let k = -radius; k <= radius; k++) {
      const paint = j < -62 || abs(j + 39) < 3 || abs(j - 50) < 4 ? copper : white;
      const shade = .39 - k / radius * .4 + .25 * cos(k * .33) - (j % 13 === 0 ? .25 : 0);
      b.dot(...pos(j, k), blend([14, 22, 58], paint, clamp(shade)));
    }
    if (j > 57 && j < 80) b.line(...pos(j, -6), ...pos(j, -3), j % 6 ? teal : dark);
    if (j % 5 === 0 && j < 45) b.dot(...pos(j, 2), aqua);
  }
  rim(true);
  for (const s of [-1, 1]) {
    b.line(...pos(29, s * 4), ...pos(29, s * 29), steel);
    b.dot(...pos(29, s * 29), warm);
    b.glow(...pos(-81, s * 7), 12, cool, .93);
  }
}

export const departure: PixelScene = b => {
  b.space(82, [83, 54, 133]);
  const home = b.globe(102, .83, -.44, -.33, .29);
  b.sun(306, 44, 1.31);
  return t => {
    home(64, 164, t);
    const p = ease(t / 11), cx = 153 + 98 * p, cy = 111 - p * 37;
    ark(b, cx, cy, -.32, t);
    for (const d of [-1, 1]) {
      const x = cx - 78, y = cy + 26 + 6 * d;
      for (let j = 0; j < 62; j++) {
        const h = (1 - j / 62) * 4, u = y + j * .33;
        b.line(x - j, u - h, x - j, u + h, cool, .95 * (1 - j / 62) ** 2);
      }
      b.glow(x, y, 34, cool, .8 + .12 * sin(9 * t));
      b.glint(x, y, aqua, 1.5);
    }
  };
};

export const shipyard: PixelScene = b => {
  b.space(99, [132, 65, 78]);
  b.sun(252, 45, 1.54);
  b.pebble(104, 60, 34, 1);
  for (const y of [26, 142]) {
    for (let i = 43; i < 354; i++) {
      const h = 2 + hash(floor(i / 9), y) * 8;
      b.line(i, y - h, i, y + h, blend(dark, steel, noise(i / 7, y)));
      b.dot(i, y - h, copper);
      if (i % 5 === 0) b.dot(i, y + 2, cool, .56);
    }
  }
  ark(b, 198, 93, -.054, 0);
  return t => {
    for (let j = 0; j < 12; j++) {
      const x = 70 + 23 * j;
      const lit = ease((t - j * .47) / 1.2);
      for (const d of [-1, 1]) {
        const y = d < 0 ? 32 : 139;
        b.line(x, y, x + 7, y, warm, lit);
        b.glow(x + 4, y, 30, warm, lit * .92);
      }
    }
    for (const d of [-1, 1]) {
      const power = ease((t - (d < 0 ? 1 : 5)) / 1.6);
      const x = 199 + d * 119, y = 105 + d * 18;
      const elbow: Point = [x - d * 11, 66 + power * 25];
      const tip: Point = [x - d * (19 + power * (41 + 6 * sin(t))), mix(y, 94, power) + d * 11];
      for (const [a, z] of [[[x, 26], elbow], [elbow, tip]] as [Point, Point][]) {
        for (let k = -5; k <= 5; k++)
          b.line(a[0] + k, a[1], z[0] + k, z[1], blend(dark, k > 0 ? steel : copper, 1 - abs(k / 6)));
        b.oval(...a, 8, 8, steel);
        b.oval(...a, 5, 5, dark);
        b.dot(...a, warm);
      }
      const heat = power * (.77 + .22 * cos(t * 19));
      b.glow(...tip, 33, cool, heat);
      if (power < .98) continue;
      b.glint(...tip, white, 1.4);
      for (let k = 0; k < 14; k++) {
        const p = (t * .93 + k / 14) % 1;
        b.dot(tip[0] + d * 32 * hash(k, d) * p, tip[1] + p * (hash(k, 2) - .5) * 43, warm, 1 - p);
      }
    }
  };
};
