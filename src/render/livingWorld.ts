import type { LivingWay } from '../game/civilizations';
import type { Signal } from '../game/culture';
import type { People } from '../game/neighbourWorld';
import type { Habitat } from '../morphology';
import { groupScale, pixelBrush } from './specimen';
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

function ease(t: number) {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

// The groups swap once, then return with fresh goods for the next meeting.
export function barterPose(time: number) {
  const t = (time + .4) % 6;
  return {
    time,
    approach: ease((t - .4) / 1.5) - ease((t - 3.6) / 1.5),
    swap: ease((t - 1.95) / 1.5),
    opacity: ease(t / .4) * ease((6 - t) / .55),
  };
}

function flintAxe(c: Canvas) {
  const { box } = pixelBrush(c);
  // Bent haft, chipped flint and two turns of fibre.
  for (let i = 0; i < 20; i++) {
    const x = -10 + i * .78 + Math.sin(i * .24);
    box(x - 1, 10 - i, 4, 1, '#241e37');
    box(x, 10 - i, 2, 1, i % 4 ? '#975c54' : '#71435a');
    box(x, 10 - i, 1, 1, '#c78a68');
  }
  for (let i = 0; i < 15; i++) {
    const x = i - 4, y = i - 7;
    const top = -6 - Math.round(Math.sqrt(49 - y * y) * .68);
    const depth = 5 + Math.floor(i * .4);
    box(x, top, 1, depth, '#19233f');
    box(x, top + 1, 1, depth - 2, i < 9 ? '#52658a' : '#394970');
    box(x, top + 1, 1, i % 3 ? 2 : 1, i < 8 ? '#859ebb' : '#6382a8');
    if (i > 8) box(x, top + depth - 2, 1, 1, '#89b6c4');
  }
  for (const x of [0, 2]) {
    box(x, -11, 2, 8, '#674353');
    box(x, -10, 1, 6, '#c49974');
  }
}

function fruitSprig(c: Canvas) {
  const { oval, box } = pixelBrush(c);
  for (let i = 0; i < 10; i++) {
    const y = -4 - i * .55;
    const width = Math.sin(i * .32) * 2.4;
    oval(-i, y, 1, width, '#387375');
    oval(i * .7, y - 1, 1, width, '#609988');
    box(-i, y - 1, 1, 1, '#85aa8a');
  }
  for (const [x, y, r] of [[-5,-1,4],[4,-2,4],[4,5,3],[-3,5,4],[0,1,4]]) {
    oval(x, y, r, r + 1, '#392444');
    oval(x, y, r - 1, r, '#95465c');
    oval(x - 1, y - 1, r - 2, r - 2, '#cd745c');
    box(x - 1, y - 3, 2, 1, '#e5ad76');
    box(x, y + r - 1, 2, 1, '#66406a');
  }
}

function scallop(c: Canvas) {
  const { box, oval } = pixelBrush(c);
  oval(0, 7, 5, 2, '#683d58');
  for (let y = -10; y <= 7; y++) {
    const width = Math.min(10, Math.round((10 - y) * .85));
    for (let x = -width; x <= width; x++) {
      const ridge = Math.cos(20 * Math.atan2(x, 10 - y));
      const radius = Math.hypot(x, 7 - y);
      if (radius > 16 + ridge) continue;
      const shade = radius > 15 + ridge ? '#efba99' : radius > 12 + ridge ? '#c87972'
        : ridge > .25 ? '#d88a76' : ridge < -.4 ? '#834962' : '#aa5965';
      box(x, y, 1, 1, shade);
    }
  }
}

function seaweed(c: Canvas, t: number) {
  const { box, oval } = pixelBrush(c);
  for (const strand of [-1, 1, 0]) {
    const height = strand ? 16 : 21;
    for (let i = 0; i < height; i++) {
      const f = i / height;
      const x = f * (strand * 8 + 2.5 * Math.sin(i * .45 + t * 2 + strand));
      const width = Math.round(2 * Math.sin(Math.PI * f));
      box(x - width, 9 - i, width * 2 + 1, 1, strand ? '#28776e' : '#40987a');
      box(x - width, 9 - i, 1, 1, strand ? '#65b88e' : '#98cf92');
    }
  }
  oval(0, 7, 3, 1, '#bb835c');
}

function nestingFibres(c: Canvas) {
  const { box } = pixelBrush(c);
  for (let i = 0; i < 9; i++) {
    for (let x = -10 + i % 3; x <= 10 - i % 4; x++) {
      const y = -.45 * x + (i - 4) * (.5 + .09 * Math.abs(x)) + Math.sin(x * .5 + i);
      box(x, y, 1, 1, ['#615077', '#c8b3bc', '#9581aa'][i % 3]);
    }
  }
  for (let y = -4; y <= 4; y++) box(y * .5 - 1, y, 3, 1, y % 2 ? '#456c71' : '#79a493');
}

function wingedSeeds(c: Canvas) {
  const { box, oval } = pixelBrush(c);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const x = side * (2 + i * .65);
      const width = Math.round(2.6 * Math.sin(i * .23));
      box(x - width, 4 - i, width * 2 + 1, 1, '#bc775c');
      box(x + side * width, 4 - i, 1, 1, '#edc185');
      box(x, 4 - i, 1, 1, '#995661');
    }
    oval(side * 3, 5, 3, 4, '#744051');
    oval(side * 3, 4, 2, 3, '#d08a50');
    box(side * 3 - 1, 2, 1, 2, '#f4c783');
  }
}

