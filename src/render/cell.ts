import { drawMembrane } from './cellMembrane';
import { drawStrands } from './cellStrands';
import { scenery } from './scenery';
import { hash } from './noise';
import { type SpecimenState, pixelBrush, ice, fire, deep, tau } from './specimen';

function cellLayout(turn: number) {
  if (turn < 5) return { ring: 1, inner: 0, orbit: 0, radius: 52 };
  if (turn <= 10) return { ring: 3, inner: 0, orbit: 42, radius: 25 };
  if (turn < 16) return { ring: 6, inner: 0, orbit: 36, radius: 18 };
  if (turn < 20) return { ring: 8, inner: 1, orbit: 43, radius: 16 };
  return { ring: 10, inner: 4, orbit: 50, radius: 15 };
}

export function drawCell(c: CanvasRenderingContext2D, p: SpecimenState, t: number) {
  const { sin, cos, round, PI } = Math;
  const { dot } = pixelBrush(c);
  const { halo } = scenery(c, 0);
  const progress = Math.min(1, t / 1.2);
  const d = p.chemistry,
    n = d.length;
  const colony = p.stage === 1;
  const [, membrane, cargo, exchange, division, selection, catalysis, memory, energy, mutation, finish] =
    d.slice(14);
  const layout = p.cellTurn === undefined ? undefined : cellLayout(p.cellTurn);
  const inner = layout?.inner ?? 0;
  const count = layout
    ? layout.ring + inner
    : colony
      ? 3 + p.phase
      : division === 0
        ? 2
        : division === 2
          ? 4
          : 1;
  const mineral = membrane === 1;
  const sealed = exchange === 1;
  const open = n === 15 || (membrane === 2 && n === 16);
  for (let j = 0; j < count; j++) {
    const core = j < inner;
    const angle = (tau * (core ? j : j - inner)) / (core ? inner : count - inner) + t * 0.05;
    let orbit = colony
      ? p.moment === 'colony'
        ? 62 - 34 * progress
        : 28
      : (count === 1 ? 0 : count === 2 ? 40 : 43) * (p.moment === 'division' ? progress : 1);
    if (layout) {
      orbit = core ? (inner === 1 ? 0 : 19) : layout.orbit;
      if (layout.ring === 3) orbit += 5 * sin(t + j);
      if (p.moment === 'colony') orbit += 23 * (1 - progress);
    }
    const x = 90 + cos(angle) * orbit,
      y = 90 + sin(angle) * orbit + sin(t + j) * 2;
    const r = core
      ? inner === 1
        ? 22
        : 13
      : layout?.radius ??
        (colony
          ? 22 - p.phase * 2
          : count === 2
            ? 33
            : count === 4
              ? [31, 18, 26, 15][j]
              : division === 1
                ? 46
                : 56);
    const variant = selection === 1 ? j + 1 : 0;
    const rim = core
      ? '#ffd178'
      : inner && j % 3 === 0
        ? '#62d1ae'
        : mineral
          ? '#ffbc69'
          : variant % 2
            ? '#c79aff'
            : ice;
    const lobes = mutation === 2 ? 9 : mutation === 0 ? 5 : 3;
    function edge(a: number) {
      if (mineral) return (r * 0.94) / cos(((a + PI / 6) % (PI / 3)) - PI / 6);
      const amplitude = sealed || mutation === 1 ? 0.01 : mutation === 2 ? 0.14 : 0.06;
      return (
        (p.moment === 'shell' ? 0.35 + 0.65 * progress : 1) *
        r *
        (1 + amplitude * sin(a * lobes + t + variant) + 0.04 * cos(a * 2))
      );
    }
    if (!open) {
      drawMembrane(
        c,
        x,
        y,
        r,
        t,
        edge,
        rim,
        selection === 0 ? '#62d1ae' : rim,
        sealed,
        mineral,
        energy === 2,
      );
    }
    const beads = r > 30 && !open ? 60 : 24;
    for (let i = 0; i < beads; i++) {
      const a = (tau * i) / beads;
      const dist = edge(a) + (open ? sin(i * 4 + t) * 11 : 0);
      if (open && i % 5 < 2) continue;
      if (open) {
        dot(x + cos(a) * dist, y + sin(a) * dist, 2, '#4595bd');
        dot(x + cos(a) * dist, y + sin(a) * dist - 1, 1, ice);
      }
      if (energy === 0 && i % 2 === 0) {
        const d = dist + r * (0.11 + 0.025 * sin(t * 2 + i));
        const px = x + cos(a) * d,
          py = y + sin(a) * d;
        if (r > 30) halo(px, py, 5, '#ff762387');
        if (r > 30) dot(px, py, 1, fire);
        dot(px, py, 0, '#fff3ae');
      }
    }
    const pores = exchange === 0 ? 10 : exchange === 2 ? 3 : 0;
    for (let i = 0; i < pores; i++) {
      const a = (tau * i) / pores,
        dist = edge(a);
      const size = Math.max(1, round(r * 0.05));
      dot(x + dist * cos(a), y + dist * sin(a), size + 1, rim);
      dot(x + dist * cos(a), y + dist * sin(a), size, deep);
      const flow = dist + r * (0.2 - ((t * 0.22 + i * 0.14) % 0.4));
      dot(x + flow * cos(a), y + flow * sin(a), size - 1, exchange === 2 ? '#fbd678' : ice);
    }
    if (n === 16 || (cargo === 1 && n < 21)) continue;
    const proteins =
      (d[13] === 2 ? 0 : 3) + (cargo === 2 ? 9 : 0) + ([6, 2, 12][catalysis] ?? 0) + (finish === 2 ? 10 : 0);
    for (let i = 0; i < proteins; i++) {
      const a = i * 2.4 + t * (catalysis === 2 ? 0.56 : 0.12);
      const dist = r * (0.54 + 0.18 * sin(i * 7 + t * 0.38) ** 2);
      const px = x + dist * cos(a),
        py = y + dist * sin(a);
      const size = Math.max(1, round(r * (0.035 + 0.054 * hash(i, 12))));
      const glow = energy === 1 ? '#ffc355' : catalysis === 2 ? fire : '#52eddb';
      if (r > 30) halo(px, py, size * 3, glow + '7a');
      dot(px, py, size + 1, '#07193e99');
      dot(px, py, size, glow + '99');
      dot(px, py - 1, size - 1, glow);
      dot(px - size / 3, py - size / 2, size > 3 ? 1 : 0, '#e1ffff');
      if (catalysis === 0) dot(px + size, py + 1, round(size * 0.43), fire);
    }
    if ((cargo === 2 || (cargo !== 0 && d[13] === 1)) && n < 21) continue;
    const dna = memory === 0;
    const length = r * (memory === 2 ? 0.35 : d[14] === 1 ? 0.46 : d[10] === 1 ? 0.58 : 0.74);
    drawStrands(c, x, y, r, t + j, length, dna, mutation === 2);
  }
}
