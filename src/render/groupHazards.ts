import { trackSteps } from './steps.ts';
import { drawCreature } from './creature';
import { drawBiome } from './biomes';
import { settlementPlan } from '../game/settlements';
import { silhouette, foothold, backdrop } from './habitat';
import { groupScale, pixelBrush, type SpecimenState } from './specimen';
import { ease, light } from './hazardLight';
import { hash } from './noise';
import type { Habitat } from '../morphology';

const { sin, cos, sqrt, round } = Math;
function layer() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 180;
  return canvas.getContext('2d', { willReadFrequently: true })!;
}

// Stationary members share a sprite. Moving members use their own gait.
export function groupScene(c: CanvasRenderingContext2D, p: SpecimenState) {
  c.setTransform(groupScale, 0, 0, groupScale, 0, 0);
  const sprite = layer(),
    marked = layer();
  const steps = trackSteps();
  const solo = { ...p, solitary: true };
  const { dot } = pixelBrush(marked);
  return (t: number) => {
    sprite.clearRect(0, 0, 180, 180);
    const env = drawCreature(sprite, solo, t);
    const bottom = env === 'land' ? silhouette(sprite).bottom : 90;
    backdrop(c, env, p.home.kind === 'icy', t);
    drawBiome(c, settlementPlan(p.home, p.biology, env), groupScale);
    let index = 0;
    function member(x: number, y: number, k: number, tint: string, amount: number, sick = false) {
      marked.clearRect(0, 0, 180, 180);
      const phase = env === 'land' ? steps(index++, x, k, x > 90 ? -1 : 1) : undefined;
      if (phase === undefined) marked.drawImage(sprite.canvas, 0, 0);
      else drawCreature(marked, { ...solo, walking: true, stepPhase: phase }, t);
      marked.save();
      marked.globalCompositeOperation = 'source-atop';
      marked.globalAlpha = amount;
      marked.fillStyle = tint;
      marked.fillRect(0, 0, 180, 180);
      if (sick) {
        for (let j = 0; j < 20; j++) {
          const u = 90 + 19 * cos(j * 2.4) * sqrt((j + 1) / 20),
            v = 79 + 25 * sin(j * 2.4) * sqrt((j + 1) / 20) + sin(t * 1.5) * 2;
          dot(u, v, 3, '#932454');
          dot(u, v, 2, '#ff657b');
          dot(u - 1, v - 1, 1, '#ffd3ab');
        }
      }
      marked.restore();
      if (env === 'land') {
        const ground = y + round(40 * k);
        foothold(c, env, x, ground, round(k * 35));
        y = ground - round(((phase === undefined ? bottom : silhouette(marked).bottom) - 90) * k);
      } else y += sin(t + x * 0.05) * 2;
      c.save();
      c.translate(round(x * groupScale) / groupScale, round(y * groupScale) / groupScale);
      if (x > 90) c.scale(-1, 1);
      c.drawImage(marked.canvas, -90 * k, -90 * k, 180 * k, 180 * k);
      c.restore();
    }
    const v = (t / 8 + 0.15) % 1;
    if (p.hazard === 'epidemic') {
      for (const [x, y, k, start] of [
        [37, 76, 0.45, 0.02],
        [143, 81, 0.45, 0.52],
        [90, 99, 0.9, 0.26],
      ]) {
        const infection = ease((v - start) * 7) * (1 - ease((v - 0.82) * 6));
        light(c, x, y - 14 * k, 52 * k, '#fb2655', 0.52 * infection);
        member(x, y + (env === 'land' ? 0 : infection * 6), k, '#ba475652', infection, true);
      }
    } else {
      const d = ease((v - 0.13) * 2.5) * (1 - ease((v - 0.77) * 4.4));
      for (const sign of [-1, 1]) {
        const x = 90 + sign * (26 + 20 * d);
        light(c, x, 84, 48, sign > 0 ? '#ff8123' : '#00cfff', d * 0.55);
        for (const [dx, y, k] of [
          [18, 65, 0.32],
          [-12, 59, 0.29],
          [4, 104, 0.55],
        ]) {
          member(x + dx * sign, y, k, sign > 0 ? '#ff923f75' : '#26baff62', d);
        }
      }
    }
  };
}

