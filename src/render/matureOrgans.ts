import { msg } from '../locales/index.ts';
import type { Appearance } from './appearance.ts';
import { pixelBrush, tau } from './specimen.ts';
import { blade } from './ribbon.ts';

const { sin, cos, PI, round } = Math;
type Point = { x: number; y: number };

// The same moving junctions anchor both the mesh and the forked feeding tips.
export function drawMesh(c: CanvasRenderingContext2D, look: Appearance, t: number, age: number) {
  const { dot } = pixelBrush(c);
  const { colors: [ink, base, skin, light, tip], pigment } = look;
  const count = 6;
  function joint(i: number, u: number) {
    const a = i * tau / count + .13 * sin(t * 1.6 + i * tau / count + u);
    const r = 13 + u * (10 + 37 * age + 4 * sin(t * 2 + i * tau / 3));
    return { x: r * cos(a), y: r * sin(a) };
  }
  function thread(a: Point, b: Point, sag: number, width: number, color: string) {
    const n = Math.ceil(1.6 * Math.hypot(a.x - b.x, a.y - b.y)) || 1;
    for (let j = 0; j <= n; j++) {
      const u = j / n, pull = 1 - sag * sin(PI * u);
      const x = pull * (a.x + u * (b.x - a.x)), y = pull * (a.y + u * (b.y - a.y));
      dot(x, y, width, color);
    }
  }
  for (let i = 0; i < count; i++) {
    for (const u of [.45, .8]) {
      const a = joint(i, u), b = joint(i + 1, u);
      thread(a, b, .17, round(4 * age), ink);
      thread(a, b, .17, round(3 * age), base);
      thread(a, b, .17, 0, light);
      thread(a, joint(i + 1, u - .32), .1, 0, skin);
    }
    const root = joint(i, 0), end = joint(i, 1);
    thread(root, end, 0, 3 + round(3 * age), ink);
    thread(root, end, 0, 2 + round(3 * age), skin);
    thread(root, end, 0, 1, light);
    for (const side of [-1, 1]) {
      const fork = joint(i + side * (.14 + .04 * sin(t * 3 + i)), 1.22);
      thread(end, fork, .03, 2, base);
      thread(end, fork, .03, 1, light);
      dot(fork.x, fork.y, 1 + 2 * age, tip);
    }
    for (const u of [.45, .8, 1]) {
      const { x, y } = joint(i, u);
      const r = 2 + age * (u === .8 ? 5 : 2);
      dot(x, y, r + 1, ink);
      dot(x, y, r, base);
      dot(x, y - 1, r * .65, sin(5 * t - u * 6 + i) > .3 ? tip : pigment);
    }
  }
}

