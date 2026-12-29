import type { Way } from '../../game/civilizations';
import type { SpecimenState } from '../specimen';
import { settlementArt } from '../settlement';
import { filmCreature } from './filmCreature';
import { filmStage } from './stage';
import { layer, W, H } from './landscape';

const { sin, cos, PI } = Math;
const ink = '#181432', mint = '#85ffdb', amber = '#ffb348', pearl = '#fff6b8';

export function practiceFilm(output: CanvasRenderingContext2D, specimen: SpecimenState,
  scene: 'first-practice' | 'pact', path: Way, choice: number) {
  const p = { ...specimen, stage: 10, phase: 4 };
  const { c, start, finish, plan, land, smooth, mix, rand, glow, line, box, oval, petal, alpha } = filmStage(output, p);
  const animal = filmCreature(c, p);
  const homes = layer();
  const { build, ledge } = settlementArt(homes, plan, p.home.terrainSeed, W, H);
  const pact = scene === 'pact';
  const travelling = !pact && path === 'nomad';
  const stops = [161, 236, 311];
  for (const x of travelling ? stops : [56, 344]) {
    const y = travelling ? 134 : 119;
    ledge(x, y, 44);
    build(x, y, travelling ? 21 : 30);
    if (!travelling) build(x + (x < 100 ? 29 : -29), y, 13);
  }
  if (!land && !travelling) ledge(200, 185, 90);

  function fruit(x: number, y: number, color = amber) {
    oval(x, y, 5, 5, ink);
    oval(x, y, 4, 4, color);
    oval(x - 1, y - 2, 2, 1, pearl);
  }
  function plant(t: number, x: number, growth: number, type: number) {
    const height = (type === 1 ? 76 : 53) * growth;
    for (let i = 0; i < 16; i++) {
      const u = i / 16;
      const bend = (v: number) => x + (type === 2 ? 52 * v : 7 * sin(6 * v + x + t)) * growth;
      const a = bend(u), b = 183 - height * u;
      line(a - 2, b - 2, bend(u + 1/16) - 2, b - height/16 - 2, ink, 5);
      line(a - 1, b - 1, bend(u + 1/16) - 1, b - height/16 - 1, '#41b888', 3);
      if (i % 3 === 1) {
        const d = i % 2 ? 1 : -1;
        petal(a, b, d > 0 ? -.7 : -2.44, 19 * growth, type === 1 ? 2 : 5,
          type === 1 ? '#c88c56' : '#1f867f', type === 1 ? pearl : mint);
        if (!type && growth > .72 && i > 5) fruit(a + d * 9, b);
      }
    }
  }
  return (t: number) => {
    start(t, .08 * smooth(.2, 5.7, t));
    c.drawImage(homes.canvas, 0, 0);
    const arrive = smooth(.2, 2.45, t);
    const progress = smooth(1.3, 5.5, t);
    function member(x: number, size: number, left: boolean, lift = 0) {
      animal(t, x, land ? 184 : 151 - lift + 4 * sin(t * 2 + size * 9), size, 0, land, left);
    }
    if (travelling) {
      const end = stops[choice];
      for (let i = 0; i < 3; i++) {
        const x = mix(85 - i * 32, end - i * 37, smooth(.3 + .32*i, 4.65 + .32*i, t));
        member(x, .41 - i * .06, false, -14);
        if (!land) for (let j = 0; j < 6; j++) oval(x - j * 5, 171 + 4 * sin(j + t * 5), 1, 1, mint);
      }
      glow(end, 120, 45, '#ffc76588');
      alpha(progress, () => member(end + 42, .39, true, -14));
    } else {
      const left = 60 + arrive * 53, right = 400 - left;
      member(left, .57, false);
      member(right, .48, true);
      if (pact && choice === 0) {
        for (let i = 0; i < 12; i++) {
          const f = smooth(.7 + .28*i, 2.45 + .28*i, t);
          fruit(mix(i % 2 ? left + 17 : right - 17, 179 + i % 4 * 13, f),
            mix(151, 177 - Math.floor(i / 4) * 11, f) - 37 * sin(f * PI));
        }
      } else if (pact && choice === 1) {
        for (const side of [-1, 1]) {
          const x = 200 + side * (52 - 22 * progress);
          member(x, .29, side > 0, -17);
          const f = smooth(1.7, 4.7, t - (side > 0 ? .8 : 0));
          line(x, 181, x - side * 8, 181 - 22 * f, amber, 3);
          petal(x - side * 8, 181 - 22 * f, side > 0 ? -2.4 : -.7, 13 * f, 3, '#4dd1a1', mint);
        }
      } else if (pact) {
        for (let i = 0; i < 6; i++) {
          const f = smooth(.85 + .48*i, 3.2 + .48*i, t);
          const x = mix(left + 18, right - 18, i % 2 ? f : 1 - f);
          if (i % 2) fruit(x, 163 - sin(f * PI) * 29);
          else petal(x, 173 - sin(f * PI) * 6, -.6, 18, 5, '#21827c', mint);
        }
      } else if (path === 'bio') {
        for (let i = 0; i < 3; i++) plant(t, 157 + i * (choice === 2 ? 24 : 42), .08 + .92 * smooth(.6 + .5*i, 4.2 + .45*i, t), choice);
      } else if (path === 'eco') {
        for (let i = 0; i < 3; i++) {
          const x = 153 + i * 46;
          plant(t, x, i === choice ? 1 - .68 * progress : .68 + .32 * progress, i === 1 ? 1 : 0);
          if (i === choice) alpha(sin(progress * PI), () => fruit(mix(x, left + 14, progress), 131 - 19 * sin(progress * PI)));
        }
      } else if (path === 'sym') {
        for (let i = 0; i < 18; i++) {
          const home = i < 9 || choice === 1 ? left : right;
          const x = mix(200 + 19 * sin(i), choice ? home + 26 * sin(t * 2 + i) : 420, progress);
          const y = mix(172 + 7 * cos(i), 151 + 20 * cos(t * 2 + i), progress);
          oval(x, y, 4, 2, ink);
          oval(x, y, 3, 1, mint);
          box(x + 2, y - 1, 1, 1, pearl);
        }
      } else if (path === 'info') {
        for (const x of [165, 235]) {
          box(x - 22, 126, 45, 59, ink);
          box(x - 19, 129, 39, 52, '#35426a');
          for (let i = 0; i < 24; i++) {
            const y = 137 + Math.floor(i/4) * 7;
            const a = 151 + i % 4 * 8;
            const f = x === 165 ? 0 : smooth(.5 + i * .15, 2 + i * .15, t);
            const color = rand(i + choice * 30) > .5 ? mint : amber;
            box(mix(a, a + 70, f), y - sin(f * PI) * 34, 5, 3, color);
          }
        }
      }
    }
    finish(t);
  };
}
