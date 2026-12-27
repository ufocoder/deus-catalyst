import { stellarAnatomy } from './stellarAnatomy.ts';
import { stellarOrgans } from './stellarOrgans.ts';
import type { FormId } from '../game/formTraits.ts';
import { blend, white, type Color } from './pixelScene.ts';
import type { Brush } from './epilogueStage.ts';

const { sin, floor, ceil } = Math;

// Growth follows the long axis. Bell-shaped bodies trail their lower lobes,
// while swimmers keep a broad head and grow a narrow, flexible tail.
const axial = new Set<FormId>(['fourWinged', 'flapper', 'upright', 'climber', 'fanWing',
  'jellyfish', 'octopus', 'lightTrap', 'lightWeaver', 'yeti', 'amoeba', 'balloon', 'skyReef', 'fan']);
const leftFacing = new Set<FormId>(['iceSeal', 'flipper', 'deepSinger', 'webbedOctopus', 'iceWalker']);
const radial = new Set<FormId>(['rayDisc', 'bubbles', 'halo', 'vortex', 'star', 'polyp', 'rosette', 'crown', 'network']);

function stellarGrowth(id: FormId | undefined, size: number, t: number, growth: number) {
  const vertical = id && axial.has(id);
  const direction = vertical || (id && leftFacing.has(id)) ? 1 : -1;
  const bell = id === 'octopus' || id === 'jellyfish' || id === 'lightTrap';
  const wing = id === 'flapper' || id === 'fourWinged' || id === 'glider' || id === 'wing';
  const disc = id && radial.has(id);
  const twist = disc || id === 'spiral' || id === 'vortex';
  const beat = sin(t * (wing ? 2.8 : 1.65));
  const length = 1 + growth * (vertical ? .36 : disc ? .49 : id === 'spiral' ? .58 : .61);
  const extent = ceil(size * (length - 1) / 2);
  // Sample backwards from the destination pixel grid to keep the tissue solid.
  const slices = Array.from({length: size + 2 * extent}, (_, i) => {
    const u = (i - extent + .5 - size / 2) * 2 / (size * length);
    const tail = disc ? u * u : (1 + u * direction) * .5;
    const axis = floor(90 + 90 * u * (1 + growth * .13 * (1 - u * u)));
    const flex = bell ? .14 * sin(t * 2 - u * 4) : wing ? .16 * beat : .038 * sin(t * 1.6 - u * 3);
    const width = ((vertical ? 1.02 : 1.06) - (disc ? .25 : .38) * tail * tail) * (1 + flex);
    const bend = tail * (.09 * sin(t * 1.4 - 5 * tail) + .065 * u);
    return { axis, width: 1 + (width - 1) * growth, bend: bend * growth };
  });
  return {
    extraX: vertical ? 0 : extent,
    extraY: vertical ? extent : 0,
    sample(i: number, j: number) {
      const {axis, width, bend} = slices[(vertical ? j : i) + extent];
      const cross = floor(90 + 180 * (((vertical ? i : j) + .5) / size - .5 - bend) / width);
      if (axis < 0 || axis >= 180 || cross < 0 || cross >= 180) return -1;
      let x = vertical ? cross : axis, y = vertical ? axis : cross;
      if (twist) {
        const r2 = ((x - 90) ** 2 + (y - 90) ** 2) / 4900;
        const angle = .16 * beat * r2 * growth;
        const c = Math.cos(angle), s = sin(angle);
        [x, y] = [Math.round(90 + (x-90)*c - (y-90)*s), Math.round(90 + (x-90)*s + (y-90)*c)];
      } else if (bell || wing) {
        const span = (x - 90) / 70;
        y += Math.round(beat * span * span * (wing ? 15 : 6));
      }
      if (x < 0 || x >= 180 || y < 0 || y >= 180) return -1;
      return 4 * (y * 180 + x);
    },
  };
}

// Trace the ribs in body coordinates so they bend with the silhouette.
// Only their light travels. The branching points stay fixed to the tissue.
function veinLight(id: FormId | undefined, size: number, t: number) {
  const vertical = id && axial.has(id);
  const coil = id === 'spiral' || id === 'vortex';
  const fan = coil || (id && radial.has(id));
  const rays = coil ? 14 : 10;
  const spacing = 21;
  const direction = vertical || (id && leftFacing.has(id)) ? 1 : -1;
  return (source: number) => {
    const x = (source / 4) % 180 - 90, y = floor(source / 720) - 90;
    let distance, travel, detail = 1;
    if (fan) {
      const r = Math.hypot(x, y);
      const angle = Math.atan2(y, x) + r * (coil ? .018 : .005);
      const sector = angle * rays / (2 * Math.PI);
      const nearest = Math.round(sector);
      distance = Math.abs(sector - nearest) * 2 * Math.PI * r / rays;
      // Fade alternate ribs as the camera recedes instead of changing the pattern.
      if (nearest % 2) detail = Math.min(1, Math.max(0, (size - 25) / 28));
      travel = r;
    } else {
      const u = direction * (vertical ? y : x);
      const v = Math.abs((vertical ? x : y) - 5 * sin(u * .06));
      const branch = (u - .65 * v - .006 * v * v) / spacing;
      distance = Math.min(v, Math.abs(branch - Math.round(branch)) * spacing);
      travel = u + .55 * v;
    }
    const pulse = .5 + .5 * sin(travel * .105 - 1.65 * t);
    const d = distance * size / 180;
    return detail * (.65 + .35 * pulse) * (Math.max(0, 1 - d) + .18 * Math.max(0, 1 - d / 2.4));
  };
}

