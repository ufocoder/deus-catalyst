import { drawLandCreature } from './landCreatures.ts';
import { evolvedForm } from '../game/formTraits.ts';
import { branchGrowth, branchPalette, drawBranch, hasBranch } from './branches.ts';
import { drawMatureOrgans, drawMesh, drawTail } from './matureOrgans';
import { drawRibbon } from './ribbon';
import { drawWingMembranes } from './wingMembrane.ts';
import { growOrgans, retainedAge } from './organGrowth.ts';
import { msg } from '../locales/index.ts';
import { drawShoreForm } from './shore';
import { drawLocomotion } from './locomotion';
import { drawYeti } from './yeti';
import { drawHumanoid } from './humanoid';
import { drawClimber } from './climber';
import { drawSpecialist } from './winged';
import { drawIceForm } from './iceForms';
import { drawHalo } from './halo.ts';
import { drawCloudForm } from './cloudForms';
import { drawBraid } from './braid';
import { drawSpiral } from './spiral';
import { drawNautilus, drawYoungNautilus } from './lineageSprites.ts';
import { drawOctopod } from './octopod';
import { type SpecimenState, pixelBrush, deep, tau } from './specimen';
import { bodyForm, creatureForm, iceForm, cloudForm, forms, gait, specialization } from '../morphology';
import { appearance, type Appearance } from './appearance';
import { maturation } from './maturation.ts';
import { drawOrganBuds, drawPlanktonLarva, juvenilePalette, mixPigments } from './adaptation';
import { ease } from './hazardLight';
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