// The same low-light hunter has a different way of approaching each habitat.
const hunter = {
  body: new Path2D('M-25 2 Q-19 -9 -7 -12 C9 -17 22 -11 35 -5 L37 1 Q18 6 8 10 Q-6 14 -21 7 L-14 4 Z'),
  back: new Path2D('M-25 2 Q-19 -9 -7 -12 C9 -17 22 -11 35 -5 Q16 -9 -2 -6 L-8 -8 L-15 -6 Z'),
  fin: new Path2D('M0 0 Q7 9 20 17 L14 8 L17 9 L10 -1 Z'),
  wing: new Path2D('M0 0 Q4 -23 30 -33 L20 -23 L28 -24 Q19 -18 15 -9 L9 1 Z'),
  prowler: new Path2D('M-25 1 L-19 -3 Q-17 -10 -10 -10 L-3 -17 L-2 -10 Q6 -17 13 -12 Q19 -8 26 -10 Q34 -9 34 -2 L28 6 Q16 3 6 9 Q-5 13 -16 5 L-23 6 Z'),
  ruff: new Path2D('M-20 -2 Q-15 -11 -9 -9 L-4 -15 L-6 -7 Q3 -16 11 -12 L17 -8 L9 -9 L12 -5 L3 -7 L6 -2 L-3 -5 L-1 0 L-11 -7 Z'),
  paw: new Path2D('M-4 -4 Q-2 -8 6 -4 L3 9 L5 17 L3 20 L-6 20 Q-6 17 1 16 L-3 9Z'),
  haunch: new Path2D('M-6 -3 Q-1 -11 6 -6 L2 5 L8 11 L5 20 L-3 20 Q-3 17 3 16 L4 12 L-5 7 Z'),
  tail: new Path2D('M-2 -3 Q7 -11 13 -14 L10 -3 L15 7 L12 6 L13 10 Q3 7 -2 2 Z'),
  jaw: new Path2D('M-23 4 L-7 2 L-13 8 L-21 7 Z'),
  dorsal: new Path2D('M0 0 Q5 -11 18 -15 L13 -5 L21 3Z'),
  landTail: new Path2D('M-3 -5 C13 -4 13 -19 25 -15 Q19 -15 17 -8 Q11 3 -3 1 Z'),
  gill: new Path2D('M0 -5 q-3 5 0 10 q-1 -5 1 -10Z'),
};

