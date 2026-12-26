import { ease } from './hazardLight.ts';
import { bodyForm } from '../morphology.ts';
import { msg } from '../locales/index.ts';
import { bodyTurn } from '../scenarios/evolution.ts';
import { appearance } from './appearance.ts';
import { cellLayout } from './cellLayout.ts';
import { membrane, drawCellBody } from './cellBody.ts';
import { pixelBrush, type SpecimenState } from './specimen.ts';

const TAU = Math.PI * 2,
  { sin, cos, round, abs, min, max, PI } = Math;
const mix = (x: number, y: number, k: number) => x + (y - x) * k;
function tint(a: string, b: string, k: number) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
function shapes(c: CanvasRenderingContext2D) {
  const { box, oval, dot } = pixelBrush(c);
  function line(x: number, y: number, u: number, v: number, r: number, col: string) {
    const n = max(1, Math.ceil(max(abs(x - u), abs(y - v))));
    for (let j = 0; j <= n; j++) dot(mix(x, u, j / n), mix(y, v, j / n), r, col);
  }
  function fill(points: number[][], col: string) {
    const vertices = points.map(([x, y]) => [round(x), round(y)]),
      ys = vertices.map((v) => v[1]);
    for (let y = min(...ys); y < max(...ys); y++) {
      const edge = [];
      for (let j = 0; j < vertices.length; j++) {
        const [x0, y0] = vertices[j],
          [x1, y1] = vertices[(j + 1) % vertices.length];
        if (y0 > y !== y1 > y) edge.push(round(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)));
      }
      edge.sort((a, b) => a - b);
      for (let j = 0; j + 1 < edge.length; j += 2) box(edge[j], y, edge[j + 1] - edge[j] + 1, 1, col);
    }
  }
  return { oval, dot, line, fill };
}

// 0 = last colony, 1 = membrane, 2 = body plan, 3 = coordinated movement.
// At 4 the normal creature renderer takes over, with no change to the turn.
export function growthProgress(seconds: number) {
  const beat = max(0, seconds / 1.45);
  return min(4, Math.floor(beat) + ease(((beat % 1) - 0.12) / 0.76));
}

