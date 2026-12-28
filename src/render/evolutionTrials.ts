import { membraneRadius, type membraneFrame, type Target } from '../game/evolutionTrials';
import { settlementPlan } from '../game/settlements';
import { appearance } from './appearance';
import { drawBiome } from './biomes';
import { genome } from './cellBody';
import { drawCreature } from './creature';
import { ease, light } from './hazardLight';
import { hash } from './noise';
import { pixelBrush, tau, type SpecimenState } from './specimen';

const { sin, cos, round } = Math;
type Context = CanvasRenderingContext2D;

function food(c: Context, x: number, y: number, r: number) {
  const { dot } = pixelBrush(c);
  light(c, x, y, 3 * r, '#ffaa43', .6);
  dot(x, y, r + 1, '#71341b');
  dot(x, y, r, '#ffab32');
  dot(x - 1, y - 1, r * .73, '#ffe97b');
  dot(x - 2, y - 2, r * .34, '#fffed2');
}

function spike(c: Context, x: number, y: number, t: number) {
  const { dot } = pixelBrush(c);
  light(c, x, y, 19, '#ff4266', .5);
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8 + t;
    for (let r = 6; r <= 11; r++) dot(x + r * cos(a), y + r * sin(a), 1, '#ff5b73');
  }
  dot(x, y, 8, '#721d50');
  dot(x, y, 6, '#ff5272');
  dot(x, y, 4, '#580f45');
  dot(x - 2, y - 2, 1, '#ffced2');
}

export function drawMembrane(c: Context, frame: ReturnType<typeof membraneFrame>, t: number, sealed: number) {
  const { dot, box } = pixelBrush(c);
  // Leave room for the outermost spike after sealing (110 × 1.08 + 12).
  const { width, height } = c.canvas;
  const x = width / 2, y = height / 2, f = ease(sealed / .8);
  box(0, 0, width, height, '#04102b');
  light(c, x, y, 192, '#2366ce', .65);
  for (let i = 0; i < 170; i++) {
    const u = hash(i, 2) * width + sin(t + i) * 2;
    const v = (hash(i, 8) * height + t * (i % 5)) % height;
    if (i % 7 === 0) light(c, u, v, 7, '#63eaff', .38);
    dot(u, v, i % 7 ? 0 : 1, '#9de6ff82');
  }
  dot(x, y, membraneRadius, '#5896cf44');
  for (let j = 0; j < 60; j++) {
    const a = j * tau / 60;
    const reach = 8 + 2 * sin(j + t * 2);
    for (let r = membraneRadius - reach; r < membraneRadius; r++)
      dot(x + r * cos(a), y + r * sin(a), 1, '#368cac');
    const u = x + membraneRadius * cos(a), v = y + membraneRadius * sin(a);
    dot(u, v, 4, '#163964');
    dot(u, v, 3, '#6be1d8');
    dot(u - 1, v - 1, 1, '#e4fffd');
  }
  for (let a = 0; a < f * tau; a += .01)
    dot(x + membraneRadius * cos(a), y + membraneRadius * sin(a), 1, '#91ffdc');
  genome(c, { x, y, r: 30 }, t, true, false, .87);
  for (const p of frame.particles) {
    const distance = 1 + f * (p.inside ? -.12 : .08);
    const u = x + p.x * distance, v = y + p.y * distance;
    if (p.toxic) spike(c, u, v, t);
    else food(c, u, v, 7);
  }
}

function predator(c: Context, t: number) {
  const { dot, oval } = pixelBrush(c);
  const x = 160 + 15 * sin(t * 4), y = 118 + 6 * cos(t * 2);
  light(c, x, y, 96, '#e93152', .38);
  for (const dir of [-1, 1]) {
    for (let leg = 0; leg < 4; leg++) {
      for (let i = 0; i < 64; i++) {
        const u = i / 64, a = leg * .56 - 1.1 + u * .44 + .11 * sin(t * 4 + leg + u * 2);
        const px = x + dir * (15 + 56 * u) * cos(a), py = y + (15 + 61 * u) * sin(a);
        dot(px, py, round(7 - 6 * u), '#391531');
        dot(px, py - 2, round(5 - 5 * u), i % 6 ? '#962858' : '#e96154');
      }
    }
  }
  for (let i = 0; i < 19; i++) {
    const a = tau * i / 19;
    for (let j = 0; j < 20; j++)
      dot(x + (26 + j) * cos(a), y + (26 + j) * sin(a), round(6 - j * .29), j < 11 ? '#562145' : '#ff785f');
  }
  dot(x, y, 33, '#28102e');
  dot(x, y, 29, '#992a4c');
  dot(x, y + 3, 24, '#1c0d26');
  for (let i = 0; i < 15; i++) {
    const a = tau * i / 15 + t * .25;
    for (let j = 0; j < 11; j++)
      dot(x + (23 - j) * cos(a), y + 3 + (23 - j) * sin(a), round(3 - j * .29), j < 4 ? '#e58662' : '#fff4c4');
  }
  for (const d of [-1, 1]) {
    oval(x + d * 16, y - 20, 10, 7, '#071323');
    light(c, x + d * 16, y - 20, 18, '#ff5532', .66);
    oval(x + d * 16, y - 20, 7, 3, '#ff9726');
    dot(x + d * 16, y - 20, 2, '#fff6b8');
  }
}

