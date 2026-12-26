import { msg } from '../locales/index.ts';
import { drawShoreForm } from './shore';
import { drawLocomotion } from './locomotion';
import { drawYeti } from './yeti';
import { drawHumanoid } from './humanoid';
import { drawClimber } from './climber';
import { drawSpecialist } from './winged';
import { drawIceForm } from './iceForms';
import { drawCloudForm } from './cloudForms';
import { drawBraid } from './braid';
import { drawSpiral } from './spiral';
import { drawOctopod } from './octopod';
import { type SpecimenState, pixelBrush, deep, tau } from './specimen';
import { bodyForm, iceForm, cloudForm, forms, gait, specialization } from '../morphology';
import { appearance } from './appearance';
import { silhouette } from './habitat';

// Render scanlines at 1:1, then scale the finished sprite. Scaling each
// fillRect separately leaves translucent seams between neighbouring rows.
const spriteRadius = 112;
const sprites = new WeakMap<CanvasRenderingContext2D, CanvasRenderingContext2D>();
export const familyGround = 130;

export function showsFamily(p: SpecimenState) {
  const grouping = p.biology[17];
  return p.kind === 'creature' && !p.solitary && p.stage >= 4 &&
    ((p.stage === 4 && grouping !== 2) || p.stage === 9 || grouping === 0);
}

function spriteFor(output: CanvasRenderingContext2D) {
  let sprite = sprites.get(output);
  if (!sprite) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = spriteRadius * 2;
    sprite = canvas.getContext('2d', { willReadFrequently: true })!;
    sprites.set(output, sprite);
  }
  sprite.clearRect(0, 0, sprite.canvas.width, sprite.canvas.height);
  return sprite;
}