export function drawCreature(output: CanvasRenderingContext2D, p: SpecimenState, t: number, inherited?: Appearance) {
  const c = spriteFor(output);
  const { sin, cos, round, PI } = Math;
  const { box, dot, oval } = pixelBrush(c);
  // Grow one body plan over time, including the choices before the first symmetry.
  const w = p.home,
    b = p.biology;
  const gas = w.kind === 'giant',
    frozen = w.kind === 'icy';
  // The niche and the specialization are consecutive decisions. Show an
  // unspecialized juvenile first, then grow the selected organs over two turns.
  const developing = p.stage === 6 && b[27] != null && b[29] == null;
  const growth = developing ? (b[28] == null ? 0 : p.adaptation ?? .68) : 1;
  const form = bodyForm(w, b);
  const retained = b[28] != null && form !== msg.forms.webbedOctopus && creatureForm(w, b) === form;
  const continuous = developing && retained;
  const stageAge = p.maturity ?? maturation(p);
  const age = retained ? retainedAge(growth, stageAge) : stageAge;
  const unfold = retained ? ease(age / .46) : 0;
  const organGrowth = Math.min(growth, .68 + .32 * stageAge) * (.52 + .48 * age);
  const adultLook = inherited ?? appearance(p);
  const look = growth < 1 ? juvenilePalette(p, adultLook, growth) : adultLook;
  const { env, colors: [shadow, base, skin, light, accent], pigment } = look;
  const land = env === 'land';
  const heavy = !gas && w.gravity >= 10;
  const mode = gait(w, b);
  const specialist = specialization(w, b);
  const ice = iceForm(w, b);
  const cloud = cloudForm(w, b);
  const radial = forms[1].some((name) => name === form),
    bilateral = forms[0].some((name) => name === form);
  const tissue = p.stage === 1,
    adult = stageAge >= .45;
  const nerve = p.stage >= 3 && b[11] >= 0,
    senses = nerve && b[12] >= 0;
  const hard = b[2] === 0,
    mineral = p.chemistry[15] === 1;
  const rim = mineral ? '#ffbf6a' : accent;
  const rays = 5 + (Math.floor(w.terrainSeed) % 3);
  const group = showsFamily(p);
  const maturity = tissue ? 0 : p.stage === 2 ? 0.35 : p.stage === 3 ? 0.55 : .6 + .4 * age;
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
    const part = spriteFor(spriteFor(c));
    const point = reach && m.inverse().transformPoint(reach);
    part.save();
    part.translate(spriteRadius, spriteRadius);
    draw(part, point && { x: spriteRadius + point.x, y: spriteRadius + point.y });
    part.restore();
    c.imageSmoothingEnabled = true;
    c.drawImage(part.canvas, -spriteRadius, -spriteRadius);
  }

  function humanoid(torso: boolean, reach: SpecimenState['reach']) {
    if (heavy) {
      c.translate(0, 9);
      c.scale(1.13, .85);
    }
    layer((ctx, point) => drawHumanoid(ctx, t, look, heavy, torso, point, p.backView, age, p.smallPortrait, p.stepPhase ?? (p.walking ? t * 1.5 : undefined)), reach);
  }

  function paintBody(reach: SpecimenState['reach']) {
    if (specialist) {
      if (ice) drawIceForm(c, t, ice, look, p.grip, age, p.walking, undefined, p.smallPortrait);
      else if (cloud) drawCloudForm(c, t, cloud, look, p.grip, age, p.wind);
      else if (specialist === msg.forms.yeti) {
        if (heavy) {
          c.translate(0, 9);
          c.scale(1.08, .85);
        }
        layer((ctx, point) => drawYeti(ctx, t, look, point, p.backView, age), reach);
      }
      else if (specialist === msg.forms.upright) humanoid(false, reach);
      else drawSpecialist(c, t, specialist, look, p.grip, organGrowth, age, p.walking);
      return;
    }
    if (mode === 'kamnezvon' || mode === 'echolov') return drawLandCreature(c, mode, t, .68 + .32 * stageAge);
    if (mode === 'climber') {
      if (heavy) {
        c.translate(0, 8);
        c.scale(1.07, .87);
      }
      layer((ctx, point) => drawClimber(ctx, t, look, point, age, p.stepPhase ?? (p.walking ? t * 1.5 : undefined)), reach);
      return;
    }
    if (mode === 'bird' || mode === 'paws') {
      if (heavy) c.scale(1.04, .84);
      layer(ctx => drawShoreForm(ctx, mode, t, look, p.grip, organGrowth, age, p.walking, p.portrait));
      return;
    }
    if (form === msg.forms.webbedOctopus) {
      const target = reach && c.getTransform().inverse().transformPoint(reach);
      if (b[28] == null && age === 0) {
        const phase = senses ? 4 : nerve ? 3 : b[7] != null ? 2 : b[5] != null ? 1 : 0;
        drawYoungNautilus(c, t, phase, target);
      } else drawNautilus(c, t, target, age);
      return;
    }
    const octopod = form === msg.forms.octopus;
    const ribbonArms = mode === 'arms' && form === msg.forms.ribbon && env === 'water';
    if (mode && !ribbonArms && !(octopod && mode === 'arms')) {
      // The four pairs already extend beyond the abdomen at the bud stage.
      const stride = mode === 'spider' ? .48 + .52 * organGrowth : organGrowth;
      drawLocomotion(c, mode, t, look, heavy, rays, stride, p.walking, form === msg.forms.braid);
    }
    if (mode === 'snake') return;
    if (mode === 'spider' || mode === 'upright') {
      if (mode === 'upright') humanoid(true, reach);
      return;
    }
    if (octopod) {
      drawOctopod(c, { ...p, reach }, t, look, age, unfold);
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
          const phase = t * 7 + j * Math.PI + (side < 0 ? Math.PI : 0);
          const foot = 16 + j * 20 + (p.walking ? side * 7 * Math.cos(phase) : 0);
          const floor = 47 - j * 3 - (p.walking ? 9 * Math.max(0, sin(phase)) : 0);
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
      drawLocomotion(c, 'sole', t, look, heavy, rays, 1, p.walking);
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
      layer(ctx => drawSpiral(ctx, p, look, t, stageAge, unfold));
      return;
    }
    layer(ctx => torso(ctx, width, height));
  }

  function torso(c: CanvasRenderingContext2D, width: number, height: number) {
    const { box, dot, oval } = pixelBrush(c);
    const ribbon = form === msg.forms.ribbon && !land && !gas;
    const rx = (bilateral ? 46 + 7 * maturity : radial ? 43 : 39) * width;
    const ry = (bilateral ? 29 - 6 * maturity : radial ? 43 : 36) * height;
    const wing = form === msg.forms.wing;
    if (wing && age > 0) drawWingMembranes(c, look, t, age);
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
          return { x: (42 + 12 * age) * x * width, y: height * (32 * y * (1 - 0.65 * Math.abs(x)) + 4 * sin(3 * x + t)) };
        case msg.forms.segmented:
          return { x: 54 * x * width, y: height * (y * (21 + (2 + 5 * age) * cos(20 * x)) + 7 * sin(4 * x + t)) };
        case msg.forms.ribbon:
          return { x: (43 + 17 * age) * x * width, y: height * (13 * y + (8 + 10 * age) * sin(5 * x + t * 2)) };
        case msg.forms.wing:
          return {
            x: width * ((34 + age * 7) * x - (15 - 10 * unfold) * y * y),
            y: height * y * (22 - 4 * unfold + 35 * (1 - unfold) * Math.abs(x) + 3 * sin(t)),
          };
        case msg.forms.spindle:
          return { x: rx * x, y: ry * y * (1 + (.25 + .42 * age) * x) + 3 * sin(5 * x + t) };
        case msg.forms.crown:
          k = 0.83 + (0.11 + .08 * unfold + .11 * age + 0.07 * sin(t * 2)) * cos(10 * a);
          break;
        case msg.forms.star:
          k = .83 + (.15 + .09 * unfold + .16 * age) * cos(rays * a);
          k += age * (.046 * sin(2 * t - 3 * a) + .032 * cos(2 * rays * a));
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
          k = 0.72 + (.2 + .10 * unfold + .16 * age) * Math.abs(cos((rays * a) / 2)) ** 0.45;
          break;
        case msg.forms.rayDisc:
          k = 0.83 + 0.04 * cos(a * 18 + t);
          break;
        case msg.forms.amoeba:
          k = 0.94 + (.065 + .11 * age) * wave + (.06 + .11 * age) * cos(5 * a - t * 1.4) + 0.04 * sin(8 * a + t);
          break;
        case msg.forms.bubbles:
          k = 0.66 + 0.09 * sin(5 * a + t);
          break;
        case msg.forms.fan:
          return { x: width * (34 + 11 * age) * x * (1 - (.45 + .38 * age) * y), y: height * (38 * y + 5 * cos(16 * x + t) * r) };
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
    const network = form === msg.forms.network;
    const finish = ease(stageAge);
    const recede = ease((stageAge - .28) / .72);
    if (network && stageAge > 0) drawMesh(c, look, t, stageAge);
    if (stageAge && (form === msg.forms.spindle || form === msg.forms.segmented)) {
      drawTail(c, look, point(PI, .8), t, stageAge, form === msg.forms.spindle);
    }
    // Distinct growth patterns visible even before the nervous system evolves.
    if (form === msg.forms.jellyfish) {
      for (let j = -4; j <= 4; j++) {
        const length = 33 + 33 * age - 5 * Math.abs(j) + 6 * sin(j * 4 + t);
        for (let i = 0; i < length; i++) {
          const curl = (p.grip ?? 0) * (i / length) ** 2;
          const x = j * 8 * (1 - .86 * curl) + sin(i * 0.15 + j + t * 2) * i * 0.12;
          dot(x + j * 2 * unfold, i - 6 - 13 * curl, j % 2 === 0 ? 2 : 1, i % 12 === 0 ? accent : skin);
        }
      }
    }
    if (form === msg.forms.polyp || form === msg.forms.rayDisc || (network && recede < 1)) {
      const disk = form === msg.forms.rayDisc,
        n = disk ? 24 : network ? 6 : rays;
      const forks = radial ? ease((stageAge - .24) / .56) : 0;
      function branch(x: number, y: number, a: number, len: number, depth: number, phase: number) {
        for (let i = 0; i < len; i++) {
          const bend = a + 0.21 * sin(phase + i * 0.18 + t);
          x += cos(bend) * width;
          y += sin(bend) * height;
          dot(x, y, depth + 1, depth ? skin : light);
          if (depth) box(x - 1, y - 1, 2, 2, light);
        }
        if (depth) {
          for (const sign of [-1, 1]) branch(x, y, a + sign * 0.53, len * .57 * (depth === 1 && forks > .05 ? forks : 1), depth - 1, phase + sign);
        } else if (polyp || (!disk && !network && stageAge > 0)) {
          const spread = 1.5 + sin(t * 2 + phase);
          if (finish) dot(x, y, 3 + 2 * finish, shadow);
          dot(x, y, 3 + finish, pigment);
          for (const sign of [-1, 1]) {
            dot(x + 2 * cos(a) - sign * spread * sin(a), y + 2 * sin(a) + sign * spread * cos(a), 1, accent);
          }
        } else dot(x, y, frozen ? 3 : 2, accent);
      }
      for (let i = 0; i < n; i++) {
        // Secondary rays grow between fixed primary rays.
        const secondary = disk && i % 2 === 1;
        const extension = secondary ? ease((stageAge - .04 * (i % 5)) / .8) : 1;
        if (extension < .08) continue;
        // Keep the twelve original tips in phase while the new ones fill the gaps.
        const longTip = i % 2 ? -1 : (i % 4 ? 2 * finish - 1 : 1);
        const a = polyp ? -PI * .5 + (i / (n - 1) - .5) * 3.6 : (tau * i) / n,
          base = point(a, 0.78);
        branch(
          base.x,
          base.y,
          a,
          network ? (1 - recede) * (18 + 5 * unfold + age * (6 + 6 * sin(i * 7 + t)))
            : extension * (disk ? 9 + 6 * unfold + age * (9 + 7 * longTip) : 16 + 5 * unfold + 3 * age),
          disk ? 0 : forks > .05 ? 2 : 1,
          disk && i % 2 === 0 ? i / 2 : i,
        );
      }
    }
    if (form === msg.forms.bubbles) {
      const chambers = 9;
      for (let j = 0; j < chambers; j++) {
        const phase = j % 2 ? j : j / 2 * (1 + finish);
        const angle = j % 2 ? j / chambers : (1 - finish) * j / 10 + finish * j / chambers;
        const a = tau * angle + 0.08 * sin(t + phase);
        const x = cos(a) * (32 + 7 * unfold) * width,
          y = sin(a) * (30 + 7 * unfold) * height;
        const bud = j % 2 ? ease((stageAge - .05 * j) / .65) : 1;
        if (bud < .12) continue;
        const r = bud * (9 + 3 * unfold + 4 * age + 4 * sin(phase * 7 + t * 0.7));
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
        (wing ? -9 * unfold : 0) + (frozen && long ? 10 : 4) +
        (b[0] === 1 ? 4 : 0) +
        maturity * (long ? 12 : 3) +
        (gas && sin(a) > 0.6 ? (form === msg.forms.star ? 7 : 17) * maturity : 0);
      for (let j = 0; j < length * (1 - recede * (long && !network && !ribbon ? .48 : 1)); j++) {
        const bend = sin(t * 3 + i + j * 0.15) * j * 0.24;
        const x = base.x + cos(a) * j - bend * sin(a),
          y = base.y + sin(a) * j + bend * cos(a);
        box(x, y, long || j < length * .75 ? 2 : 1, 2, j < length * 0.6 ? skin : light);
        if (frozen && long && j + 1 >= length) dot(x, y, 2, accent);
      }
    }
    // Paired swimming lobes, short supports or trailing luminous ribbons.
    const lobeAge = Math.max(maturity, form === msg.forms.spindle || form === msg.forms.segmented || ribbon ? .33 : 0);
    if (!mode && !land && !gas && lobeAge > 0 && (bilateral || form === msg.forms.amoeba || form === msg.forms.star)) {
      const pairs = radial ? rays : 6;
      for (let i = 0; i < pairs; i++) {
        const a = radial ? (tau * i) / pairs : PI * (0.32 + 0.18 * (i % 3) + (i >= 3 ? 1 : 0));
        const base = point(a, 0.88);
        const length = (ribbon ? 1 - recede : 1) * lobeAge * (frozen ? 28 : 21) * (wing ? 1 - unfold : 1 + .55 * unfold);
        const sweep = sin(t * 2 + i) * 0.32;
        for (let j = 0; j < length; j++) {
          const u = j / length;
          const bend = radial ? sweep * u : cos(a) * 0.35 + sin(a) * (0.44 + sweep * u);
          const x = base.x + cos(a + bend) * j,
            y = base.y + sin(a + bend) * j;
          const width = 1 + lobeAge * (frozen ? 2 + sin(PI * u) * 2 : 7 * sin(PI * u));
          dot(x, y, width, u > 0.85 ? accent : skin);
          dot(x - 1, y - 1, width * 0.55, frozen ? accent : light);
        }
      }
    }
    if (gas) {
      // Suspended filter lobes trail below the buoyancy chambers.
      if (form === msg.forms.amoeba || form === msg.forms.leaf) {
        const lobes = form === msg.forms.leaf ? 3 : 5;
        for (let i = 0; i < lobes; i++) {
          const side = i - (lobes - 1) / 2;
          const root = point(PI / 2 - side * .43, .73);
          const length = stageAge * (42 - 6 * Math.abs(side));
          for (let pass = 0; pass < 3; pass++) for (let j = 0; j < length; j++) {
            const u = j / length;
            const x = root.x + u * (8 * side + 6 * sin(t * 2 - u * 4 + side));
            const r = 1 + age * (form === msg.forms.leaf ? 4 * sin(PI * u) : 5 * u ** 3);
            if (!pass) dot(x, root.y + j, r + 1, shadow);
            else if (pass === 1) dot(x, root.y + j, r, u > .81 ? pigment : skin);
            else dot(x - r * .5, root.y + j, 1, light);
          }
        }
      }
    }
    if (form === msg.forms.braid) {
      drawBraid(c, p, look, t, maturity, unfold, stageAge);
      return;
    }
    if (ribbon && recede > .98) {
      drawRibbon(c, look, t, age, maturity, nerve, senses, b[12], finish, mode === 'arms');
      return;
    }
    layer(1.05, shadow, 2);
    layer(1, hard ? rim : light);
    layer(hard ? 0.9 : 0.95, skin);
    layer(0.83, shadow, 2);
    // The early organism is a mosaic of cells, with no face or limbs.
    const rings = 2;
    for (let row = 1; row <= rings; row++) {
      const scale = 1 - recede;
      if (scale < .15) continue;
      const n = row * 6;
      for (let i = 0; i < n; i++) {
        const a = (tau * (i + 0.5 * (row % 2))) / n;
        const { x, y } = point(a, 0.75 * row / rings);
        const r = scale * (tissue ? 6 : 4) * (bilateral ? 0.77 : 1);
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
    if (nerve && !land && recede < 1) {
      const branches = radial ? rays : 8;
      for (let j = 0; j < branches; j++) {
        const a = (j * tau) / branches;
        for (let i = 0; i < 25 * (1 - recede); i++) {
          const { x, y } = point(a + 0.06 * sin(i * 0.5), i / 32);
          box(x, y, 2, 2, (i + round(t * 8)) % 10 < 2 ? accent : pigment);
        }
      }
    }
    if (finish > 0) drawMatureOrgans(c, look, form, point, t, finish, rays);
    if (recede < 1) {
      oval(0, 0, 10 * (1 - recede), 8 * (1 - recede), skin);
      oval(0, -1, 7 * (1 - recede), 5 * (1 - recede), nerve ? pigment : light);
      if (b[5] === 1) oval(0, -1, 4 * (1 - recede), 3 * (1 - recede), deep);
    }
    if (senses && gas && form === msg.forms.amoeba && b[12] === 0) {
      for (let i = 0; i < 5; i++) {
        const { x, y } = point(i * tau / 5, .76);
        dot(x, y, 3, shadow);
        dot(x, y, 2, sin(t * 2 - i) > .3 ? accent : pigment);
      }
    } else if (senses && (form === msg.forms.fan || form === msg.forms.leaf) && b[12] === 0) {
      // The light receptors follow the moving ends of the fan's seven inner ribs.
      for (let i = -3; i <= 3; i++) {
        const { x, y } = point(-PI / 2 + i * .35, .9);
        const pulse = sin(2 * t - i * .6);
        oval(x, y, 2 + finish, 2, base);
        oval(x, y, 1 + finish, 1, pulse > .45 ? accent : light);
      }
    } else if (senses && b[12] === 0 && retained && form === msg.forms.spindle) {
      // Only the unspecialized spindle keeps a single axial eye.
      const { x, y } = point(0, .71);
      const r = round(5 + 3 * finish);
      const h = round(r * Math.min(1, 32 * (1 + cos(t * 1.52))));
      oval(x, y, r + 1, h + 1, '#081931');
      if (h) {
        oval(x, y, r, h, accent);
        oval(x, y, r - 2, Math.max(1, h - 1), '#041429');
        if (h > 2) dot(x - 1, y - 2, 1, '#fff');
        if (h > 4) dot(x + 2, y + 2, 0, '#fff');
      }
    } else if (senses) {
      const organs = radial ? rays : 2;
      for (let j = 0; j < organs; j++) {
        const a = radial ? (j * tau) / rays : j === 0 ? -0.44 : 0.44;
        const { x, y } = point(a, 0.72);
        if (b[12] === 0) {
          // A patch of photosensitive cells surrounds each light receptor.
          for (let k = -2; k <= 2 && recede < 1; k++) {
            const spot = point(a + k * .105, .84);
            dot(spot.x, spot.y, 3 * (1 - recede), shadow);
            dot(spot.x, spot.y, 2 * (1 - recede), sin(t * 2 - k * .5) > .3 ? '#ffeb97' : pigment);
          }
          if (stageAge > 0 && (radial || network)) {
            dot(x, y, 3 + finish, shadow);
            dot(x, y, 2 + finish, sin(t * 3 + j) > .3 ? accent : pigment);
            dot(x - 1, y - 1, 1, light);
            continue;
          }
          dot(x, y, 3 + 3 * finish, accent);
          dot(x, y, 2 + 2 * finish, deep);
          if (adult) dot(x + 1, y - 1, 1, '#ffffff');
        } else {
          for (let k = 0; k < 14; k++) dot(x + cos(a) * k, y + sin(a) * k + sin(t + k * 0.3) * 2, 1, light);
          dot(x + cos(a) * 14, y + sin(a) * 14 + sin(t + 4.2) * 2, 2, b[12] === 1 ? pigment : accent);
        }
      }
    }
    if (ribbon && finish > 0) drawRibbon(c, look, t, age, maturity, nerve, senses, b[12], finish, mode === 'arms');
    if (adult && radial && form !== msg.forms.jellyfish) {
      const nodes = 3 + Math.floor(p.intellect / 15);
      for (let i = 0; i < nodes; i++) {
        const a = (i * tau) / nodes;
        dot(cos(a) * 12, sin(a) * 9, 2, i === Math.floor(t * 4) % nodes ? accent : pigment);
      }
    }
  }
  const drift = land || specialist === msg.forms.fourWinged ? 0 : sin(t * 1.5) * (env === 'air' ? 6 : 2);
  const adultY = (group ? 74 : 90) + drift;
  const branch = b[28] != null ? evolvedForm(w, b) : p.historyBranch;
  const progress = hasBranch(branch) ? branchGrowth(b, growth, stageAge) : undefined;
  const birthSize = branch === 'upright' ? .82 : branch === 'fanWing' || branch === 'lightTrap' ? .77 : .68;
  const stageSize = birthSize + (1 - birthSize) * Math.max(0, progress ?? 0);
  const size = progress !== undefined
    ? stageSize * (group && !land ? .85 : 1)
    : (.81 + .19 * age) * (b[24] === 0 ? .85 : 1) * (group && !land ? .85 : .96);

  // The chosen specialization can be previewed only in a reconstructed history.
  const nextForm = branch && msg.forms[branch];
  const newPlan = nextForm && nextForm !== form && nextForm !== msg.forms.webbedOctopus;
  const matrix = output.getTransform();
  const target = p.reach && matrix.inverse().transformPoint(p.reach);
  c.save();
  c.translate(spriteRadius, spriteRadius);
  if (progress !== undefined && hasBranch(branch)) {
    let palette;
    if (progress < 0) {
      const colors = branchPalette(branch);
      // Retain the cool sensory markings beneath the first warm scales.
      const pigments = [...mixPigments(look.colors, colors, .35 + .6 * (1 + progress))];
      if (branch === 'fanWing' || branch === 'upright') {
        pigments[3] = colors[3];
        pigments[2] = progress < -.5 ? look.colors[2] : colors[2];
      }
      palette = [...pigments, colors[5]];
    }
    c.save();
    drawBranch(c, branch, t, progress, { grip: p.grip, backView: p.backView, walking: p.walking, stepPhase: p.stepPhase, portrait: p.smallPortrait, heavy, palette }, target && {
      x: spriteRadius + (target.x - 90) / size,
      y: spriteRadius + (target.y - adultY) / size,
    });
    c.restore();
  } else if (b[27] == null && b[13] != null && (branch === 'flipper' || branch === 'armoured')) {
    const instar = b[16] != null ? 3 : b[15] != null ? 2 : b[14] != null ? 1 : 0;
    drawPlanktonLarva(c, look, t, branch === 'armoured', instar);
  } else if (developing && (branch === 'kamnezvon' || branch === 'echolov')) {
    // Preserve the actual ancestor until the new mantle has grown over its centre.
    // After that each joint and stalk unfolds directly on the same body.
    drawLandCreature(c, branch, t, growth + .32 * stageAge);
    if (growth < .25) {
      const parent = spriteFor(c);
      const earlier = { ...p, historyBranch: undefined, biology: b.slice(0, 27), stage: 3, solitary: true };
      parent.save();
      parent.translate(spriteRadius - 90, spriteRadius - 90);
      drawCreature(parent, earlier, t);
      parent.restore();
      growOrgans(c, parent, 1 - growth / .25);
    }
  } else if (developing && branch === 'halo') {
    if(growth >= .68) paintBody(undefined);
    else drawHalo(c,t,growth < .2 ? 0 : growth < .42 ? 1 : 2,p.wind);
  } else if (developing && branch === 'iceSeal') {
    const phase = p.adaptation ?? growth;
    const pup = phase < .07 && (ice || p.adaptation != null) ? -.5
      : phase < .16 ? 0 : phase < .26 ? .5 : phase < .4 ? 1 : 2;
    if (phase >= .68) paintBody(undefined);
    else drawIceForm(c, t, 'iceSeal', look, p.grip, 0, false, pup);
  } else if (developing) {
    const buds = () => {
      const earlier = { ...p, stage: 3, biology: b.slice(0,27) };
      const source = appearance(earlier);
      const pigments: [string, string, string, string, string] = [...mixPigments(source.colors, adultLook.colors, .55 + .45 * ease(growth / .49))];
      const name = nextForm ?? creatureForm(w,b);
      if (name === msg.forms.armoured || name === msg.forms.sail) {
        pigments[2] = growth < .15 ? source.colors[2] : adultLook.colors[2];
        pigments[3] = adultLook.colors[3];
      }
      const advance = ease((growth + .04) / .37);
      const stocky = name === msg.forms.iceWalker || name === msg.forms.yeti;
      const broad = name === msg.forms.armoured || name === msg.forms.crystalCrab || name === msg.forms.iceBorer;
      if (stocky || broad) {
        const part = spriteFor(spriteFor(c));
        part.save();
        part.translate(spriteRadius, spriteRadius);
        drawOrganBuds(part, look, name, t, advance, pigments);
        part.restore();
        const width = round(spriteRadius * (1 + (stocky ? .31 : .15) * (.5 + advance * .5)));
        c.drawImage(part.canvas, -width, -width, width * 2, width * 2);
      } else drawOrganBuds(c, look, name, t, advance, pigments);
    };
    const radius = round(spriteRadius * (.96 + .04 * ease((growth - .49) / .19)));
    c.imageSmoothingEnabled = true;
    if (growth < .31 && newPlan) {
      buds();
    } else if (growth < .31) {
      const parent = spriteFor(c);
      const earlier = { ...p, historyBranch: undefined, biology: b.slice(0, 27), stage: 3, solitary: true };
      if (form === msg.forms.spiral) earlier.adaptation = 0;
      drawCreature(parent, earlier, t, { ...look, env: appearance(earlier).env });
      c.drawImage(parent.canvas, 0, 0, 180, 180, -spriteRadius, -spriteRadius, spriteRadius * 2, spriteRadius * 2);
      if (growth > .09) {
        const previous = spriteFor(parent);
        previous.drawImage(c.canvas, 0, 0);
        c.clearRect(-spriteRadius, -spriteRadius, spriteRadius * 2, spriteRadius * 2);
        if (continuous) paintBody(undefined);
        else buds();
        growOrgans(c, previous, 1 - (growth - .09) / .22);
      }
    } else if (continuous) {
      paintBody(undefined);
    } else if (growth === .31) {
      buds();
    } else {
      c.save();
      paintBody(undefined);
      c.restore();
      if (radius < spriteRadius) {
        const next = spriteFor(c);
        next.drawImage(c.canvas, 0, 0);
        c.clearRect(-spriteRadius, -spriteRadius, spriteRadius * 2, spriteRadius * 2);
        c.drawImage(next.canvas, -radius, -radius, radius * 2, radius * 2);
      }
      if (growth < .49) {
        const young = spriteFor(c);
        young.drawImage(c.canvas, 0, 0);
        c.clearRect(-spriteRadius, -spriteRadius, spriteRadius * 2, spriteRadius * 2);
        buds();
        growOrgans(c, young, (growth - .31) / .18);
      }
    }
  } else paintBody(target && {
    x: spriteRadius + (target.x - 90) / size,
    y: spriteRadius + (target.y - adultY) / size,
  });
  c.restore();

  // Keep feet on the pixel grid while swimmers and flyers drift continuously.
  function place(x: number, y: number, scale: number, mirror = false, anchor = spriteRadius) {
    output.save();
    output.imageSmoothingEnabled = true;
    output.imageSmoothingQuality = 'medium';
    output.translate(x, y);
    const m = output.getTransform();
    if (land) output.setTransform(m.a, m.b, m.c, m.d, round(m.e), round(m.f));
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
