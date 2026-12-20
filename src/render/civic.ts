import type { CivicStyle } from '../game/civicStyle';
import { pixelBrush } from './specimen.ts';

const { round, min, sin, PI } = Math;
const ink = '#0b132d', shadow = '#24254d', steel = '#436696';
const gold = '#ffcb66', mint = '#66ffe0', pearl = '#fff9c6', coral = '#ff8666';

type Base = [x: number, y: number, radius: number];

// Draw masonry and conduits into the cached building layer. Only the lights
// along the collective's links need to move after construction.
export function civicBuildings(c: CanvasRenderingContext2D, style: CivicStyle,
  districts: Base[], height: number, powered: boolean) {
  const { box, oval, dot } = pixelBrush(c);
  const [x, y] = districts[Math.floor(districts.length / 2)];
  const h = min(y - 20, round(height));
  const top = y - h;
  const lamp = powered ? pearl : steel;
  function tiers(cx: number, base: number, high: number, width: number, accent: string) {
    const floors = Math.max(3, round(high / 9));
    for (let i = 0; i < floors; i++) {
      const r = round(width * (1 - .72 * i / floors));
      const v = base - round((i + 1) * high / floors);
      box(cx - r, v, r * 2 + 1, 11, ink);
      box(cx - r, v, r, 9, shadow);
      box(cx + r - 2, v, 2, 8, steel);
      box(cx - r - 2, v, r * 2 + 5, 3, ink);
      box(cx - r - 2, v, r * 2 + 5, 1, accent);
      for (let k = -r + 3; k < r - 1; k += 4) box(cx + k, v + 3, 1, 4, lamp);
    }
  }
  function lens(u: number, v: number, r: number, accent: string) {
    oval(u, v, r + 2, r + 2, ink);
    oval(u, v, r, r, accent);
    oval(u, v + 1, r - 1, r - 2, shadow);
    dot(u, v, r / 3, lamp);
  }
  if (style === 'capital') {
    // Tall central palace and two lower wings. Each roof casts its own shadow.
    const width = round(h * .27);
    for (const sign of [-1, 1]) {
      const u = x + sign * width * .84;
      tiers(u, y, h * .53, width * .48, coral);
      box(u, y - h * .68, 1, h * .16, gold);
      dot(u, y - h * .68, 1, lamp);
    }
    tiers(x, y, h * .84, width * .78, gold);
    for (const sign of [-1, 1]) {
      const u = x + sign * round(width * .36);
      box(u - 1, top + h * .42, 3, h * .5, ink);
      box(u, top + h * .42, 1, h * .5, gold);
    }
    box(x - 1, top - 6, 3, h * .18 + 7, ink);
    box(x, top - 6, 1, h * .18 + 7, gold);
    lens(x, top + h * .09, 5, gold);
    dot(x, top - 6, 1, lamp);
  } else if (style === 'forum') {
    // Concentric galleries around an open meeting ground.
    const r = round(h * .38);
    for (let j = 0; j < 5; j++) {
      const v = y - 6 - j * h * .086;
      const span = round(r * (.64 + j * .09));
      oval(x, v, span, 8, ink);
      oval(x, v - 2, span, 6, j % 2 ? steel : shadow);
      for (let k = -span + 4; k < span; k += 4)
        box(x + k, v + 4 - 4 * (k / span) ** 2, 2, 2, lamp);
    }
    const v = y - 8 - h * .344;
    oval(x, v, r, 7, gold);
    oval(x, v, r - 2, 6, shadow);
    oval(x, v, round(r * .63), 4, ink);
    oval(x, v, round(r * .43), 2, mint);
  } else if (style === 'spires') {
    for (const i of [-1, 1, 0]) {
      const u = x + i * round(h * .18);
      const high = round(h * (i === 0 ? .9 : i < 0 ? .56 : .69));
      tiers(u, y, high, h * .105, steel);
      for (const j of [0, 7, 14]) {
        oval(u, y - high + j, 9, 4, ink);
        oval(u, y - high + j - 1, 8, 2, j === 0 ? mint : steel);
      }
      box(u, y - high - 8, 1, 8, lamp);
    }
  } else if (style === 'twin') {
    // The terraced halls and shell towers meet at a shared elevated concourse.
    const offset = round(h * .22);
    for (let j = 0; j <= 2 * offset; j++) {
      const v = y - h * .57 - sin(PI * j / (2 * offset)) * h * .18;
      box(x - offset + j, v, 1, 6, ink);
      box(x - offset + j, v, 1, 2, j < offset ? gold : mint);
      if (j % 4 === 0) box(x - offset + j, v + 4, 1, 1, lamp);
    }
    tiers(x - offset, y, h * .82, offset * .81, gold);
    for (let j = 1; j <= 5; j++) {
      const u = x + offset, v = y - j * h * .16 + 4;
      const r = round(h * (.13 + .055 * sin(j * .85)));
      const roof = round(h * .095);
      oval(u, v, r + 2, roof + 2, ink);
      oval(u, v - 1, r, roof, steel);
      oval(u, v - 3, r, roof - 2, mint);
      oval(u, v, r, roof - 2, shadow);
      for (let k = -2; k <= 2; k++) box(u + k * r * .32, v - 1, 2, 3, lamp);
      box(u - r, v + 3, r * 2, 1, mint);
    }
    lens(x, y - h * .75, 4, pearl);
  } else if (style === 'network') {
    const nodes = districts.map(([u, base, r]) => {
      const v = Math.max(29, round(base - min(height, r * 1.7 + height * .37)));
      box(u - 3, v, 7, base - v, ink);
      box(u, v, 1, base - v, mint);
      return [u, v];
    });
    const links = nodes.slice(1).map(([b, end], i) => {
      const [a, start] = nodes[i];
      const point = (t: number) => [a + (b - a) * t, start + (end - start) * t + sin(t * PI) * (b - a) * .19];
      for (let k = 0; k < b - a; k++) {
        const [u, v] = point(k / (b - a));
        box(u, v - 1, 1, 4, ink);
        box(u, v, 1, 1, mint);
      }
      return point;
    });
    for (const [u, v] of nodes) lens(u, v, u === x ? 9 : 5, mint);
    return (t: number) => {
      if (!powered) return;
      for (const [i, point] of links.entries()) {
        const [u, v] = point((t * .62 + i * .24) % 1);
        dot(u, v, 4, '#47ffda50');
        dot(u, v, 1, '#ffffff');
      }
    };
  } else {
    for (const [u, base, r] of districts) {
      const v = base - min(h * .48, r * 1.65);
      box(u, v, 1, base - v, ink);
      box(u, v, 6, 3, coral);
      dot(u, v - 2, 1, lamp);
    }
  }
}
