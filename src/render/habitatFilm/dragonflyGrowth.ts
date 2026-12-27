import { filmStage } from './stage';
import { drawDragonfly } from '../lineageSprites';
import { ease as smooth } from '../hazardLight';
import type { SpecimenState } from '../specimen';
export function dragonflyGrowth(c: CanvasRenderingContext2D, actor: SpecimenState) {
  const { sin, cos, PI } = Math;
  const { c: p, start, finish, oval, line, glow, flare } = filmStage(c, actor);
  const ease = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
  function draw(t: number) {
    const g = ease(t, 1.3, 4.4),
      h = ease(t, 3.8, 5.1),
      f = ease(t, 6.1, 8.9),
      lift = ease(t, 8, 10.6);
    const x = Math.round(175 + 16 * g + 42 * lift + 7 * sin(t * 1.6)),
      y = Math.round(120 + 20 * g - 46 * lift + 6 * sin(2 * t));
    start((t * 6.5) / 12, 0.05 * sin((PI * t) / 12));
    glow(x, y, 100, '#e998db41');
    for (let j = 0; j < 3; j++) {
      const u = 400 - ((t * 15 + j * 137) % 450);
      for (let i = 0; i < 40; i++)
        line(
          u + i,
          54 + j * 63 + 2 * sin(i * 0.1 + t),
          u + i + 1,
          54 + j * 63 + 2 * sin((i + 1) * 0.1 + t),
          '#d9fbff20',
        );
    }
    if (h > 0) {
      p.save();
      p.translate(x - 16, y);
      p.scale(-1, 1);
      drawDragonfly(p, t, 1, { wings: f, tail: 0.31 + 0.69 * ease(t, 4.3, 6.7), crest: ease(t, 5, 7.3) });
      p.restore();
    }
    if (h < 1) {
      p.save();
      p.globalAlpha = 1 - h;
      const cells = [];
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6;
        const scale = 1 + 0.22 * cos(a * 3 + 1) + 0.07 * sin(3 * t + a);
        const u = x + 47 * cos(a) * scale * (1 - g) + (38 - i * 6) * g;
        const v = y + 27 * sin(a) * scale * (1 - g) + (i % 2 ? 7 : -7) * g;
        cells.push([u, v]);
        const d = (1 - g) * (22 + 6 * sin(t * 3 + i));
        line(u, v, u + d * cos(a + 0.2 * sin(t * 3 + i)), v + d * sin(a + 0.2 * sin(t * 3 + i)), '#cf98ff', 2);
      }
      for (let pass = 0; pass < 3; pass++)
        for (let i = 0; i < 12; i++) {
          const [u, v] = cells[i];
          const col = ['#281335', '#fff3d3', '#411d5e'][pass];
          const w = [17, 15, 12][pass] - g * 4;
          for (let k = 0; k <= 20; k++) oval(x + ((u - x) * k) / 20, y + ((v - y) * k) / 20, w, w, col);
        }
      for (let i = 0; i < 12; i++) {
        const [u, v] = cells[i],
          a = 1 - Math.min(1, Math.abs((t * 6 - i) % 12) / 2);
        line(x, y, u, v, '#ffb364', 2);
        oval(u, v, 8 - g * 3, 7 - g * 2, g > 0.3 + i * 0.04 ? '#e98450' : '#a666dc');
        oval(u - 1, v - 2, 4, 3, '#fcd2ff');
        if (a > 0) glow(u, v, 26, '#ffbd55aa');
      }
      oval(x, y, 16, 13, '#9b62d3');
      oval(x, y, 11, 8, '#ffda67');
      flare(x, y, 4, '#ffffbb');
      p.restore();
    }
    const flash = Math.sin(PI * h);
    if (flash > 0) {
      p.save();
      p.globalAlpha = flash;
      glow(x, y, 95, '#ffd877e0');
      for (let j = 0; j < 14; j++) flare(x + 65 * h * cos(j * 2.4), y + 39 * h * sin(j * 2.4), 2, '#fffacf');
      p.restore();
    }
    for (let j = 0; j < 2; j++) {
      const a = ease(t, 8.6 + j * 0.4, 10.8 + j * 0.25);
      if (a) {
        p.save();
        p.translate(Math.round(-40 + a * (154 + j * 100)), Math.round(147 + j * 46 + 5 * sin(t * 3 + j)));
        p.scale(-0.43 + j * 0.12, 0.43 - j * 0.12);
        drawDragonfly(p, t + j + 0.5);
        p.restore();
      }
    }
    finish((t * 6.5) / 12);
  }
  return draw;
}
