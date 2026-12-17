import { drawImpurities, pullCell } from './cellHazards';
import { cellStage } from '../game/cellProfile';
import { type SpecimenState, pixelBrush, ice, fire, deep, tau } from './specimen';

const cellLayouts = [
  { ring: 1, inner: 0, orbit: 0, radius: 52 },
  { ring: 3, inner: 0, orbit: 42, radius: 25 },
  { ring: 6, inner: 0, orbit: 39, radius: 17 },
  { ring: 8, inner: 1, orbit: 44, radius: 15 },
  { ring: 10, inner: 4, orbit: 52, radius: 14 },
];

export function drawCell(c: CanvasRenderingContext2D, p: SpecimenState, t: number) {
  const { sin, cos, round, PI } = Math;
  const { box, dot } = pixelBrush(c);
  const progress = Math.min(1, t / 1.2);
  const d = p.chemistry,
    n = d.length;
  const colony = p.stage === 1;
  const [, membrane, cargo, exchange, division, selection, catalysis, memory, energy, mutation, finish] =
    d.slice(14);
  const layout = p.cellTurn === undefined ? undefined : cellLayouts[cellStage(p.cellTurn)];
  const inner = layout?.inner ?? 0;
  const count = layout ? layout.ring + inner : colony ? 3 + p.phase : division === 0 ? 2 : division === 2 ? 4 : 1;
  const dense = layout && layout.ring >= 6;
  const mineral = membrane === 1;
  const sealed = exchange === 1;
  const open = n === 15 || (membrane === 2 && n === 16);
  const turn = p.hazard === 'tear' ? .08 + .08 * sin(t * .56) : t * .05;
  if (dense) {
    // Keep a narrow band of contact visible between neighbouring cells.
    c.beginPath();
    for (let j = p.hazard === 'tear' ? 1 : 0; j < layout.ring; j++) {
      const a = turn + tau * j / layout.ring;
      c.lineTo(90 + cos(a) * layout.orbit, 90 + sin(a) * layout.orbit);
    }
    if (p.hazard !== 'tear') c.closePath();
    c.strokeStyle = mineral ? '#714050' : '#216773';
    c.lineWidth = 6;
    c.stroke();
  }
  for (let j = 0; j < count; j++) {
    const core = j < inner;
    const angle = (tau * (core ? j : j - inner)) / (core ? inner : count - inner) + turn;
    let orbit = colony
      ? p.moment === 'colony' ? 62 - 34 * progress : 28
      : (count === 1 ? 0 : count === 2 ? 40 : 43) * (p.moment === 'division' ? progress : 1);
    if (layout) {
      orbit = core ? (inner === 1 ? 0 : 20) : layout.orbit;
      if (layout.ring === 3) orbit += 5 * sin(t + j);
      if (p.moment === 'colony') orbit += 23 * (1 - progress);
    }
    let x = 90 + cos(angle) * orbit,
      y = 90 + sin(angle) * orbit + sin(t + j) * (dense ? .6 : 2);
    const r = core ? (inner === 1 ? 22 : 12) : layout?.radius ?? (colony
      ? 22 - p.phase * 2
      : count === 2
        ? 33
        : count === 4
          ? [31, 18, 26, 15][j]
          : division === 1
            ? 46
            : 56);
    if (p.hazard === 'tear' && j === inner) [x, y] = pullCell(c, x, y, r, t);
    const variant = selection === 1 ? j + 1 : 0;
    const rim = core ? '#ffd178' : inner && j % 3 === 0 ? '#62d1ae' : mineral ? '#ffbc69' : variant % 2 ? '#c79aff' : ice;
    const lobes = mutation === 2 ? 9 : mutation === 0 ? 5 : 3;
    function edge(a: number) {
      if (mineral) return (r * 0.94) / cos(((a + PI / 6) % (PI / 3)) - PI / 6);
      const amplitude = dense ? .025 : sealed || mutation === 1 ? 0.01 : mutation === 2 ? 0.14 : 0.06;
      return (
        (p.moment === 'shell' ? 0.35 + 0.65 * progress : 1) *
        r *
        (1 + amplitude * sin(a * lobes + t + variant) + 0.04 * cos(a * 2))
      );
    }
    // At tissue scale show the two layers and the genome, without individual transport particles.
    if (dense) {
      const border = core ? '#f5bc76' : mineral ? '#e79b69' : variant % 2 ? '#ad97df' : '#62cbbd';
      const fill = core ? '#563249' : mineral ? '#3d2543' : '#0b344c';
      const shine = core || mineral ? '#ffe0a2' : '#acf4f0';
      const cx = round(x), cy = round(y);
      for (let dy = -r-2; dy <= r+2; dy++) {
        for (let dx = -r-2; dx <= r+2; dx++) {
          const depth = mineral
            ? r * .93 - Math.max(Math.abs(dx), Math.abs(dx) * .5 + Math.abs(dy) * .866)
            : edge(Math.atan2(dy, dx)) - Math.hypot(dx, dy);
          if (depth < -1) continue;
          const lit = dx + dy < -r * .7;
          const color = depth < 0 ? deep : depth < 1.65 ? (lit ? shine : border)
            : depth < 4 && lit ? (core || mineral ? '#814454' : '#175770') : fill;
          box(cx + dx, cy + dy, 1, 1, color);
        }
      }
      const dna = memory === 0;
      const length = Math.floor(r * .6);
      for (let k = -length; k <= length; k++) {
        const v = round(sin(k * 3.8 / length + t * .6 + j) * r * .19);
        if (dna && k % 4 === 0) box(cx+k, cy-Math.abs(v), 1, 2*Math.abs(v), '#548ea2');
        if (dna) box(cx+k, cy-v, 1, 2, '#91e4eb');
        box(cx+k, cy+v, 1, 2, '#ffa16d');
      }
      continue;
    }
    // Build the contour from the inherited shell and the current transport mode.
    if (!open) {
      c.beginPath();
      for (let i = 0; i < 120; i++) {
        const a = (tau * i) / 120;
        c.lineTo(round(x + edge(a) * cos(a)), round(y + edge(a) * sin(a)));
      }
      c.closePath();
      c.fillStyle = mineral ? '#492946' : energy === 2 ? '#122039' : '#0d435e';
      c.fill();
      c.lineJoin = 'round';
      c.strokeStyle = selection === 0 ? '#62d1ae' : deep;
      c.lineWidth = sealed ? 10 : 6;
      c.stroke();
      c.strokeStyle = rim;
      c.lineWidth = mineral || sealed ? 4 : 2;
      c.stroke();
    }
    const beads = open ? 24 : 60;
    for (let i = 0; i < beads; i++) {
      const a = (tau * i) / beads;
      const dist = edge(a) + (open ? sin(i * 4 + t) * 11 : sealed ? -5 : 0);
      if (open && i % 5 < 2) continue;
      dot(x + cos(a) * dist, y + sin(a) * dist, open ? 2 : 1, open ? '#4595bd' : rim);
      if (energy === 0 && i % 2 === 0) dot(x + cos(a) * (dist + 6), y + sin(a) * (dist + 6), 1, fire);
    }
    const pores = exchange === 0 ? 10 : exchange === 2 ? 3 : 0;
    for (let i = 0; i < pores; i++) {
      const a = (tau * i) / pores,
        dist = edge(a);
      dot(x + dist * cos(a), y + dist * sin(a), 3, deep);
      const flow = dist + 10 - ((t * 12 + i * 7) % 20);
      dot(x + flow * cos(a), y + flow * sin(a), 2, exchange === 2 ? '#fbd678' : ice);
    }
    if (p.hazard === 'impurities') drawImpurities(c, x, y, edge, t);
    if (n === 16 || (cargo === 1 && n < 21)) continue;
    const proteins =
      (d[13] === 2 ? 0 : 3) + (cargo === 2 ? 9 : 0) + ([6, 2, 12][catalysis] ?? 0) + (finish === 2 ? 10 : 0);
    for (let i = 0; i < proteins; i++) {
      const a = i * 2.4 + t * (catalysis === 2 ? 1 : 0.18),
        dist = r * (0.48 + 0.21 * sin(i * 7) ** 2);
      const px = x + dist * cos(a),
        py = y + dist * sin(a);
      const size = r > 40 ? 4 : 2;
      dot(px, py, size, energy === 1 ? '#ffc355' : catalysis === 2 ? fire : '#52d6cd');
      dot(px - 1, py - 1, 1, '#e1ffff');
      if (catalysis === 0) dot(px + size, py + 1, 2, fire);
    }
    if ((cargo === 2 || (cargo !== 0 && d[13] === 1)) && n < 21) continue;
    const dna = memory === 0;
    const length = r * (memory === 2 ? 0.35 : d[14] === 1 ? 0.46 : d[10] === 1 ? 0.58 : 0.74);
    for (let k = -length; k <= length; k++) {
      const v = sin((k / r) * (mutation === 2 ? 16 : 9) + t) * r * 0.23;
      if (dna && round(k) % 4 === 0) box(x + k, y - Math.abs(v), 1, 2 * Math.abs(v), '#62aaca');
      box(x + k, y + v, 2, 2, fire);
      if (dna) box(x + k, y - v, 2, 2, ice);
    }
  }
}