export function drawCreature(output: CanvasRenderingContext2D, p: SpecimenState, t: number) {
  const c = spriteFor(output);
  const { sin, cos, round, PI } = Math;
  const { box, dot, oval } = pixelBrush(c);
  // Grow one body plan over time, including the choices before the first symmetry.
  const w = p.home,
    b = p.biology;
  const gas = w.kind === 'giant',
    frozen = w.kind === 'icy';
  const look = appearance(p);
  const { env, colors: [shadow, base, skin, light, accent], pigment } = look;
  const land = env === 'land';
  const heavy = !gas && w.gravity >= 10;
  const form = bodyForm(w, b);
  const mode = gait(w, b);
  const specialist = specialization(w, b);
  const ice = iceForm(w, b);
  const cloud = cloudForm(w, b);
  const radial = forms[1].some((name) => name === form),
    bilateral = forms[0].some((name) => name === form);
  const tissue = p.stage === 1,
    adult = p.stage >= 4;
  const nerve = p.stage >= 3 && b[11] >= 0,
    senses = nerve && b[12] >= 0;
  const hard = b[2] === 0,
    mineral = p.chemistry[15] === 1;
  const rim = mineral ? '#ffbf6a' : accent;
  const rays = 5 + (Math.floor(w.terrainSeed) % 3);
  const group = showsFamily(p);
  const maturity = tissue ? 0 : p.stage === 2 ? 0.35 : p.stage === 3 ? 0.65 : 1;
  const grounded = land && !mode;
  const polyp = grounded && form === msg.forms.polyp;
  const rooted = polyp || (grounded && (form === msg.forms.fan || form === msg.forms.network));

  // Gaits and high gravity can squash just the torso while feet stay fixed.
  // Composite that part separately when its local grid is transformed.
  function layer(draw: (ctx: CanvasRenderingContext2D, point?: SpecimenState['reach']) => void,
    reach?: SpecimenState['reach']) {
    const m = c.getTransform();
    if (m.a === 1 && m.d === 1 && !m.b && !m.c && Number.isInteger(m.e) && Number.isInteger(m.f))
      return draw(c, reach);
    const part = spriteFor(c);
    const point = reach && m.inverse().transformPoint(reach);
    part.save();
    part.translate(spriteRadius, spriteRadius);
    draw(part, point && { x: spriteRadius + point.x, y: spriteRadius + point.y });
    part.restore();
    c.imageSmoothingEnabled = false;
    c.drawImage(part.canvas, -spriteRadius, -spriteRadius);
  }

  function humanoid(torso: boolean, reach: SpecimenState['reach']) {
    if (heavy) {
      c.translate(0, 9);
      c.scale(1.13, .85);
    }
    layer((ctx, point) => drawHumanoid(ctx, t, look, heavy, torso, point, p.backView), reach);
  }

  function paintBody(reach: SpecimenState['reach']) {
    if (specialist) {
      if (ice) drawIceForm(c, t, ice, look, p.grip);
      else if (cloud) drawCloudForm(c, t, cloud, look, p.grip);
      else if (specialist === msg.forms.yeti) {
        if (heavy) {
          c.translate(0, 9);
          c.scale(1.08, .85);
        }
        layer((ctx, point) => drawYeti(ctx, t, look, point, p.backView), reach);
      }
      else if (specialist === msg.forms.upright) humanoid(false, reach);
      else drawSpecialist(c, t, specialist, look, p.grip);
      return;
    }
    if (mode === 'climber') {
      if (heavy) {
        c.translate(0, 8);
        c.scale(1.07, .87);
      }
      layer((ctx, point) => drawClimber(ctx, t, look, point), reach);
      return;
    }
    if (mode === 'bird' || mode === 'paws') {
      if (heavy) c.scale(1.04, .84);
      layer(ctx => drawShoreForm(ctx, mode, t, look, p.grip));
      return;
    }
    const octopod = form === msg.forms.octopus || form === msg.forms.webbedOctopus;
    if (mode && !(octopod && mode === 'arms')) drawLocomotion(c, mode, t, look, heavy, rays);
    if (mode === 'spider' || mode === 'upright') {
      if (mode === 'upright') humanoid(true, reach);
      return;
    }
    if (octopod) {
      drawOctopod(c, { ...p, reach }, t, form === msg.forms.webbedOctopus, look);
      return;
    }
    if (rooted) {
      // The crown sways above a fixed, spreading holdfast.
      const sway = 3 * sin(t * 1.3);
      for (let j = -2; j <= 2; j++) {
        for (let y = 52; y >= 0; y--) {
          const f = y / 52;
          const x = sway * (1 - f) + j * (3 + 16 * f ** 5) + 2 * sin(f * 7 + j);
          const r = round(6 - 3 * f + 2 * sin(f * PI));
          box(x - r - 1, y, 2 * r + 3, 1, shadow);
          box(x - r, y, 2 * r, 1, base);
          box(x - r + 1, y, r, 1, skin);
          box(x - r + 2, y, 1, 1, light);
        }
      }
      c.translate(round(sway), 0);
    } else if (grounded && form === msg.forms.segmented) {
      // Splayed legs share a ground line. Only the knees flex while at rest.
      for (const side of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const knee = 23 + j * 13 + sin(t * 1.8 + j) * 1.5;
          const top = 20 - j * 14;
          const foot = 16 + j * 20;
          const floor = 47 - j * 3;
          for (let i = 0; i <= 40; i++) {
            const f = i / 40;
            const x = side * (knee + (foot - knee) * f);
            const y = top + (floor - top) * f;
            dot(x, y, 4 - f * 2, shadow);
            dot(x - 1, y - 1, 3 - f * 2, i % 10 < 2 ? light : skin);
            dot(side * (9 + (knee - 9) * f), top * f, 5, base);
            dot(side * (9 + (knee - 9) * f), top * f - 2, 2, light);
          }
          oval(side * knee, top, 6, 5, shadow);
          oval(side * knee - 1, top - 1, 5, 3, skin);
          box(side * knee - 3, top - 3, 5, 1, accent);
          oval(side * foot, floor, 6, 3, shadow);
          oval(side * (foot + 2), floor - 1, 5, 2, light);
        }
      }
      c.scale(1, .64);
    } else if (grounded && (bilateral || form === msg.forms.braid || form === msg.forms.spiral)) {
      oval(0, 12, 41, 15, shadow);
      oval(0, 12, 38, 13, base);
      oval(0, 13, 33, 10, skin);
      drawLocomotion(c, 'sole', t, look, heavy, rays);
    } else if (grounded) {
      const pulse = .035 * sin(t * 2);
      c.scale(1 + pulse, .86 - pulse);
    }
    const width = heavy ? 1.06 : 1,
      height = heavy ? 0.79 : gas ? 1.09 : 1;
    if (form === msg.forms.spiral) {
      // Keep the coil round above the flat crawling foot.
      if (grounded) {
        c.translate(0, -22);
        c.scale(1, 1.52);
      }
      c.scale(width, height);
      layer(ctx => drawSpiral(ctx, p, look, t, maturity));
      return;
    }
    layer(ctx => torso(ctx, width, height));
  }

  function torso(c: CanvasRenderingContext2D, width: number, height: number) {
    const { box, dot, oval } = pixelBrush(c);
    const rx = (bilateral ? 46 + 7 * maturity : radial ? 43 : 39) * width;
    const ry = (bilateral ? 29 - 6 * maturity : radial ? 43 : 36) * height;
    // The outline, cell layers, cilia and sensory organs share local coordinates.
    function point(a: number, r = 1) {
      const u = cos(a),
        v = sin(a),
        wave = sin(3 * a + t);
      const x = u * r,
        y = v * r;
      let k = 1;
      switch (form) {
        case msg.forms.leaf:
          return { x: 54 * x * width, y: height * (32 * y * (1 - 0.65 * Math.abs(x)) + 4 * sin(3 * x + t)) };
        case msg.forms.segmented:
          return { x: 54 * x * width, y: height * (y * (21 + 4 * cos(20 * x)) + 7 * sin(4 * x + t)) };
        case msg.forms.ribbon:
          return { x: 56 * x * width, y: height * (13 * y + 16 * sin(5 * x + t * 2)) };
        case msg.forms.wing:
          return {
            x: width * (34 * x - 15 * y * y),
            y: height * y * (22 + 37 * Math.abs(x) * 2 + 3 * sin(t)),
          };
        case msg.forms.spindle:
          return { x: rx * x, y: ry * y * (1 + 0.58 * x) + 3 * sin(5 * x + t) };
        case msg.forms.crown:
          k = 0.83 + (0.25 + 0.09 * sin(t * 2)) * cos(10 * a);
          break;
        case msg.forms.star:
          k = 0.8 + (0.28 + 0.1 * maturity) * cos(rays * a);
          break;
        case msg.forms.jellyfish:
          return {
            x: 46 * x * width * (1 + 0.06 * sin(t * 3)),
            y: height * (y < 0 ? 37 * y : 10 * y + 2 * cos(16 * x)) - 10,
          };
        case msg.forms.polyp:
          k = 0.51 + 0.12 * cos(rays * a);
          break;
        case msg.forms.rosette:
          k = 0.72 + 0.4 * Math.abs(cos((rays * a) / 2)) ** 0.45;
          break;
        case msg.forms.rayDisc:
          k = 0.83 + 0.04 * cos(a * 18 + t);
          break;
        case msg.forms.amoeba:
          k = 0.94 + 0.15 * wave + 0.15 * cos(5 * a - t * 1.4) + 0.04 * sin(8 * a + t);
          break;
        case msg.forms.bubbles:
          k = 0.66 + 0.09 * sin(5 * a + t);
          break;
        case msg.forms.fan:
          return { x: width * 43 * x * (1 - 0.83 * y), y: height * (38 * y + 5 * cos(16 * x + t) * r) };
        case msg.forms.network:
          k = 0.56 + 0.12 * wave;
          break;
        case msg.forms.embryo:
          k = 1 + 0.055 * sin(a * 6 + t) + 0.045 * cos(3 * a - t);
      }
      return { x: rx * x * k, y: ry * y * k };
    }
    function layer(r: number, color: string, dy = 0) {
      c.beginPath();
      for (let i = 0; i < 180; i++) {
        const pt = point((i * tau) / 180, r);
        c.lineTo(round(pt.x), round(pt.y) + dy);
      }
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
    // Distinct growth patterns visible even before the nervous system evolves.
    if (form === msg.forms.jellyfish) {
      for (let j = -4; j <= 4; j++) {
        const length = 53 - 6 * Math.abs(j) + 6 * sin(j * 4 + t);
        for (let i = 0; i < length; i++) {
          const curl = (p.grip ?? 0) * (i / length) ** 2;
          const x = j * 8 * (1 - .86 * curl) + sin(i * 0.15 + j + t * 2) * i * 0.12;
          dot(x, i - 6 - 13 * curl, j % 2 === 0 ? 2 : 1, i % 12 === 0 ? accent : skin);
        }
      }
    }
    if (form === msg.forms.polyp || form === msg.forms.network || form === msg.forms.rayDisc) {
      const disk = form === msg.forms.rayDisc,
        n = disk ? 24 : radial ? rays : 9;
      function branch(x: number, y: number, a: number, len: number, depth: number, phase: number) {
        for (let i = 0; i < len; i++) {
          const bend = a + 0.21 * sin(phase + i * 0.18 + t);
          x += cos(bend) * width;
          y += sin(bend) * height;
          dot(x, y, depth + 1, depth ? skin : light);
          if (depth) box(x - 1, y - 1, 2, 2, light);
        }
        if (depth) {
          for (const sign of [-1, 1]) branch(x, y, a + sign * 0.53, len * 0.57, depth - 1, phase + sign);
        } else if (polyp) {
          const spread = 1.5 + sin(t * 2 + phase);
          dot(x, y, 3, pigment);
          for (const sign of [-1, 1]) {
            dot(x + 2 * cos(a) - sign * spread * sin(a), y + 2 * sin(a) + sign * spread * cos(a), 1, accent);
          }
        } else dot(x, y, frozen ? 3 : 2, accent);
      }
      for (let i = 0; i < n; i++) {
        const a = polyp ? -PI * .5 + (i / (n - 1) - .5) * 3.6 : (tau * i) / n,
          base = point(a, 0.78);
        branch(
          base.x,
          base.y,
          a,
          disk ? 13 + 6 * cos(i * PI) : radial ? 22 : 14 + 7 * sin(i * 7 + t),
          disk ? 0 : radial ? 2 : 1,
          i,
        );
      }
    }
    if (form === msg.forms.bubbles) {
      for (let j = 0; j < 9; j++) {
        const a = (tau * j) / 9 + 0.08 * sin(t + j);
        const x = cos(a) * 32 * width,
          y = sin(a) * 30 * height;
        const r = 13 + 5 * sin(j * 7 + t * 0.7);
        dot(x, y, r + 2, hard ? rim : skin);
        dot(x, y, r, shadow);
        dot(x - 2, y - 2, r * 0.65, skin);
        dot(x - 4, y - 4, r * 0.26, accent);
      }
    }
    // Cilia become longer feeding filaments or sensory appendages.
    const count = land || form === msg.forms.braid ? 0 : radial ? rays * 6 : 40;
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count;
      const base = point(a, 0.96);
      const long = radial ? i % 6 === 0 : i % 5 === 0;
      const length =
        (frozen && long ? 10 : 4) +
        (b[0] === 1 ? 4 : 0) +
        maturity * (long ? 12 : 3) +
        (gas && sin(a) > 0.6 ? 17 * maturity : 0);
      for (let j = 0; j < length; j++) {
        const bend = sin(t * 3 + i + j * 0.15) * j * 0.24;
        const x = base.x + cos(a) * j - bend * sin(a),
          y = base.y + sin(a) * j + bend * cos(a);
        box(x, y, long ? 2 : 1, 2, j < length * 0.6 ? skin : light);
        if (frozen && long && j + 1 >= length) dot(x, y, 2, accent);
      }
    }
    // Paired swimming lobes, short supports or trailing luminous ribbons.
    if (!mode && !land && !gas && maturity > 0 && (bilateral || form === msg.forms.amoeba || form === msg.forms.star)) {
      const pairs = radial ? rays : 6;
      for (let i = 0; i < pairs; i++) {
        const a = radial ? (tau * i) / pairs : PI * (0.32 + 0.18 * (i % 3) + (i >= 3 ? 1 : 0));
        const base = point(a, 0.88);
        const length = maturity * (frozen ? 28 : 21);
        const sweep = sin(t * 2 + i) * 0.32;
        for (let j = 0; j < length; j++) {
          const u = j / length;
          const bend = radial ? sweep * u : cos(a) * 0.35 + sin(a) * (0.44 + sweep * u);
          const x = base.x + cos(a + bend) * j,
            y = base.y + sin(a + bend) * j;
          const width = 1 + maturity * (frozen ? 2 + sin(PI * u) * 2 : 7 * sin(PI * u));
          dot(x, y, width, u > 0.85 ? accent : skin);
          dot(x - 1, y - 1, width * 0.55, frozen ? accent : light);
        }
      }
    }
    if (gas) {
      for (let i = -1; i <= 1; i++) {
        const x = i * rx * 0.49,
          y = -ry * (0.87 + 0.13 * cos(i * 2)) + sin(t + i) * 2;
        const r = 10 + 8 * maturity;
        oval(x, y, r, r + 3, shadow);
        oval(x, y - 1, r - 2, r, skin);
        oval(x - 2, y - 5, r - 5, r - 6, light);
        dot(x - 4, y - r + 2, 2, accent);
      }
    }
    if (form === msg.forms.braid) {
      drawBraid(c, p, look, t, maturity);
      return;
    }
    layer(1.05, shadow, 2);
    layer(1, hard ? rim : light);
    layer(hard ? 0.9 : 0.95, skin);
    layer(0.83, shadow, 2);
    // The early organism is a mosaic of cells, with no face or limbs.
    const rings = tissue ? 2 : 3;
    for (let row = 1; row <= rings; row++) {
      const n = row * 6;
      for (let i = 0; i < n; i++) {
        const a = (tau * (i + 0.5 * (row % 2))) / n;
        const { x, y } = point(a, (0.75 * row) / rings);
        const r = (tissue ? 6 : adult ? 2.5 : 4) * (bilateral ? 0.77 : 1);
        const lit = sin(a) < -0.1;
        oval(x, y, r * (bilateral ? 1.65 : 1), r, lit ? light : skin);
        dot(x - 1, y - 1, tissue ? 2 : 1, (i + row) % (b[5] === 0 ? 2 : 3) === 0 ? pigment : accent);
      }
    }
    if (form === msg.forms.crown) {
      for (let j = 0; j < 10; j++) {
        const a = j * tau / 10;
        for (let i = 9; i >= 2; i--) {
          const { x, y } = point(a, i / 10);
          dot(x, y, 7 - Math.floor(i / 2), base);
          dot(x - 1, y - 2, 5 - Math.floor(i / 2), i === 9 ? pigment : light);
        }
      }
    }
    if (land && !rooted && (hard || form === msg.forms.segmented)) {
      const plates = radial ? rays : 6;
      for (let i = 0; i < plates; i++) {
        const a = i * tau / plates;
        for (let j = 3; j > 0; j--) {
          const { x, y } = point(a, .19 + j * .18);
          const r = 9 - j;
          oval(x, y, r, r, shadow);
          oval(x, y - 1, r - 1, r - 1, base);
          oval(x - 1, y - 3, r - 2, 3, skin);
          box(x - 3, y - 5, 5, 2, j === 3 ? accent : light);
          if ((i + j + b[1]) % 3 === 0) dot(x, y, 2, pigment);
        }
      }
    }
    if (nerve && !land) {
      const branches = radial ? rays : 8;
      for (let j = 0; j < branches; j++) {
        const a = (j * tau) / branches;
        for (let i = 0; i < 25; i++) {
          const { x, y } = point(a + 0.06 * sin(i * 0.5), i / 32);
          box(x, y, 2, 2, (i + round(t * 8)) % 10 < 2 ? accent : pigment);
        }
      }
    }
    oval(0, 0, 10, 8, skin);
    oval(0, -1, 7, 5, nerve ? pigment : light);
    if (b[5] === 1) oval(0, -1, 4, 3, deep);
    if (senses) {
      const organs = radial ? rays : 2;
      for (let j = 0; j < organs; j++) {
        const a = radial ? (j * tau) / rays : j === 0 ? -0.44 : 0.44;
        const { x, y } = point(a, 0.72);
        if (b[12] === 0) {
          // A patch of photosensitive cells surrounds each light receptor.
          for (let k = -2; k <= 2; k++) {
            const spot = point(a + k * .105, .84);
            dot(spot.x, spot.y, 3, shadow);
            dot(spot.x, spot.y, 2, sin(t * 2 - k * .5) > .3 ? '#ffeb97' : pigment);
          }
          dot(x, y, adult ? 6 : 3, accent);
          dot(x, y, adult ? 4 : 2, deep);
          if (adult) dot(x + 1, y - 1, 1, '#ffffff');
        } else {
          for (let k = 0; k < 14; k++) dot(x + cos(a) * k, y + sin(a) * k + sin(t + k * 0.3) * 2, 1, light);
          dot(x + cos(a) * 14, y + sin(a) * 14 + sin(t + 4.2) * 2, 2, b[12] === 1 ? pigment : accent);
        }
      }
    }
    if (adult) {
      const nodes = 3 + Math.floor(p.intellect / 15);
      for (let i = 0; i < nodes; i++) {
        const a = (i * tau) / nodes;
        dot(cos(a) * 12, sin(a) * 9, 2, i === Math.floor(t * 4) % nodes ? accent : pigment);
      }
    }
  }
  const drift = land ? 0 : sin(t * 1.5) * (env === 'air' ? 6 : 2);
  const adultY = (group ? 74 : 90) + drift;
  const size = (b[24] === 0 ? .85 : 1) * (group && !land ? .85 : .96);
  const matrix = output.getTransform();
  const target = p.reach && matrix.inverse().transformPoint(p.reach);
  c.save();
  c.translate(spriteRadius, spriteRadius);
  paintBody(target && {
    x: spriteRadius + (target.x - 90) / size,
    y: spriteRadius + (target.y - adultY) / size,
  });
  c.restore();

  // Snap the origin in physical pixels so drifting doesn't change which
  // columns the nearest-neighbour sampler picks on each successive frame.
  function place(x: number, y: number, scale: number, mirror = false, anchor = spriteRadius) {
    output.save();
    output.imageSmoothingEnabled = false;
    output.translate(x, y);
    const m = output.getTransform();
    output.setTransform(m.a, m.b, m.c, m.d, round(m.e), round(m.f));
    output.scale(mirror ? -scale : scale, scale);
    output.drawImage(c.canvas, -spriteRadius, -anchor);
    output.restore();
  }

  if (land && group) {
    const foot = silhouette(c).bottom + 1;
    for (const [x, scale] of [[90, .75], [26, .29], [154, .27]])
      place(x, familyGround, size * scale, x > 90, foot);
  } else {
    place(90, adultY, size);
    if (group) {
      const lift = env === 'air' ? 5 : 2;
      place(48 + 2 * cos(t), 141 + lift * sin(1.9 * t + 1), .39 * .85, mode !== 'paws' && mode !== 'bird');
      place(130 + 3 * sin(.8 * t), 143 + lift * sin(1.7 * t - 1), .35 * .85);
    }
  }
  return env;
}