export function drawPredator(c: CanvasRenderingContext2D, env: Habitat, t: number) {
  const phase = t % 7;
  const approach = ease(phase / 2.5) - ease((phase - 3.8) / 2.6);
  const land = env === 'land', air = env === 'air';
  const x = 245 - 59 * approach;
  const y = land ? 76 : 61 + 3 * sin(t * 2);
  const ink = '#100e26', rim = '#bf6571';
  const { dot, oval, box } = pixelBrush(c);
  c.save();
  if (land) foothold(c, env, x + 12, y + 24, 30);
  c.translate(x, y);
  function blade(path: Path2D, color: string) {
    c.fillStyle = color;
    c.fill(path);
    c.strokeStyle = '#d67a8266';
    c.lineWidth = .45;
    c.stroke(path);
  }
  // Sweep from the narrow tail root, leaving the head steady as the animal brakes.
  c.save();
  c.translate(32, -2);
  c.rotate(.31 * sin(t * 3.4));
  blade(land ? hunter.landTail : hunter.tail, '#211632');
  c.restore();
  if (land) {
    for (const dx of [6, 27, -3, 19]) {
      c.save();
      c.translate(dx, 4);
      c.rotate(.3 * (1 - approach) * sin(t * 7 + dx * .25));
      blade(dx > 10 ? hunter.haunch : hunter.paw, dx === -3 || dx === 19 ? '#281931' : ink);
      c.restore();
    }
  } else {
    c.save();
    c.translate(3, -9);
    c.rotate(air ? .45 * sin(4 * t) : .15);
    blade(air ? hunter.wing : hunter.dorsal, '#261a3a');
    c.restore();
  }
  const shade = c.createLinearGradient(0, -14, 0, 12);
  for (const [j, color] of [rim, '#4d2849', '#271931', ink, '#283354'].entries())
    shade.addColorStop(j / 4, color);
  c.fillStyle = shade;
  c.fill(land ? hunter.prowler : hunter.body);
  blade(land ? hunter.ruff : hunter.back, '#99516b');
  for (let i = 0; i < 10; i++) box(2 + 3 * i, -9 + .04 * i * i, 1, 1, '#ffc096');
  if (env === 'water') {
    c.save();
    c.translate(-4, 0);
    for (let i = 0; i < 3; i++) {
      c.fillStyle = i === 0 ? rim : '#6e3853';
      c.fill(hunter.gill);
      c.translate(3, 0);
    }
    c.restore();
  }
  blade(hunter.jaw, '#080820');
  for (const dx of [-20, -17, -12]) box(dx, 4, 1, 2, '#ffc8a3');
  if (!land) {
    c.save();
    c.translate(6, 2);
    c.rotate(air ? .35 * sin(4 * t) : .24 * sin(3 * t));
    if (air) c.scale(1, -.82);
    blade(air ? hunter.wing : hunter.fin, '#342043');
    c.restore();
  }
  light(c, -12, -3, 10, '#ff4b25', .84);
  oval(-12, -3, 3, 1, '#ffb248');
  dot(-12, -3, 1, ink);
  box(-14, -4, 2, 1, '#fffad0');
  c.restore();
  return ease((phase - .45) / 1.35) - ease((phase - 4.7) / 2.2);
}

const fry = new Path2D('M-4 0 Q1 -5 6 0 Q3 4 -4 0');
const caudal = new Path2D('M0 0 L-4 -3 L-3 0 L-4 3Z');
const wing = new Path2D('M0 0 Q2 -4 6 -4 Q6 0 0 0');

export function drawScarcity(c: CanvasRenderingContext2D, env: Habitat, t: number) {
  const v = (t / 7 + 0.12) % 1;
  // Distant shoals leave first. The next group swims in facing the other way.
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1;
    const depth = i / 17;
    const offset = hash(i, 2);
    const flight = ease((v - .13 - depth * .21) * 3) - ease((v - .74) / .26);
    const x = 120 + side * (11 + hash(i, 1) * 65 + 130 * flight + 5 * sin(t * 1.7 + i));
    if (x < -10 || x > 250) continue;
    const y = 30 + depth * 25 + 9 * (offset - .5) + sin(t * 3 + i) * 2 - flight * 13;
    const size = .53 + depth * .68;
    c.save();
    c.translate(x, y);
    const turn = 2 * ease((v - .03 - depth * .1) * 10) - 1 - 2 * ease((v - .64) * 10);
    c.scale(side * size * turn, size);
    c.rotate(.16 * cos(t * 3 + i) - flight * .22);
    c.globalAlpha = .52 + depth * .48;
    if (env === 'water') {
      c.save();
      c.translate(-3, 0);
      c.scale(.8 + .26 * sin(10 * t + i), 1);
      c.fillStyle = '#ffac50';
      c.fill(caudal);
      c.restore();
      c.fillStyle = '#fb9757';
      c.fill(fry);
      c.fillStyle = '#ffe590';
      c.fillRect(-2, -1.5, 6, 1.7);
      c.fillStyle = '#381838';
      c.fillRect(3, -1, 1.3, 1.3);
      c.fillStyle = '#ffcb65';
      c.fillRect(-.5, -2.9, 2, 1);
    } else {
      c.fillStyle = '#ffbb60';
      c.fillRect(-2, -1, 5, 2);
      c.fillStyle = '#fff6cf';
      c.scale(1, sin(t * 9 + i));
      c.fill(wing);
      c.scale(-1, 1);
      c.fill(wing);
    }
    c.restore();
  }
  return ease((v - 0.16) * 2) * (1 - ease((v - 0.77) * 5));
}