export function drawGrowth(c: CanvasRenderingContext2D, row: SpecimenState, z: number, t: number) {
  const { dot, line, oval, fill } = shapes(c);
  const { colors, pigment } = appearance(row);
  const form = bodyForm(row.home, row.biology);
  const a = Object.entries(msg.forms).find(([, name]) => name === form)?.[0] ?? '',
    gas = row.home.kind === 'giant',
    n = 5 + (Math.floor(row.home.terrainSeed) % 3);
  const shell = ease(z / 0.95),
    plan = ease((z - 0.8) / 2.45),
    buds = ease((z - 1.6) / 1.9);
  const [ink, shade, skin, light, spark] = colors.map((k, j) =>
    tint(['#210f33', '#4b2540', '#8c4654', '#f89361', '#ffe594'][j], k, ease(z / 2.5)),
  );
  const rim = row.chemistry[15] === 1 ? '#ffbf6a' : spark;
  const moving = buds * (1 + 0.025 * sin(3 * t)),
    center = 90 + buds * 2 * sin(1.5 * t);
  const offset = t * 0.05 * (1 - ease(z / 1.5));
  function point(theta: number, r = 1) {
    const u = cos(theta),
      v = sin(theta);
    let x = 43 * u,
      y = 43 * v,
      k = 1;
    switch (a) {
      case 'spindle':
        x = 49 * u;
        y = 27 * v * (1 + 0.58 * u) + 3 * sin(5 * u + t);
        break;
      case 'segmented':
        x = 53 * u;
        y = (21 + 4 * cos(20 * u)) * v + 7 * sin(4 * u + t);
        break;
      case 'ribbon':
        x = 56 * u;
        y = 13 * v + 16 * sin(5 * u + t * 2);
        break;
      case 'wing':
        x = 34 * u - 15 * v * v;
        y = v * (22 + 74 * abs(u) + 3 * sin(t));
        break;
      case 'leaf':
        x = 54 * u;
        y = 32 * v * (1 - 0.65 * abs(u)) + 4 * sin(3 * u + t);
        break;
      case 'rayDisc':
        k = 0.83 + 0.04 * cos(theta * 18 + t);
        break;
      case 'rosette':
        k = 0.72 + 0.4 * abs(cos((n * theta) / 2)) ** 0.45;
        break;
      case 'star':
        k = 0.8 + 0.31 * cos(n * theta);
        break;
      case 'crown':
        k = 0.83 + (0.25 + 0.09 * sin(t * 2)) * cos(10 * theta);
        break;
      case 'amoeba':
        k = 0.94 + 0.15 * sin(theta * 3 + t) + 0.15 * cos(5 * theta - 1.4 * t) + 0.04 * sin(8 * theta + t);
        break;
      case 'fan':
        x = 43 * u * (1 - 0.83 * v);
        y = 38 * v + 5 * cos(16 * u + t);
        break;
      case 'bubbles':
        k = 0.66 + 0.09 * sin(5 * theta + t);
        break;
      case 'network':
        k = 0.56 + 0.12 * sin(3 * theta + t);
        break;
      case 'polyp':
        k = 0.51 + 0.12 * cos(n * theta);
        break;
      case 'octopus':
        x = 29 * u;
        y = 31 * v - 18;
        break;
      case 'jellyfish':
        x = 46 * u * (1 + 0.06 * sin(t * 3));
        y = (v < 0 ? 37 * v : 10 * v + 2 * cos(16 * u)) - 10;
        break;
      case 'spiral':
        x = 41 * u;
        y = 40 * v;
        break;
      case 'webbedOctopus':
        x = 42 * u + 14;
        y = 42 * v - 6;
        break;
      case 'braid':
        x = 50 * u;
        y = 17 * v + 9 * sin(6 * u + t * 2);
        break;
    }
    const radius = mix(68, 59, shell) + sin(4 * theta + t) * 1.3;
    return [90 + r * mix(u * radius, x * k, plan), center + r * mix(v * radius, y * k * (gas ? 1.06 : 1), plan)];
  }
  function contour(scale: number, color: string) {
    fill(
      Array.from({ length: 140 }, (_, i) => point((TAU * i) / 140, scale)),
      color,
    );
  }
  if (z > 0.01) {
    c.globalAlpha = shell;
    if (buds > 0) {
      const branched = a === 'network' || a === 'polyp';
      const arms = ['jellyfish', 'octopus', 'webbedOctopus'].includes(a);
      const count = branched ? n : arms ? 8 : 32;
      for (let i = 0; i < count; i++) {
        const ang = (TAU * i) / count;
        let [x, y] = point(ang, 0.92),
          dx = cos(ang),
          dy = sin(ang),
          len = 5 + (i % 4 ? 0 : 8);
        if (arms) {
          const u = (i - 3.5) / 3.5;
          if (a === 'webbedOctopus') {
            x = 84;
            y = 104 + u * 12;
            dx = -1;
            dy = u * 0.4;
            len = 32;
          } else {
            x = 90 + u * 23;
            y = a === 'octopus' ? 89 : 82;
            dx = u * 0.67;
            dy = 1;
            len = 52 - 13 * u * u;
          }
        }
        if (branched) len = 37;
        for (let pass = 0; pass < (arms || branched ? 2 : 1); pass++) {
          for (let j = 0; j <= len * buds; j++) {
            const bend = sin(t * 3 + i + j * 0.15) * j * 0.16;
            const xx = x + dx * j - bend * dy,
              yy = y + dy * j + bend * dx;
            dot(
              xx,
              yy,
              arms ? max(1, 4 - (3 * j) / len) - pass : branched ? 2 - pass : 0,
              pass ? light : arms || branched ? shade : skin,
            );
            if (branched && j + 1 > len * buds)
              for (let s of [-1, 1]) {
                let ex = xx + buds * (dx * 5 + dy * s * 7),
                  ey = yy + buds * (dy * 5 - dx * s * 7);
                line(xx, yy, ex, ey, 1, light);
                dot(ex, ey, 2, spark);
              }
          }
        }
      }
      if (gas)
        for (let j = -1; j <= 1; j++) {
          const x = 90 + 20 * j,
            y = 58 + j * j * 7 + sin(t + j) * 2;
          oval(x, y, 16 * buds, 19 * buds, shade);
          oval(x, y - 2, 14 * buds, 16 * buds, skin);
          dot(x - 4, y - 8, 6 * buds, light);
        }
      if (a === 'bubbles')
        for (let j = 0; j < 9; j++) {
          const ang = (j * TAU) / 9 + 0.08 * sin(t + j),
            [x, y] = point(ang, 1.25);
          dot(x, y, 15 * buds, rim);
          dot(x, y, 13 * buds, shade);
          dot(x - 2, y - 3, 8 * buds, skin);
          dot(x - 4, y - 5, 3 * buds, spark);
        }
    }
    contour(1.03, ink);
    contour(1, rim);
    contour(0.96, skin);
    contour(0.89, shade);
    c.globalAlpha = 1;
  }
  const cells = cellLayout(bodyTurn);
  cells.forEach(({ angle, core, orbit, radius }, i) => {
    let theta = angle + offset;
    const [u, v] = point(theta, core ? 0.39 : 0.73);
    const x = mix(90 + cos(theta) * orbit, u, shell),
      y = mix(90 + sin(theta) * orbit + 0.6 * sin(t + i), v, shell);
    const rad = mix(radius, core ? 9.8 : 12, shell) * (1 - 0.59 * plan);
    if (z < 2.6) {
      c.globalAlpha = 1 - ease((z - 1.1) / 1.5);
      const edge = membrane(row.chemistry, rad, t + i, true);
      drawCellBody(c, { x, y, r: rad, edge }, row.chemistry, t + i, {
        core,
        dense: true,
        isolated: false,
        variant: row.chemistry[19] === 1 && i % 2 === 0,
      });
    }
    c.globalAlpha = ease((z - 1.1) / 1.5);
    if (c.globalAlpha > 0) {
      dot(x, y, rad, ink);
      dot(x, y, rad - 1, core ? skin : light);
      dot(x, y, rad * 0.58, shade);
      dot(x - 1, y - 1, rad * 0.3, core ? spark : pigment);
    }
    c.globalAlpha = 1;
  });
  if (plan > 0) {
    c.globalAlpha = plan;
    for (let i = 0; i < 20; i++) {
      const [x, y] = point((i * TAU) / 20, 0.87);
      dot(x, y, 1.5, i % 3 ? light : spark);
    }
    oval(90, center, 9 * plan, 7 * plan, skin);
    oval(90, center - 1, 6 * plan, 4 * plan, pigment);
    c.globalAlpha = 1;
  }
  if (buds > 0) {
    c.globalAlpha = buds;
    if (a === 'webbedOctopus' || a === 'spiral') {
      const na = a === 'webbedOctopus',
        cx = na ? 104 : 90,
        cy = na ? 84 : 90;
      for (let j = 0; j < 380; j++) {
        const theta = j * 0.037,
          r = j * 0.1 * moving;
        dot(cx + r * cos(theta), cy + r * sin(theta), 2, na ? '#62e6cb' : skin);
        dot(cx + r * cos(theta), cy + r * sin(theta), 1, na ? '#dffff1' : light);
      }
    }
    if (a === 'braid')
      for (let j = 0; j < 3; j++)
        for (let x = -46; x <= 46; x++) {
          const y = 90 + 11 * sin(x * 0.13 + t * 2 + (j * TAU) / 3);
          dot(90 + x, y, 3, skin);
          dot(90 + x, y - 1, 1, light);
        }
    if (['spindle', 'segmented', 'ribbon', 'star', 'leaf'].includes(a) && !gas)
      for (let i = 0; i < 6; i++) {
        const theta = PI * (0.32 + 0.18 * (i % 3) + (i >= 3 ? 1 : 0)),
          [x, y] = point(theta, 0.94);
        const tx = x + 10 * cos(theta) * buds,
          ty = y + 11 * sin(theta) * buds;
        line(x, y, tx, ty, 1, light);
        dot(tx, ty, 3, skin);
        dot(tx - 1, ty - 1, 1, spark);
      }
    c.globalAlpha = 1;
  }
}
