import type { LivingWay } from '../game/civilizations';
import type { Signal } from '../game/culture';
import { pixelBrush } from './specimen';
import { hash } from './noise';

type Canvas = CanvasRenderingContext2D;
type Point = { x: number; y: number };
const colors = { chemical: '#c4ff7b', link: '#73ffcd', light: '#ffe77b', electric: '#8bddff', wave: '#8dfbff', color: '#ff96c6' };

function bloom(c: Canvas, x: number, y: number, r: number, color: string) {
  const gradient = c.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, color + '00');
  c.fillStyle = gradient;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

// Sample in screen pixels so the wavefront stays sharp at mobile scale.
function pulse(c: Canvas, a: Point, b: Point, t: number, color: string, arc: number, fixed: boolean) {
  const { box } = pixelBrush(c);
  const count = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) + Math.abs(arc) * 4);
  const front = t % 1;
  for (let i = 0; i <= count; i++) {
    const f = i / count, trail = front - f;
    const x = a.x + (b.x - a.x) * f;
    const y = a.y + (b.y - a.y) * f - arc * Math.sin(f * Math.PI);
    if (fixed) {
      box(x, y, 1, 3, '#072435');
      box(x, y, 1, 1, color + '80');
    }
    if (trail >= 0 && trail < .2) {
      box(x, y, 2, 1, trail < .04 ? '#ffffff' : color);
      if (trail * count < 1) bloom(c, x, y, 7, color);
    }
  }
}

// Two offerings move towards a meeting point, without presupposing a deal.
export function offerings(c: Canvas, t: number, grounded: boolean, traded: boolean) {
  const { box, oval } = pixelBrush(c);
  const approach = .5 - .5 * Math.cos(t * 1.45);
  const reach = traded ? 38 * Math.cos(t * 1.1) : 38 - 21 * approach;
  for (const side of [-1, 1]) {
    const x = 120 + side * reach;
    const y = grounded ? 102 : 90 + side * (traded ? 12 * Math.sin(t * 1.1) : 3 * approach);
    c.save();
    c.translate(x, y);
    if (side < 0) c.rotate(.16);
    bloom(c, 0, 0, 14, side < 0 ? '#3d998b' : '#c16a31');
    if (side < 0) {
      // Stone axe with a haft, binding and chipped cutting edge.
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-5, 8);
      c.lineTo(7, -8);
      c.lineWidth = 3.5;
      c.strokeStyle = '#3f2235';
      c.stroke();
      c.lineWidth = 2;
      c.strokeStyle = '#dd8f46';
      c.stroke();
      c.lineWidth = .6;
      c.strokeStyle = '#ffd993';
      c.stroke();
      c.rotate(.52);
      const blade = c.createLinearGradient(0, -11, 0, -2);
      blade.addColorStop(0, '#ecffff');
      blade.addColorStop(.48, '#80b3cd');
      blade.addColorStop(.52, '#3f6185');
      blade.addColorStop(1, '#1d3652');
      c.fillStyle = blade;
      c.strokeStyle = '#10213d';
      c.lineWidth = .8;
      c.beginPath();
      c.moveTo(-5, -10);
      c.lineTo(1, -10);
      c.lineTo(7, -12);
      c.quadraticCurveTo(9, -7, 6, -2);
      c.lineTo(2, -5);
      c.lineTo(-5, -6);
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = '#d8fcff';
      c.beginPath();
      c.moveTo(6.6, -11.5);
      c.quadraticCurveTo(8.4, -7, 5.9, -2.7);
      c.stroke();
      for (let i = 0; i < 3; i++) {
        c.fillStyle = i === 1 ? '#c57843' : '#fcd092';
        c.fillRect(-2.2 + i * .85, -10.2, .75, 5.4);
      }
    } else {
      // A cluster of ripe fruit with a branching green stalk.
      oval(-2, -7, 5, 2, '#3da56e');
      oval(3, -9, 3, 2, '#9ce888');
      box(0, -8, 1, 7, '#c2da6d');
      for (const [a, b] of [[-5,-2],[3,-3],[6,3],[-3,5],[0,1]]) {
        const fruit = c.createRadialGradient(a - 1.5, b - 2.5, .25, a, b, 4.5);
        fruit.addColorStop(0, '#fff3aa');
        fruit.addColorStop(.32, '#ffac35');
        fruit.addColorStop(.72, '#e24b36');
        fruit.addColorStop(1, '#802345');
        c.fillStyle = fruit;
        c.strokeStyle = '#512036';
        c.lineWidth = .8;
        c.beginPath();
        c.arc(a, b, 4.5, 0, 2 * Math.PI);
        c.fill();
        c.stroke();
      }
    }
    c.restore();
  }
}