const goods = {
  water: [scallop, seaweed],
  land: [flintAxe, fruitSprig],
  air: [nestingFibres, wingedSeeds],
} as const;

export function offerings(c: Canvas, habitat: Habitat, pose: ReturnType<typeof barterPose>, left: Point, right: Point) {
  c.save();
  c.globalAlpha *= pose.opacity;
  for (const [side, draw] of goods[habitat].entries()) {
    const progress = side ? 1 - pose.swap : pose.swap;
    const arc = Math.sin(progress * Math.PI);
    const x = left.x + (right.x - left.x) * progress;
    const lift = habitat === 'land' ? (side ? 20 : 2) : (side ? 10 : -10);
    const y = left.y + (right.y - left.y) * progress - arc * lift;
    c.save();
    c.translate(Math.round(x * groupScale) / groupScale, Math.round(y * groupScale) / groupScale);
    c.scale(2 / groupScale, 2 / groupScale);
    draw(c, pose.time);
    c.restore();
  }
  c.restore();
}

export function neighbourOffer(c: Canvas, id: People['id'], contacts: Point[], t: number, habitat: Habitat) {
  const [host, visitor] = contacts;
  if (id === 'singers') {
    // Whistlers demonstrate the warning call, then wait for an echo.
    convey(c, [visitor, host, visitor], 'wave', t);
    return;
  }
  const { box, dot } = pixelBrush(c);
  if (id === 'guides') {
    if (habitat !== 'land') {
      const air = habitat === 'air', colour = air ? '#ffce90' : '#64ecf4';
      // Split streamlines reveal the quiet route through a turbulent layer.
      for (let i = 0; i < 9; i++) {
        for (let j = 0; j < 17; j++) {
          const u = ((t * 26 + 11 * i + j) % 64) / 64;
          const x = 88 + 64 * u;
          const y = 93 + 2 * i + (i < 4 ? -1 : 1) * 9 * Math.sin(Math.PI * u) + 2 * Math.sin(u * 7 + t);
          box(x, y, 1, 1, air ? '#ffd4ad59' : '#89e7ff59');
        }
      }
      const a = { x: 144, y: 101 }, b = { x: 96, y: 101 };
      pulse(c, a, b, t * .45, colour, 3, true);
      for (const p of [a, b]) {
        bloom(c, p.x, p.y, 8, colour);
        dot(p.x, p.y, 2, colour);
        dot(p.x, p.y - 1, 1, '#ffffff');
      }
      return;
    }
    // A scout lights the high pass between two waypoints.
    const shade = c.createLinearGradient(0, 81, 0, 120);
    shade.addColorStop(0, '#62769c');
    shade.addColorStop(.4, '#243456');
    shade.addColorStop(1, '#07182c00');
    for (let x = -18; x <= 18; x++) {
      const ridge = Math.min(78 + Math.abs(x + 3) * 1.8, 86 + Math.abs(x - 7) * 1.5);
      const y = Math.round(ridge + hash(x, 7) * 3);
      c.fillStyle = shade;
      c.fillRect(120 + x, y, 1, 120 - y);
      box(120 + x, y, 1, 1, x < -3 || (x > 3 && x < 7) ? '#ffd59b' : '#829bcd');
      box(120 + x, y + 1, 1, 2 + hash(x, 6) * 9, '#11183770');
    }
    const start = { x: 143, y: 94 }, end = { x: 97, y: 94 };
    pulse(c, start, end, t * .45, '#ffe29b', 26, true);
    for (const point of [start, end]) {
      bloom(c, point.x, point.y, 8, '#eb8d40');
      dot(point.x, point.y, 1, '#fff1aa');
    }
    return;
  }
  // The living mesh flexes under the weight of the food it catches.
  const sag = 7 + 2 * Math.sin(t * 2);
  const height = (u: number) => 77 + sag * (1 - u * u);
  for (let i = 0; i <= 4; i++) {
    const u = i * .5 - 1;
    for (let j = 0; j <= 40; j++) {
      const f = j / 40;
      c.fillStyle = i === 0 ? '#b5ffce' : '#64d8bc';
      c.fillRect(100 + j, height(f * 2 - 1) + i * 4, 1, .6);
      c.fillRect(120 + u * (20 - 3 * f), height(u) + 16 * f, .6, 1);
    }
  }
  for (let i = 0; i < 5; i++) {
    const u = Math.sin(i * 4) * .75;
    const fall = (t * .38 + i * .2) % 1;
    const y = height(u) + i % 3 * 3 - 25 * Math.max(0, 1 - fall * 1.6);
    bloom(c, 120 + u * 18, y, 4, '#e58e47');
    dot(120 + u * 18, y, 1, '#ffe592');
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
