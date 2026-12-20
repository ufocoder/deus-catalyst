import { drawCreature } from './creature';
import { drawBiome } from './biomes';
import { settlementPlan } from '../game/settlements';
import { silhouette, foothold, backdrop } from './habitat';
import { pixelBrush, type SpecimenState } from './specimen';
import { ease, light } from './hazardLight';
import { hash } from './noise';
import type { Habitat } from '../morphology';

const { sin, cos, sqrt, round } = Math;
function layer() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 180;
  return canvas.getContext('2d', { willReadFrequently: true })!;
}

// Render the actual species once per frame. Markings stay inside the sprite silhouette.
export function groupScene(c: CanvasRenderingContext2D, p: SpecimenState) {
  const sprite = layer(),
    marked = layer();
  const solo = { ...p, solitary: true };
  const { dot } = pixelBrush(marked);
  return (t: number) => {
    sprite.clearRect(0, 0, 180, 180);
    const env = drawCreature(sprite, solo, t);
    const bottom = env === 'land' ? silhouette(sprite).bottom : 90;
    backdrop(c, env, p.home.kind === 'icy', t);
    drawBiome(c, settlementPlan(p.home, p.biology, env));
    c.imageSmoothingEnabled = false;
    function member(x: number, y: number, k: number, tint: string, amount: number, sick = false) {
      marked.clearRect(0, 0, 180, 180);
      marked.drawImage(sprite.canvas, 0, 0);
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
        y = ground - round((bottom - 90) * k);
      } else y += sin(t + x * 0.05) * 2;
      c.save();
      c.translate(round(x), round(y));
      if (x > 90) c.scale(-1, 1);
      c.drawImage(marked.canvas, -round(90 * k), -round(90 * k), round(180 * k), round(180 * k));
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

export function drawPredator(c: CanvasRenderingContext2D, env: Habitat, t: number) {
  const { dot, oval, box } = pixelBrush(c);
  const phase = t % 7;
  const approach = ease(phase / 2.5) - ease((phase - 3.8) / 2.6);
  const x = round(229 - 42 * approach);
  const y = round((env === 'land' ? 78 : 61) + 3 * sin(t * 2));
  const dark = '#11122b';
  for (let i = 48; i >= 0; i--) {
    const h = 15 - i * .29;
    const top = y - 4 + sin(i * .12 - t * 2) * i * .2;
    box(x + i, top - h - 1, 1, h * 2, '#a35b73');
    box(x + i, top - h, 1, h * 2, dark);
  }
  for (const offset of [7, 23]) {
    const reach = 8 * sin(t * 4 + offset * .2) * (1 - approach);
    for (let j = 0; j < 19; j++) {
      const u = x + offset + j * (env === 'land' ? .2 : .8) + reach * j / 19;
      dot(u, y + 6 + j, 4 - .15 * j, dark);
      if (env !== 'land') dot(u, y - 13 - j, 4 - .15 * j, dark);
    }
  }
  oval(x - 6, y - 1, 15, 11, dark);
  oval(x - 15, y + 2, 9, 4, dark);
  box(x - 22, y + 5, 15, 1, '#c46269');
  for (const dx of [-20, -14]) box(x + dx, y + 5, 2, 3, '#ffdeb0');
  light(c, x - 11, y - 4, 12, '#ff4921', .85);
  box(x - 14, y - 5, 6, 2, '#ffb444');
  box(x - 13, y - 4, 2, 2, '#fff3b1');
  return ease((phase - .45) / 1.35) - ease((phase - 4.7) / 2.2);
}

export function drawScarcity(c: CanvasRenderingContext2D, env: Habitat, t: number) {
  const v = (t / 7 + 0.12) % 1;
  const { box, oval } = pixelBrush(c);
  for (let j = 0; j < 20; j++) {
    const p = hash(j, 1),
      q = hash(j, 2);
    const side = p < 0.5 ? -1 : 1;
    const flight = ease((v - 0.04 - q * 0.3) * 3.3) - ease((v - 0.74) / 0.26);
    const x = 49 + p * 141 + 6 * sin(1.7 * t + j) + side * 150 * flight;
    const y = 28 + q * 28 + sin(t * 3 + j) * 3 - flight * 16;
    if (env === 'water') {
      const size = j % 3 ? 3 : 5;
      oval(x, y, size, 2, '#e6aa5f');
      box(x - 2, y - 1, 4, 1, '#fff6bb');
      box(x + side * 2, y, 1, 1, '#3b1a3b');
      box(x - side * (size + 1), y - 1, 1, 3, '#ffb057');
      box(x - side * (size + 2), y - 2, 1, 5, '#ffa345');
    } else {
      const flap = sin(t * 9 + j) * 3;
      oval(x, y, 2, 1, '#ffd987');
      for (const dir of [-1, 1]) oval(x + dir * 3, y - flap, 2, 1, '#fff2bb');
    }
  }
  return ease((v - 0.16) * 2) * (1 - ease((v - 0.77) * 5));
}
