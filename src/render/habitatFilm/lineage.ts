import { filmStage } from './stage';
import { layer } from './landscape';
import { dragonflyGrowth } from './dragonflyGrowth';
import { drawCreature } from '../creature';
import { colonyPlan } from '../colonyPlans';
import { evolvedForm } from '../../game/formTraits';
import type { SpecimenState } from '../specimen';
const { sin, cos, PI, round } = Math;
export function lineage(out: CanvasRenderingContext2D, specimen: SpecimenState) {
  const state: SpecimenState = {
    ...specimen,
    kind: 'creature',
    solitary: true,
    smallPortrait: true,
    stage: 10,
    walking: false,
  };
  const id = evolvedForm(state.home, state.biology) ?? 'spindle';
  if (id === 'glider') return dragonflyGrowth(out, state);
  const { c, start, finish, smooth, oval, line, glow, flare, look } = filmStage(out, state);
  const env = look.env;
  const land = env === 'land',
    air = env === 'air',
    sprite = layer(180, 180);
  const [ink, shade, skin, light, white] = look.colors;
  const larva = state.biology.slice(0, 29);
  const { nodes: seeds, edges } = colonyPlan(id);
  // Sample the outline of this lineage's organ buds to place the developing cells.
  drawCreature(sprite, { ...state, stage: 6, biology: larva, adaptation: 0.23, maturity: 0, historyBranch: id }, 3);
  const data = sprite.getImageData(0, 0, 180, 180).data;
  const buds = seeds.map(([sx, sy]) => {
    const a = Math.atan2(sy, sx),
      dx = cos(a),
      dy = sin(a);
    let r = 9;
    for (let j = 1; j < 84; j++) if (data[(round(90 + j * dy) * 180 + round(90 + j * dx)) * 4 + 3] > 100) r = j;
    return [dx * r * 0.78, dy * r * 0.78];
  });
  return (t: number) => {
    const collect = smooth(0.3, 2.4, t),
      arrange = smooth(1.7, 3.8, t),
      birth = smooth(3.1, 4.35, t);
    const organs = smooth(3.55, 7.2, t),
      adult = smooth(7.25, 10.65, t);
    const tx = (t * 6.5) / 12;
    start(tx, 0);
    const x = round(200 + (land ? 0 : 8 * sin(t * 1.1) + 13 * adult));
    let y = round(115 + (air ? 8 : 4) * sin(2 * t) * (land ? 1 - birth : 1));
    let size = round(184 + 20 * adult);
    if (birth > 0) {
      sprite.clearRect(0, 0, 180, 180);
      drawCreature(
        sprite,
        {
          ...state,
          stage: t < 7.2 ? 6 : 10,
          biology: t < 7.2 ? larva : state.biology,
          adaptation: 0.23 + 0.45 * organs,
          maturity: adult,
          historyBranch: id,
        },
        t,
      );
      const pixels = sprite.getImageData(0, 0, 180, 180).data;
      let bottom = 90,
        top = 90;
      for (let k = 3; k < pixels.length; k += 4)
        if (pixels[k] >= 100) {
          const row = Math.floor(k / 720);
          bottom = Math.max(bottom, row);
          top = Math.min(top, row);
        }
      if (land) {
        size = Math.min(size, Math.floor((161 * 180) / (bottom - top + 1)));
        y = round(y + (180 - y - ((bottom - 90) * size) / 180) * birth);
        c.save();
        c.globalAlpha = 0.5 * birth;
        oval(x, 181, 35 + adult * 17, 4, ink);
        c.restore();
      }
      c.save();
      c.globalAlpha = birth;
      c.drawImage(sprite.canvas, round(x - size / 2), round(y - size / 2), size, size);
      c.restore();
    }
    if (birth < 1) {
      const nodes = seeds.map(([u, v], i) => {
        const [a, b] = buds[i],
          s = 1 - 0.12 * collect;
        return [
          x + (s * u + 2 * sin(2 * t + i)) * (1 - arrange) + arrange * a,
          y + (s * v + 2 * cos(t * 2 + i)) * (1 - arrange) + arrange * b,
        ];
      });
      c.save();
      c.globalAlpha = 1 - birth;
      for (let pass = 0; pass < 3; pass++)
        for (const [i, j] of edges) {
          const [u, v] = nodes[i],
            [a, b] = nodes[j];
          const radius = [10, 8, 6][pass] + collect - 3 * arrange;
          for (let k = 0; k <= 18; k++)
            oval(u + ((a - u) * k) / 18, v + ((b - v) * k) / 18, radius, radius, [ink, light, shade][pass]);
        }
      for (const [k, [i, j]] of edges.entries()) {
        const [u, v] = nodes[i],
          [a, b] = nodes[j];
        line(u, v, a, b, skin, 2);
        const f = (t - 0.6 - (k / edges.length) * 1.95) * 2;
        if (f > 0 && f < 1) flare(u + (a - u) * f, v + (b - v) * f, 3, '#fff6b8');
      }
      for (const [i, [u, v]] of nodes.entries()) {
        const pulse = Math.max(0, 1 - Math.abs(t - 0.7 - (i / nodes.length) * 2) * 3);
        const r = 6 - 2 * arrange + pulse;
        oval(u, v, r + 2, r + 2, shade);
        oval(u, v, r, r, skin);
        oval(u - 1, v - 1, r * 0.7, r * 0.65, pulse > 0.4 ? '#ffda67' : light);
        oval(u - 2, v - 2, 2, 2, white);
        if (pulse) glow(u, v, 17, '#ffb453ac');
      }
      c.restore();
    }
    const spark = sin(PI * birth);
    if (spark > 0) {
      c.save();
      c.globalAlpha = spark;
      glow(x, y, 75, '#ffd484db');
      for (let i = 0; i < 16; i++) flare(x + 58 * birth * cos(i * 2.4), y + 46 * birth * sin(i * 2.4), 2, white);
      c.restore();
    }
    finish(tx);
  };
}
