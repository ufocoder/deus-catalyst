import { light } from './hazardLight.ts';
import { pixelBrush, tau } from './specimen.ts';

const { sin, cos, abs, atan2, hypot, exp, round, floor, min, max } = Math;

export const encounterSize = 240;

// Outline, cytoplasm in shadow and light, membrane, rim, highlight.
export const aqua = [
  '#061328',
  '#0b2548',
  '#123058',
  '#17436a',
  '#205b80',
  '#297096',
  '#327da0',
  '#1d7c88',
  '#50cdb9',
  '#89fbe1',
  '#e2fffa',
];
const violet = [
  '#100d2b',
  '#251a50',
  '#342264',
  '#492c7c',
  '#58358a',
  '#6a3d97',
  '#7842a3',
  '#7d489d',
  '#c680de',
  '#ffafe8',
  '#ffecfc',
];
export const mineral = [
  '#190f29',
  '#351c3e',
  '#492141',
  '#5b3045',
  '#773d52',
  '#894653',
  '#a25b55',
  '#b86148',
  '#f89857',
  '#ffd483',
  '#fff8c4',
];
export const blue = [
  '#060f30',
  '#131c46',
  '#182659',
  '#20396d',
  '#264678',
  '#285b91',
  '#356eab',
  '#3960ac',
  '#5a9df0',
  '#a0e3ff',
  '#eaffff',
];

export type Cell = {
  x: number;
  y: number;
  r: number;
  extension?: number;
  reinforced?: boolean;
  edge: (angle: number) => number;
};

// Free vesicles relax towards a sphere. Flow stretches the membrane before
// division, but neither a mineral pore nor a copying error fixes its geometry.
export function membrane(chemistry: readonly number[], r: number, phase: number, dense = false) {
  const growing = chemistry.length === 18;
  const strain = growing ? .15 + .035 * sin(phase) : dense ? .018 : .045 + .02 * sin(phase);
  const tilt = .25 + .16 * sin(phase * .7);
  const major = 1 + strain, minor = 1 / major;
  return (a: number) => {
    const u = cos(a - tilt), v = sin(a - tilt);
    const ellipse = 1 / Math.sqrt((u * minor) ** 2 + (v * major) ** 2);
    return r * (ellipse + .012 * sin(3 * a + phase));
  };
}

export function shellColor(depth: number, lit: number, u: number, v: number, texture: number) {
  if (depth < -0.28) return 0;
  if (depth < 1.38) return lit > 0.34 ? 10 : lit > -0.25 ? 9 : 8;
  if (depth < 2.8) return lit > 0.72 ? 9 : lit > -0.42 ? 8 : 7;
  if (depth < 3.8) return 1;
  if (depth < 4.8 && lit > 0.22) return 7;
  const shine = exp(-6 * ((u + 0.35) ** 2 + (v + 0.48) ** 2));
  const f = 0.435 - 0.315 * (0.55 * u + 0.83 * v) + 0.24 * shine + texture;
  return 1 + min(5, max(0, floor(f * 6)));
}

// Scan across the silhouette in solid runs, keeping highlights and the two
// membrane layers aligned to the same pixel grid even as the outline flexes.
export function shell(c: CanvasRenderingContext2D, cell: Cell, palette: string[], phase: number) {
  const { x, y, r, edge } = cell;
  const extent = Math.ceil(1.2 * r + 2 + (cell.extension ?? 0));
  const thickness = min(1.45, max(0.6, r / 27)) * (cell.reinforced ? 1.65 : 1);
  for (let dy = -extent; dy <= extent; dy++) {
    let from = -extent,
      previous = -1;
    for (let dx = -extent; dx <= extent + 1; dx++) {
      const radius = edge(atan2(dy, dx));
      const depth = (radius - hypot(dx, dy)) / thickness;
      let color = -1;
      if (depth >= -1.4 && dx <= extent) {
        const lit = -(0.55 * dx + 0.83 * dy) / radius;
        color = shellColor(
          depth,
          lit,
          dx / r,
          dy / r,
          0.07 * cos(dx * 0.22 + dy * 0.16 + phase) + ((dx + dy) & 1 ? 0.026 : -0.026),
        );
      }
      if (color !== previous) {
        if (previous >= 0) {
          c.fillStyle = palette[previous];
          c.fillRect(round(x) + from, round(y) + dy, dx - from, 1);
        }
        from = dx;
        previous = color;
      }
    }
  }
}