// A travelling glint leaves a faint trail. The receiver lights up at the end
// of the same beat, even when the two animals are moving apart.
function flash(c: Canvas, a: Point, b: Point, phase: number) {
  const front = Math.min(1, Math.max(0, (phase - .13) / .69));
  const arc = Math.min(8, Math.hypot(b.x - a.x, b.y - a.y) * .16);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 9; i >= 0; i--) {
    const f = front - i * .017;
    if (f < 0) continue;
    const x = a.x + (b.x - a.x) * f;
    const y = a.y + (b.y - a.y) * f - arc * Math.sin(Math.PI * f);
    const strength = 1 - i / 10;
    c.globalAlpha = i ? strength * .7 : 1;
    if (!i) {
      const glow = front === 0 || front === 1 ? 11 : 6;
      bloom(c, x, y, glow, '#d38229');
      bloom(c, x, y, 3, colors.light);
      c.fillStyle = '#ffeda9bc';
      c.fillRect(x - 3.8, y - .18, 7.6, .36);
      c.fillRect(x - .18, y - 2.4, .36, 4.8);
    }
    c.fillStyle = '#ffffb9';
    c.beginPath();
    c.arc(x, y, strength * 1.1, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

export function convey(c: Canvas, contacts: Point[], signal: Signal, t: number) {
  const { box, dot, oval } = pixelBrush(c);
  const ink = colors[signal];
  const i = Math.floor(t * .55) % (contacts.length - 1);
  const b = contacts[i + 1];
  if (b) {
    const a = contacts[i], phase = t * .55 % 1;
    const x = a.x + (b.x - a.x) * phase, y = a.y + (b.y - a.y) * phase;
    if (signal === 'light') return flash(c, a, b, phase);
    if (signal === 'chemical') {
      for (let j = 0; j < 17; j++) {
        const f = (phase + j / 17) % 1;
        box(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f + 6 * Math.sin(j * 3 + t), 1, 1, ink);
      }
      bloom(c, x, y, 6, ink);
    } else if (signal === 'wave') {
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      for (let j = 0; j < 3; j++) for (let n = -7; n <= 7; n++) {
        const r = 8 + j * 4;
        box(x + r * Math.cos(angle + n * .075), y + r * Math.sin(angle + n * .075), 1, 1, ink);
      }
    } else if (signal === 'color') {
      for (let k = 0; k < 3; k++) oval(a.x, a.y + k * 3 - 3, 3 + Math.sin(t * 4 + k) * 2, 0, (k + Math.floor(phase * 3)) % 3 ? ink : '#ffe76c');
    } else if (signal === 'electric') {
      // A pair of short pulses, with a matching response at the receiver.
      for (const offset of [0, .14]) {
        const f = (phase - offset) / .86;
        if (f < 0 || f > 1) continue;
        const px = a.x + (b.x - a.x) * f, py = a.y + (b.y - a.y) * f - 9 * Math.sin(f * Math.PI);
        bloom(c, px, py, 7, ink);
        dot(px, py, 1, '#e8ffff');
      }
      if (phase > .83) bloom(c, b.x, b.y, 13, ink);
    } else if (signal === 'link') pulse(c, a, b, phase, ink, -6, true);
    if (phase < .27) {
      bloom(c, a.x, a.y, 13, ink);
      dot(a.x, a.y, 2, '#fffce0');
    }
  }
}

export function communityLandscape(c: Canvas, t: number, way: LivingWay, stage: number) {
  const { box, dot, oval } = pixelBrush(c);
  const tint = { eco: '#73edb7', bio: '#f99fa2', info: '#88baff', sym: '#ffbd6a', nomad: '#82efea' }[way];
  const count = Math.min(5, 2 + Math.floor(stage / 6));
  const nodes: Point[] = [];
  for (let i = 0; i < count; i++) {
    const x = 25 + i * 190 / (count - 1);
    const y = 116 - (18 + hash(i, 2) * 43) * Math.min(1, stage / 13);
    const top = { x: x + Math.sin(t + i) * 2, y };
    nodes.push(top);
    if (way === 'nomad') {
      pulse(c, { x: x - 36, y: y + 23 }, top, i + t * .45, tint, 9, false);
      continue;
    }
    // Fan-shaped colonies with lit tips. Each branch grows from a shared base.
    for (let branch = -1; branch <= 1; branch++) {
      const h = (136 - y) * (1 - Math.abs(branch) * .12);
      let bx = x, by = 136;
      for (let j = 0; j <= h; j++) {
        const f = j / h;
        bx = x + f * (top.x - x) + branch * (way === 'info' ? 3 : 6) * f * f + f * Math.sin(i + j * .2);
        by = 136 - j;
        box(bx - 2, by, 5, 1, '#07182c');
        box(bx - 1, by, 2, 1, j % 4 ? '#26586c' : '#36767d');
        if (j % 6 === 0 && way === 'eco') oval(bx + Math.sin(j) * 4, by, 4, 1, '#389e89');
      }
      const color = branch % 2 && way === 'sym' ? '#66ffeb' : tint;
      oval(bx, by, 4, way === 'bio' ? 7 : 3, '#153356');
      oval(bx, by - 1, 3, 2, color + '99');
      dot(bx - 1, by - 2, 1, '#f0ffe6');
      if (Math.sin(t * 2 + i + branch) > .3) bloom(c, bx, by, 7, color);
    }
  }
  if (way !== 'nomad' && stage > 9) {
    const i = Math.floor(t * .45) % (count - 1);
    pulse(c, nodes[i], nodes[i + 1], t * .45, tint, 8, way === 'info');
  }
}
