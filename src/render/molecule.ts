import { type SpecimenState, pixelBrush, ice } from './specimen';
export function drawMolecule(c: CanvasRenderingContext2D, p: SpecimenState, t: number) {
  const { sin, cos } = Math;
  const { box, dot } = pixelBrush(c);
  const source = p.chemistry[4];
  const warm = source === 2 || (source === 0 && p.home.kind === 'icy');
  const bolt = source === 0 && !warm;
  const glow = warm ? '#ff8b45' : source === 1 ? '#b990ff' : ice;
  const ease = (v: number) => {
    const u = Math.max(0, Math.min(1, v));
    return u * u * (3 - 2 * u);
  };
  function line(x: number, y: number, u: number, v: number, color: string, width = 1) {
    const n = Math.max(1, Math.ceil(Math.hypot(u - x, v - y)));
    for (let i = 0; i <= n; i++) box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, width, width, color);
  }
  const halo = c.createRadialGradient(90, 90, 8, 90, 90, 82);
  halo.addColorStop(0, '#144467');
  halo.addColorStop(1, '#03060900');
  c.fillStyle = halo;
  c.fillRect(0, 0, 180, 180);
  c.globalAlpha = 0.72 * (1 - ease((t - 0.35) / 0.7));
  if (bolt) {
    const path = [
      [56, 8],
      [75, 35],
      [68, 39],
      [87, 58],
      [80, 61],
      [91, 89],
    ];
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1],
        [u, v] = path[i];
      line(x, y, u, v, '#398bcb', 3);
      line(x + 1, y, u + 1, v, ice);
    }
  } else if (source === 1) {
    for (let i = 0; i < 5; i++) line(15 + i * 8, 0, 80 + i * 8, 96, glow, (i % 2) + 1);
  }
  for (let i = 0; i < 32; i++) {
    const d = (i * 17 + t * 42) % 75;
    const a = i * 2.4;
    const x = 90 + cos(a) * (75 - d * 0.7) + sin(t * 3 + i) * 4;
    const y = warm ? 163 - d : 90 + sin(a) * (75 - d * 0.7);
    dot(x, y, i % 4 ? 1 : 2, glow);
  }
  c.globalAlpha = 1;
  // Stylised structural diagram. Each group drifts into place as a unit.
  const groups = [
    [77, 96, -22, 35, 0.04],
    [109, 78, 28, -52, 0.32],
    [46, 77, -43, -34, 0.59],
    [139, 97, 37, 43, 0.85],
  ].map(([x, y, dx, dy, delay], i) => {
    const remaining = 1 - ease((t - delay) / 0.76);
    return {
      x: x + dx * remaining + sin(t * 3 + i) * remaining * 6,
      y: y + dy * remaining + cos(t * 3 + i) * remaining * 6,
    };
  });
  // Rotate the bond endpoints, keeping each atom on its own pixel grid.
  const angle = 0.08 * sin(2 * t);
  const rotate = (x: number, y: number) => ({
    x: x * cos(angle) - y * sin(angle),
    y: x * sin(angle) + y * cos(angle),
  });
  for (const group of groups) {
    const pos = rotate(group.x - 90, group.y - 90);
    group.x = 90 + pos.x;
    group.y = 90 + pos.y + 2 * sin(3 * t);
  }
  const palette = {
    carbon: ['#145a85', '#48badc', '#a0efff'],
    nitrogen: ['#433698', '#8874ed', '#d3c3ff'],
    oxygen: ['#a23833', '#fb7442', '#ffbc75'],
    hydrogen: ['#6689ad', '#c3e3ed', '#ffffff'],
  };
  function atom(x: number, y: number, r: number, colors: string[]) {
    dot(x, y, r + 1, '#04162c');
    dot(x, y, r, colors[0]);
    dot(x, y - 1, r - 1, colors[1]);
    dot(x - 1, y - 2, Math.max(1, r - 3), colors[2]);
    box(x - r * 0.4, y - r * 0.55, 2, 2, '#fff');
  }
  for (const [a, b, start] of [
    [0, 1, 0.85],
    [0, 2, 1.12],
    [1, 3, 1.38],
  ]) {
    const u = groups[a],
      v = groups[b];
    const k = ease((t - start) / 0.23);
    if (!k) continue;
    line(u.x, u.y, u.x + (v.x - u.x) * k, u.y + (v.y - u.y) * k, k < 1 ? glow : '#88cce3', 3);
    if (k < 1) dot(u.x + (v.x - u.x) * k, u.y + (v.y - u.y) * k, 3, '#fff5cd');
  }
  for (const [i, dx, dy] of [
    [0, -13, 20],
    [0, 15, 20],
    [2, -20, 10],
    [2, -2, -22],
    [3, 12, -16],
  ]) {
    const { x, y } = groups[i];
    const pos = rotate(dx, dy);
    line(x, y, x + pos.x, y + pos.y, '#81b5cf', 2);
    atom(x + pos.x, y + pos.y, 4, palette.hydrogen);
  }
  const { x, y } = groups[1];
  const oxygen = rotate(0, -30);
  for (const offset of [-3, 2]) line(x + offset, y, x + offset + oxygen.x, y + oxygen.y, '#b7dcea', 2);
  atom(x + oxygen.x, y + oxygen.y, 8, palette.oxygen);
  groups.forEach(({ x, y }, i) =>
    atom(x, y, i === 3 ? 8 : 10, i < 2 ? palette.carbon : i === 2 ? palette.nitrogen : palette.oxygen),
  );
}