// Find the rim on the final pixel grid
// so it stays one pixel wide even on the smallest member of the family.
export function stellarContour(dot: Brush['dot'], pixels: Uint8ClampedArray, id: FormId | undefined,
  size: number, x: number, top: number, sign: number, t: number, light: Color, alpha: number, growth = 1) {
  // Distant crown lobes and the four-winged tail gland can fall entirely
  // between samples. Compress the last part of the zoom, keeping the centre
  // and the size order of the three travellers.
  if (size < 60 && (id === 'crown' || id === 'fourWinged')) {
    const extra = Math.round((60 - size) ** 2 * (id === 'crown' ? .013 : .006));
    top -= Math.round(extra / 2);
    size += extra;
  }
  const { extraX: dx, extraY: dy, sample } = stellarGrowth(id, size, t, growth);
  const stride = size + 2 * dx + 2;
  const mask = new Uint8Array(stride * (size + 2 * dy + 2));
  // Thin limbs can fall between samples when a young traveller is far away.
  const radius = Math.max(1, floor(90 / size));
  function covered(k: number) {
    if (k < 0) return false;
    if (pixels[k + 3] >= 48) return true;
    const x = (k / 4) % 180;
    for (let row = -radius; row <= radius; row++)
      for (let col = -radius; col <= radius; col++)
        if (x + col >= 0 && x + col < 180 && pixels[k + 4 * (180 * row + col) + 3] >= 128) return true;
    return false;
  }
  for (let j = -dy; j < size + dy; j++) {
    for (let i = -dx; i < size + dx; i++) {
      const k = sample(i, j);
      if (covered(k)) mask[(j + dy + 1) * stride + i + dx + 1] = 1;
    }
  }
  const anatomy = id && stellarAnatomy(id, pixels, t, light);
  const shade = blend([57, 34, 148], light, .22);
  const shine = blend([64, 234, 255], light, .52);
  const rim = blend(light, white, .42);
  const veins = veinLight(id, size, t);
  const organ = id && stellarOrgans(id, t, pixels);
  const core = blend(light, light[0] > light[2] ? [255, 242, 138] : [113, 255, 223], .72);
  const detail = Math.min(1, size / 62);
  for (let j = -dy; j < size + dy; j++) {
    for (let i = -dx; i < size + dx; i++) {
      const k = (j + dy + 1) * stride + i + dx + 1;
      if (!mask[k]) continue;
      const edge = !mask[k - 1] || !mask[k + 1] || !mask[k - stride] || !mask[k + stride];
      const wave = .5 + .5 * sin((i * 6 - j * 8) / size + t * .8);
      // Two steps of directional rim light give translucent fins a folded edge.
      const lit = j + dy < 2 || !mask[k - 2*stride] || !mask[k - stride - 1];
      const shadow = !mask[k + 2*stride] || !mask[k + stride + 1];
      const hue = blend(shade, shine, lit ? .91 : shadow ? .08 : .16 + .53 * wave);
      const source = sample(i, j);
      function paint(col: Color, opacity: number) {
        if (growth < 1) {
          // The wave follows the tissue even when the silhouette bends.
          const radius = Math.hypot(source / 4 % 180 - 90, floor(source / 720) - 90);
          const f = Math.min(1, Math.max(0, (growth * 1.52 - radius / 92) * 3));
          const skin: Color = [pixels[source], pixels[source + 1], pixels[source + 2]];
          col = blend(blend(skin, col, f), [184, 255, 255], sin(Math.PI * f) * .76);
          const a = pixels[source + 3] / 255;
          opacity = a + (opacity - a) * f;
        }
        dot(x + sign * (i - size / 2), top + j, col, alpha * opacity);
      }
      const part = anatomy?.map[source / 4];
      if (part && anatomy && !edge) {
        const tint = blend(hue, anatomy.palette[part], part === 1 ? .57 : part === 2 || part === 3 ? .72 : .97);
        paint(tint, anatomy.opacity[part]);
        continue;
      }
      const aura = !edge && anatomy ? anatomy.glow[source / 4] / 255 : 0;
      const vein = edge ? 0 : veins(source) * (organ ? .44 : 1);
      const tissue = edge || !organ ? 0 : Math.min(1, organ(source)) * detail;
      const color = edge ? blend(hue, rim, !mask[k - stride] ? .78 : .4)
        : blend(blend(hue, rim, vein * .8), core, Math.min(1, tissue + aura));
      const opacity = edge ? .64 + .26 * wave
        : Math.min(.89, (lit || shadow ? .53 : .22) + .13 * wave ** 3 + .4 * vein + .6 * tissue + .62 * aura);
      paint(color, opacity);
    }
  }
}
