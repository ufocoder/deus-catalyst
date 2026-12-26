import type { CreatureFilm } from '../../game/films';
import { drawCreature } from '../creature';
import { silhouette } from '../habitat';
import type { SpecimenState } from '../specimen';
import { filmArt, layer } from './landscape';
import { imitationFilm } from './imitation';
import { filmStage } from './stage';

const { sin, abs, PI, round } = Math;

export function evolutionFilm(output: CanvasRenderingContext2D, p: SpecimenState, scene: CreatureFilm) {
  if (scene === 'imitation') return imitationFilm(output, p);
  const { c, start, finish, look, smooth, glow, oval, line, mix, alpha, rand, flare } = filmStage(output, p);
  const sprite = layer(180, 180);
  const ink = filmArt(sprite);
  const actor = { ...p, solitary: true };
  const [, , , light] = look.colors;
  function paint(t: number) {
    sprite.clearRect(0, 0, 180, 180);
    drawCreature(sprite, actor, t);
  }

  // Draw on the actual silhouette so impulses follow even narrow or asymmetric bodies.
  function impulse(t: number, x: number, y: number) {
    const route = p.biology[11];
    const pulse = (t - 1.28) / (route === 2 ? 3.65 : 2.45);
    sprite.save();
    sprite.globalCompositeOperation = 'source-atop';
    for (let j = 0; j < (route === 1 ? 3 : 9); j++) {
      const spread = route === 1 ? (j - 1) * 5 : (j - 4) * 11;
      for (let i = 0; i < 80; i++) {
        const f = i / 80,
          u = x - f * (x - 30);
        const v = mix(y, 90 + spread, f) + 2 * sin(20 * f + j) + 4 * sin(7 * f);
        const lag = pulse - f - (route === 0 ? abs(j - 4) * 0.026 : 0);
        if (lag < 0 || lag > 0.58) continue;
        ink.alpha(1 - smooth(0.08, 0.58, lag), () => {
          if (route !== 2) ink.box(u, v, 2, 1, '#ffbe50');
          if ((i + j * 3) % 8 === 0) {
            ink.glow(u, v, 7, '#ff9a30bb');
            ink.oval(u, v, lag < 0.12 ? 2 : 1, 1, '#fffac5');
          }
        });
      }
    }
    sprite.restore();
  }

  // Read the moving rim of this particular body. Skip fine cilia so the
  // particles come to rest on tissue and then sink just beneath the surface.
  function feed(t: number, x: number, y: number, scale: number) {
    const { width, height } = sprite.canvas;
    const pixels = sprite.getImageData(0, 0, width, height).data;
    const opaque = (u: number, v: number) => pixels[(v * width + u) * 4 + 3] >= 128;
    for (let i = 0; i < 9; i++) {
      const arrival = 1.65 + i * .45;
      const approach = smooth(arrival - 2.2, arrival, t);
      const absorb = smooth(arrival + .16, arrival + 1.1, t);
      if (!approach || absorb === 1) continue;
      const dx = ((i * 5) % 9 - 4) * 5;
      const col = 90 + dx;
      let rim = 0;
      while (rim + 2 < height && !(opaque(col, rim) && opaque(col - 2, rim + 2) && opaque(col + 2, rim + 2))) rim++;
      if (rim + 2 >= height) continue;
      let depth = 1;
      while (depth < 17 && opaque(col, rim + depth)) depth++;
      const u = x + dx * scale;
      const v = y + (rim - 90) * scale;
      const px = mix(275 + rand(i) * 90 + 8 * sin(i + 4 * t), u, approach);
      const py = mix(8 + rand(i + 9) * 34, v - 2, approach) + absorb * depth * scale;
      alpha(smooth(0, .28, approach) * (1 - absorb ** 2), () => {
        glow(px, py, 8 + 4 * absorb, '#ff962c9c');
        oval(px, py, 2 - absorb, 2 - absorb, '#ffac37');
        oval(px, py - 1, 1, 1, '#fff8b0');
      });
    }
  }

  function closeup(t: number) {
    const nerve = scene === 'nerve-pulse';
    const contact = 1.28;
    const recoil = nerve ? smooth(2.2, 4.6, t) : 0;
    const grow = smooth(0.2, 3.9, t);
    const x = nerve ? 195 - recoil * 40 : 133 + 75 * grow;
    const y = 120 + 6 * sin(t * 1.6) - 13 * recoil;
    const scale = nerve ? 1.27 - 0.14 * sin(PI * recoil) : 0.54 + 0.51 * grow;
    start(t, 0.14 * smooth(0, 5, t));
    paint(t);
    const edge = nerve ? silhouette(sprite) : undefined;
    if (edge) impulse(t, edge.x, edge.y);
    glow(x, y, 108 * scale, light + '52');
    c.drawImage(sprite.canvas, round(x - 90 * scale), round(y - 90 * scale), 180 * scale, 180 * scale);
    if (edge) {
      const u = x + (edge.x - 90) * scale,
        v = y + (edge.y - 90) * scale;
      // A drifting spine touches one edge. The wave precedes the recoil.
      const distance = 122 * (1 - smooth(0, contact, t)) + 153 * smooth(contact, 3.45, t);
      for (let i = 0; i < 58; i++) {
        const sx = u + distance + 1.45 * i,
          sy = v - i * 0.46 + 2 * sin(i * 0.15);
        const size = 1 + 11 * sin((PI * i) / 58) ** 2;
        oval(sx, sy, 2, size, '#952d56');
        oval(sx, sy - size / 3, 1, size * 0.55, '#ff866e');
        if (i % 5 === 0) line(sx, sy, sx + 3, sy + size * 0.8, '#ffd780');
      }
      alpha(1 - smooth(0, 0.45, abs(t - contact)), () => {
        glow(u, v, 36, '#ffbc47ea');
        flare(u, v, 7, '#fff9cb');
      });
    } else feed(t, x, y, scale);
    finish(t);
  }

  return closeup;
}
