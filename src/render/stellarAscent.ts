import { blend, field, type PixelScene, type Color } from './pixelScene';
import { drawCreature } from './creature';
import { stellarContour } from './stellarBody';
import { ocean, glacier, landScene, planet, fissure } from './ascentWorlds';
import { wandererScene } from './wanderers';
import { settlementPlan } from '../game/settlements';
import { creatureHabitat } from '../morphology';
import { evolvedForm } from '../game/formTraits';
import type { SpecimenState } from './specimen';
import { ease as smooth } from './hazardLight';
import { sailColors } from './stellarSails';
const colors = {
  ...sailColors,
  rosette: [152, 247, 255],
  octopus: [134, 255, 219],
  thread: [120, 246, 236],
  wanderers: [111, 255, 221],
};
export function ascentDuration({ home, biology }: SpecimenState) {
  return creatureHabitat(home, biology) === 'air' ? 12 : 15;
}
export function stellarAscent(state: SpecimenState): PixelScene {
  return (b) => {
    const { home, biology } = state;
    const env = creatureHabitat(home, biology);
    const id = evolvedForm(home, biology);
    const plan = settlementPlan(home, biology, env);
    const water = env === 'water',
      land = env === 'land',
      ice = land && plan.snowy,
      sub = water && home.kind === 'icy';
    const tint = colors[wandererScene(home, biology)];
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 180;
    const pen = sprite.getContext('2d')!;
    drawCreature(
      pen,
      {
        ...state,
        stage: 10,
        phase: 0,
        solitary: true,
        smallPortrait: true,
        title: '',
        kind: 'creature',
        stellar: true,
      },
      6,
    );
    const pose = pen.getImageData(0, 0, 180, 180).data;
    const { sin, cos, PI } = Math;

    // Bound the largest animated pose once, keeping the zoom constant while transforming.
    let extent = 1;
    for (const f of [0, 0.5, 1]) {
      for (const phase of [0, 1, 2.9, 4]) {
        let lo = Infinity,
          hi = -Infinity;
        stellarContour(
          (_u, v, _col, a) => {
            if ((a ?? 1) > 0.01) {
              lo = Math.min(lo, v);
              hi = Math.max(hi, v);
            }
          },
          pose,
          id,
          80,
          0,
          0,
          1,
          phase,
          tint,
          1,
          f,
        );
        extent = Math.max(extent, hi - lo);
      }
    }
    const size = 2 * Math.floor(Math.min(188, (80 * (land ? 130 : 139)) / extent) / 2);

    b.space(3, [96, 65, 194]);
    const globe = b.globe(151, 0.25, -0.88, 0.21, 0.3);
    // Three banks of sunlit vapour at different depths.
    const banks = [0, 1, 2].map((j) => {
      const palette = [
        [
          [255, 239, 178],
          [255, 182, 125],
          [221, 125, 133],
          [148, 89, 145],
          [90, 74, 139],
        ],
        [
          [255, 213, 147],
          [249, 142, 119],
          [192, 95, 120],
          [112, 67, 125],
          [65, 54, 112],
        ],
        [
          [247, 165, 146],
          [195, 104, 144],
          [113, 72, 137],
          [64, 52, 111],
          [32, 33, 79],
        ],
      ][j];
      const lines: [number, number, Color][] = [];
      for (let v = 0; v < 180; v++)
        for (let u = 0; u < 620; u++) {
          const x = u - 80;
          const h = 87 + 31 * j + 35 * sin(x * 0.009 + j * 0.5) - 14 * cos(x * 0.021 + j * 5);
          const depth = v - h + 60 * (field(x / 47 + 13 * j, v / 28) - 0.48) + 10 * (field(x / 11, v / 4) - 0.5);
          if (depth < 0) continue;
          const band = depth < 2 ? 0 : depth < 6 ? 1 : depth < 14 ? 2 : depth < 28 ? 3 : 4;
          lines.push([x, v, palette[band]]);
        }
      return lines;
    });
    return (elapsed: number) => {
      const t = elapsed - (water || land ? 3 : 0);
      const open = smooth((elapsed - 3.1) / 4.3);
      const level = -24 + 235 * open;
      const lift = smooth((elapsed - 4.9) / 2.8);

      const g = water || land ? smooth((elapsed - 1.6) / 7.6) : smooth((t - 1.3) / 5.3),
        rise = smooth((t - 6.8) / 3.3);
      const x = Math.round(land ? 179 + lift * 17 + 45 * rise : 164 + 32 * g + 45 * rise + 4 * sin(t)),
        y = Math.round(92 - 8 * rise + 3 * sin(t * 1.6) + (water ? 6 * (1 - open) : 0));
      const altitude = 18 * g + 137 * rise;
      const orbit = smooth((t - 7.5) / 3.8);
      if (orbit > 0)
        planet(b, globe, home.kind, 65 - 41 * orbit, 321 - 65 * smooth((t - 8) / 1.8) + 15 * orbit, t * 0.15);
      for (let row = 0; row < 180; row++) {
        const h = row - altitude;
        const color =
          h < 75
            ? blend([17, 35, 91], [119, 101, 171], smooth((h + 30) / 110))
            : blend([119, 101, 171], [255, 163, 116], smooth((h - 75) / 62));
        const opacity = 1 - smooth((t - 6.8 - row * 0.009) / 1.95);
        if (opacity > 0) b.box(0, row, 400, 1, color, opacity);
      }
      const air = 1 - rise;
      b.sun(359, 34 + 14 * air, 0.5 + 0.03 * sin(t * 2) + 0.62 * air);
      if (air > 0) {
        b.oval(359, 34 + 14 * air, 14 * air, 14 * air, [255, 246, 193], air);
        for (let k = 0; k < 32; k++) {
          const u = ((k * 123 - t * 4 + 550) % 520) - 60,
            v = 17 + ((k * 43) % 78) + altitude;
          b.line(u, v, u + 10 + (k % 17), v, [255, 215, 196], air * 0.21);
        }
        for (let j = 0; j < 3; j++) {
          const dx = Math.round(t * (2 + 3 * j)),
            dy = Math.round(altitude * (1 + j * 0.35));
          for (const [u, v, col] of banks[j]) b.dot(u - dx, v + dy, col, air);
        }
      }
      if (water && level < 200) ocean(b, elapsed, level, x, y, false);

      if (land && lift < 1) {
        if (ice) glacier(b, elapsed, lift, x);
        else landScene(b, elapsed, lift, x, plan.region, plan.seed);
      }
      b.glow(x, y, 115, [102, 128, 255], 0.24 + 0.4 * sin(PI * g));
      for (let i = 0; i < 78; i++) {
        const a = i * 2.4,
          r = 22 + ((i * 37 + 32 * t) % 155),
          f = sin((PI * (r - 22)) / 155) * sin(PI * g);
        const u = x + r * cos(a) * 1.32,
          v = y + r * sin(a) * 0.75;
        b.dot(u, v, [160, 239, 255], f);
        b.glow(u, v, 5, [85, 205, 255], 0.6 * f);
      }

      // Use a single pixel grid for the full body, then anchor the feet or centre.
      const points: [number, number, Color, number][] = [];
      let left = Infinity,
        right = -Infinity,
        top = Infinity,
        bottom = -Infinity;
      const capture = (u: number, v: number, col: Color, a = 1) => {
        if (a <= 0.01) return;
        left = Math.min(u, left);
        right = Math.max(u, right);
        top = Math.min(top, v);
        bottom = Math.max(bottom, v);
        points.push([u, v, col, a]);
      };
      stellarContour(capture, pose, id, size, 0, 0, 1, t, tint, 1, g);
      const dx = Math.round(x - (left + right) / 2);
      const mid = y - (top + bottom) / 2;
      const dy = Math.round(land ? mid * lift + (147 - bottom) * (1 - lift) : mid);
      for (const [u, v, col, a] of points) b.dot(u + dx, v + dy, col, a);
      if (sub && level < 200) fissure(b, elapsed, level, x);
      if (water && level < 200) ocean(b, elapsed, level, x, y, true);
      b.glow(x, y, 25, [156, 255, 255], 0.6 * Math.max(0, 1 - Math.abs(t - 2)));
    };
  };
}
