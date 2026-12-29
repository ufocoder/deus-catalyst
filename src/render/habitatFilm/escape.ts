import { escapeFrame } from '../../game/creatureLife';
import { drawCreature } from '../creature';
import type { SpecimenState } from '../specimen';
import { layer } from './landscape';
import { filmStage } from './stage';

const { sin, cos, PI, round } = Math;

export function escapeFilm(output: CanvasRenderingContext2D, p: SpecimenState) {
  const { c, start, finish, smooth, glow, oval, line, alpha, rand, pixel } = filmStage(output, p);
  const animal = layer(180, 180);
  const actor = { ...p, solitary: true };
  const sense = p.biology[12], defence = p.biology[15];
  return (t: number) => {
    const f = escapeFrame(t, sense, defence);
    const lunge = smooth(2.65, 3.8, t) - smooth(3.9, 5, t);
    start(t, .096 * lunge);
    const cue = smooth(.4, f.cue, t) - smooth(f.cue + .15, f.cue + .8, t);
    alpha(cue, () => {
      if (sense === 0) {
        const dark = p.home.kind === 'icy';
        glow(201, 140, 108, dark ? '#9cfff6ca' : '#010426ee');
        if (dark) for (let i = 0; i < 16; i++) oval(125 + rand(i) * 90, 90 + rand(i + 8) * 94, 2, 2, '#c2ffff');
      } else if (sense === 1) {
        for (let i = 0; i < 64; i++) {
          const u = (rand(i + 1) + t * .58) % 1;
          const y = 144 + 9 * sin(u * 9 - 5 * t) + (rand(i + 80) - .5) * 28;
          oval(42 + 165 * u, y, 1.5, 1, '#fac474');
        }
      } else for (let j = 0; j < 4; j++) {
        const r = 62 + ((t * 70 + 27 * j) % 111);
        for (let a = -.58; a < .58; a += .006) pixel(40 + cos(a) * r, 144 + sin(a) * r, '#9deeff99');
      }
    });
    // The spine bends with a phase lag towards the tail. Paired fins fold on the strike.
    const head = f.hunter, y = 146 + 4 * sin(t * 3);
    const fin = 38 - 20 * lunge;
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 19; j++) {
        line(head - 29 - j, y, head - 64 - j, y + sign * (fin + 6 * sin(t * 4 + j / 12) - j * .6), '#784054');
      }
    }
    for (let i = 111; i >= 0; i--) {
      const u = i / 111, v = y + u * u * sin(7 * t - u * 5 + 6 * lunge) * 23;
      const r = 2 + 19 * sin(PI * (u ** .65));
      oval(head - i, v, 2, r, '#341f3a');
      oval(head - i, v - r * .23, 1, r * .65, i % 16 < 3 ? '#914557' : '#c96254');
      pixel(head - i, v - r * .87, '#ef9973');
    }
    for (const sign of [-1, 1]) {
      const tip = y + sign * (4 + 12 * lunge);
      line(head - 15, y, head + 14, tip, '#512439', 7);
      line(head - 14, y + sign * 3, head + 14, tip, '#e98666', 3);
      for (let i = 0; i < 4; i++) line(head + 11 - i * 4, tip - sign * i * 2, head + 9 - i * 4, tip - sign * (i * 2 + 4), '#ffe3ad');
    }
    oval(head - 16, y - 6, 5, 4, '#21162d');
    oval(head - 15, y - 6, 2, 2, '#ffdc82');
    animal.clearRect(0, 0, 180, 180);
    drawCreature(animal, actor, t + f.dodge * 1.7);
    glow(f.x, f.y, 52, '#76fef260');
    c.save();
    c.translate(round(f.x), round(f.y));
    c.rotate(f.angle);
    c.drawImage(animal.canvas, -46, -46, 92, 92);
    c.restore();
    finish(t);
  };
}