export function genome(
  c: CanvasRenderingContext2D,
  cell: Pick<Cell, 'x' | 'y' | 'r'>,
  phase: number,
  dna: boolean,
  rival: boolean,
  length: number,
) {
  const { x, y, r } = cell;
  const { box, dot } = pixelBrush(c);
  const half = round(length * r),
    amplitude = r * 0.21,
    width = r > 39 ? 2 : r > 19 ? 1 : 0;
  const strand = rival ? '#ff7faf' : '#ff8953';
  const complement = rival ? '#ffcaed' : '#89fbe1';
  for (let k = -half; k <= half; k++) {
    const u = k / half,
      a = u * 4.85 + phase,
      v = amplitude * sin(a);
    const cy = y + u * r * 0.055 + sin(phase) * r * 0.03;
    if (dna && k % 4 === 0) box(x + k, cy - abs(v), 1, 2 * abs(v) + 1, rival ? '#cc88e4' : '#60aaca');
    const front = !dna || cos(a) > 0;
    const h = front ? v : -v;
    if (dna) dot(x + k, cy - h, width, front ? '#579cc8' : rival ? '#bf5495' : '#de614b');
    dot(x + k, cy + h, width, front ? strand : complement);
    if (!width) box(x + k, cy + h + 1, 1, 1, front ? strand : complement);
    if (width > 0) box(x + k, cy + h - width, 1, 1, front ? '#ffedc4' : '#efffff');
  }
}

// False colour identifies the original habitat and specialised cells, not pigments.
export function cellPalette(chemistry: readonly number[], core = false, variant = false) {
  const pore = chemistry[15] === 1;
  if (core) return pore ? aqua : mineral;
  return pore ? mineral : variant ? blue : aqua;
}

export function drawCellBody(
  c: CanvasRenderingContext2D,
  cell: Cell,
  chemistry: readonly number[],
  phase: number,
  options: { rival?: boolean; dense?: boolean; core?: boolean; variant?: boolean; isolated?: boolean } = {},
) {
  const { x, y, r, edge } = cell;
  const { rival, dense, core, variant, isolated } = options;
  const { dot, box } = pixelBrush(c);
  const n = chemistry.length;
  const [, shellType, cargo, exchange, , , catalysis, memory, energy, , finish] = chemistry.slice(14);
  const palette = rival ? violet : cellPalette(chemistry, core, variant);
  const open = !rival && (n === 15 || (shellType === 2 && n === 16));
  if (!isolated && !dense) light(c, x, y, 1.55 * r, palette[8], 0.27);
  if (open) {
    for (let i = 0; i < 34; i++) {
      const a = (i * tau) / 34,
        d = edge(a) + sin(4 * i + phase) * 9;
      const px = x + d * cos(a),
        py = y + d * sin(a);
      dot(px, py, 2.4, palette[7]);
      dot(px - 0.5, py - 0.6, 1.45, palette[9]);
    }
  } else shell(c, cell, palette, phase);
  if (!dense && !open) {
    const ports = rival || exchange === 0 ? (r > 23 ? 8 : 5) : exchange === 2 ? 3 : 0;
    for (let i = 0; i < ports; i++) {
      const a = (i * tau) / ports + 0.085 * sin(phase),
        d = edge(a) - 1;
      const px = x + cos(a) * d,
        py = y + sin(a) * d;
      if (rival) {
        const h = r > 23 ? 4 : 3;
        for (let l = 0; l <= h; l++) box(px + l * cos(a), py + l * sin(a), 1, 1, palette[8]);
        dot(px + h * cos(a), py + h * sin(a), 1, palette[9]);
      } else {
        const size = r > 38 ? 3 : 2;
        dot(px, py, size + 0.35, palette[1]);
        dot(px, py, size - 1, palette[7]);
        box(px, py, 1, 1, exchange === 2 ? '#ffdf84' : palette[10]);
        if (energy === 0) {
          const flow = d + 5 * sin(phase * 2 + i);
          dot(x + cos(a) * flow, y + sin(a) * flow, 1, palette[9]);
        }
      }
    }
  }
  if (!rival && (n === 16 || (cargo === 1 && n < 21))) return;
  if (!dense) {
    const count = rival
      ? 6
      : min(
          r > 35 ? 12 : 7,
          (chemistry[13] === 2 ? 0 : 3) +
            (cargo === 2 ? 4 : 0) +
            ([3, 1, 6][catalysis] ?? 0) +
            (finish === 2 ? 3 : 0),
        );
    for (let i = 0; i < count; i++) {
      const a =
        (i * tau) / count + 0.55 + 0.19 * sin(phase + i) + (catalysis === 2 && !rival ? 0.32 * phase : 0);
      const d = min(r, edge(a)) * (0.61 + 0.045 * sin(phase * 1.5 + i * 4));
      const px = x + cos(a) * d * 0.95,
        py = y + sin(a) * d;
      const size = min(3.6, r * 0.08) * (i % 3 === 0 ? 1.14 : 0.8);
      dot(px, py, size + 0.8, palette[1]);
      dot(px, py, size, !rival && energy === 1 ? '#e79248' : palette[i % 2 ? 7 : 4]);
      dot(px - 0.6, py - 0.7, size * 0.55, palette[9]);
    }
  }
  if (!rival && (cargo === 2 || (cargo !== 0 && chemistry[13] === 1)) && n < 21) return;
  genome(
    c,
    cell,
    phase,
    rival || memory === 0,
    !!rival,
    rival ? 0.55 : memory === 2 ? 0.37 : chemistry[14] === 1 ? 0.46 : 0.55,
  );
}