function vibration(c: Context, target: Target, t: number) {
  const { dot, box } = pixelBrush(c);
  for (let i = 0; i < 240; i++) {
    const u = (i + t * 36) % 120;
    const amplitude = target === 'food' ? 6 : target === 'predator' ? (u < 30 ? 61 : 4)
      : (u < 26 || (u > 40 && u < 66)) ? 30 : 4;
    const offset = amplitude * sin(.32 * u);
    box(40 + i, 120, 1, offset, '#76e2fc55');
    dot(40 + i, 120 + offset, 1, '#afffff');
  }
}

function scent(c: Context, target: Target, t: number) {
  const { dot } = pixelBrush(c);
  for (let i = 0; i < 220; i++) {
    const u = (hash(i, 10) + t * .15) % 1;
    const a = tau * hash(i, 11) + t * .5;
    const x = target === 'food' ? 160 + 50 * u * cos(a) : 60 + u * 200;
    const y = target === 'food' ? 120 + 50 * u * sin(a)
      : 120 + (target === 'kin' ? (i % 2 ? 22 : -22) : 0) + 13 * sin(t + u * tau) + 9 * cos(a);
    if (i % 4 === 0) light(c, x, y, 13, '#38d6a4', .32);
    dot(x, y, i % 3 ? 1 : 2, i % 3 ? '#70ebbe' : '#d8ffac');
  }
}

function signal(c: Context, specimen: SpecimenState, target: Target, t: number) {
  if (target === 'kin') {
    c.save();
    c.translate(70, 30);
    drawCreature(c, { ...specimen, kind: 'creature', solitary: true }, t);
    c.restore();
  } else if (target === 'predator') predator(c, t);
  else for (let i = 0; i < 16; i++) {
    const a = t * .3 + i * 2.4, r = Math.sqrt(i) * 10;
    food(c, 160 + r * cos(a), 120 + r * sin(a), 8 + i % 6);
  }
}

// Show a still reference for each answer, using the same anatomy as the puzzle.
export function senseSample(canvas: HTMLCanvasElement, specimen: SpecimenState, target: Target, mode: string) {
  const tile = document.createElement('canvas');
  tile.width = 320;
  tile.height = 240;
  const c = tile.getContext('2d')!;
  if (mode === 'chemical') scent(c, target, 0);
  else if (mode === 'wave') vibration(c, target, 0);
  else signal(c, specimen, target, 0);
  const out = canvas.getContext('2d')!;
  out.clearRect(0, 0, canvas.width, canvas.height);
  out.imageSmoothingQuality = 'high';
  const w = mode === 'wave' || (mode === 'chemical' && target !== 'food') ? 252
    : mode === 'chemical' || target === 'food' ? 120 : 180;
  const h = Math.min(w, 156);
  const scale = Math.min(canvas.width / w, canvas.height / h);
  out.drawImage(tile, 160 - w / 2, 120 - h / 2, w, h,
    (canvas.width - w * scale) / 2, (canvas.height - h * scale) / 2, w * scale, h * scale);
}

export function senseRenderer(c: Context, specimen: SpecimenState) {
  const plan = settlementPlan(specimen.home, specimen.biology, appearance(specimen).env);
  const buffer = document.createElement('canvas');
  buffer.width = 160;
  buffer.height = 120;
  const focus = buffer.getContext('2d')!;
  focus.imageSmoothingQuality = 'high';
  c.imageSmoothingEnabled = false;
  return (t: number, target: Target, mode: string, roundIndex: number, revealed: boolean) => {
    c.fillStyle = '#061329';
    c.fillRect(0, 0, 320, 240);
    drawBiome(c, plan);
    if (!revealed && mode !== 'light') {
      c.fillStyle = '#030c22ae';
      c.fillRect(0, 0, 320, 240);
      light(c, 160, 120, 140, '#375bd6', .46);
      if (mode === 'chemical') scent(c, target, t);
      else vibration(c, target, t);
      return;
    }
    signal(c, specimen, target, t);
    if (!revealed) {
      const grid = [4, 3, 2][roundIndex], w = round(320 / grid), h = round(240 / grid);
      focus.drawImage(c.canvas, 0, 0, w, h);
      c.drawImage(buffer, 0, 0, w, h, 0, 0, 320, 240);
    }
  };
}