// Replace the exposed cell mosaic with structures attached to the local outline.
export function drawMatureOrgans(c: CanvasRenderingContext2D, look: Appearance, form: string,
  point: (angle: number, radius?: number) => Point, t: number, age: number, rays: number) {
  const { dot, oval, box } = pixelBrush(c);
  const { colors: [ink, base, skin, light, tip], pigment } = look;
  const f = msg.forms;
  const radial = form === f.star || form === f.rosette || form === f.crown || form === f.rayDisc;
  if (form === f.spindle || form === f.segmented || form === f.wing) {
    const segmented = form === f.segmented;
    const plates = segmented ? 6 : 4;
    for (let i = 0; i < plates; i++) {
      const u = (i + 1) / (plates + 1);
      const a = Math.acos(1.55 * u - .86);
      const top = point(-a, .86), bottom = point(a, .86);
      const x = top.x, y = (top.y + bottom.y) * .5;
      const h = (bottom.y - top.y) * .5 * age;
      const w = (segmented ? 10 : 14) * age;
      oval(x, y, w + 1, h + 1, ink);
      oval(x, y, w, h, base);
      oval(x, y - .18 * h, w * .9, .8 * h, skin);
      oval(x, y - .56 * h, w * .7, .23 * h, light);
      dot(x, y + 1, 3 * age, pigment);
    }
    const { x, y } = point(0, .74);
    oval(x, y, 16 * age, 15 * age, ink);
    oval(x, y - 1, 14 * age, 13 * age, skin);
    oval(x + 4 * age, y, 10 * age, 3 * age, base);
  } else if (form === f.jellyfish || form === f.fan || form === f.leaf) {
    const bell = form === f.jellyfish;
    const root = point(PI / 2, .75);
    for (let i = -4; i <= 4; i++) {
      const edge = point(-PI / 2 + i * .35, .9);
      for (let pass = 0; pass < 2; pass++) for (let j = 0; j < 56 * age; j++) {
        const u = j / 56, arch = sin(u * PI);
        const x = root.x + (edge.x - root.x) * u + i * arch * (bell ? .35 : 1.8);
        const y = root.y + (edge.y - root.y) * u - (bell ? 10 : 0) * arch;
        if (!pass) dot(x, y, 1 + 2 * arch, base);
        else dot(x, y - 1, 1, (j + Math.floor(9 * t)) % 22 < 4 ? tip : light);
      }
    }
    oval(root.x, root.y, 10 * age, 6 * age, ink);
    oval(root.x, root.y - 1, 8 * age, 4 * age, pigment);
  } else if (radial || form === f.amoeba) {
    const count = form === f.crown ? 10 : form === f.rayDisc ? 12 : form === f.amoeba ? 5 : rays;
    for (let i = 0; i < count; i++) {
      const a = i * tau / count;
      for (let pass = 0; pass < 3; pass++) for (let j = 0; j < 32 * age; j++) {
        const u = j / 32, r = sin(u * PI);
        const { x, y } = point(a + (form === f.rosette ? .19 * r : 0), .12 + .75 * u);
        const width = r * (form === f.rosette ? 8 : form === f.rayDisc ? 3 : 5);
        if (!pass) dot(x, y, width + 1, base);
        else if (pass === 1) dot(x, y - 1, width * .75, skin);
        else box(x, y - 1, 2, 2, u > .72 ? pigment : light);
      }
    }
  }
  if (form === f.star && age > .1) {
    for (let i = 0; i < rays; i++) {
      const angle = i * tau / rays;
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 20; j++) {
          const u = j / 20;
          const { x, y } = point(angle + sign * .085 * sin(PI * u), .24 + .52 * u);
          dot(x, y, 0, sign === 1 ? tip : ink);
        }
      }
      const { x, y } = point(angle, .72);
      dot(x, y, 4, ink); dot(x, y, 3, base);
      dot(x, y, 2, cos(t * 2 - angle) > .2 ? '#7bfff5' : pigment);
      dot(x - 1, y - 1, 0, tip);
      for (let j = 0; j < 3; j++) {
        const p = point(angle, .32 + .1 * j);
        dot(p.x, p.y, 1, cos(3 * t - angle - j) > .5 ? tip : skin);
      }
    }
  }
  if (form === f.network || form === f.polyp || form === f.bubbles || radial || form === f.amoeba) {
    const radius = (form === f.network ? 19 : form === f.polyp ? 12 : 15) * age;
    dot(0, 0, radius + 1, ink);
    dot(0, 0, radius, light);
    dot(0, 0, radius * .85, base);
    const pulse = .52 + .08 * sin(t * 3);
    dot(0, 0, pulse * radius, pigment);
    dot(-.16 * radius, -.21 * radius, .19 * radius, tip);
    if (form === f.star) {
      for (let i = 0; i < rays; i++) {
        const a = tau * i / rays;
        dot(radius * .74 * cos(a), radius * .74 * sin(a), 2, ink);
        dot(radius * .74 * cos(a), radius * .74 * sin(a), 1, tip);
      }
      dot(0, 0, radius * .38, '#aa4b35'); dot(-1, -1, radius * .27, '#ffe09a'); dot(-2, -3, 2, tip);
    }
    if (form === f.network) {
      for (let i = 0; i < 6; i++) {
        const a = i * PI / 3;
        dot(.74 * radius * cos(a), .74 * radius * sin(a), 2 * age, tip);
      }
    }
  }
}

export function drawTail(c: CanvasRenderingContext2D, look: Appearance, tail: Point, t: number, age: number, forked: boolean) {
  for (const side of [-1, 1]) {
    const sweep = 5 * sin(t * 2 + side);
    blade(c, look, tail.x, tail.y, -29 * age, age * (side * (forked ? 23 : 12) + sweep), 8 * age, -side * 4 * age);
  }
  if (!forked) blade(c, look, tail.x, tail.y, -36 * age, 4 * age * sin(2 * t), 6 * age, 0);
}
