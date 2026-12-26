import { cityLayer } from './cityDepth';
import { hash, noise } from './noise';
import { scenery } from './scenery';
import { pixelBrush } from './specimen';
import { spacecraft } from './spacecraft';

const { round, min, max, abs, sin } = Math;
const steel = '#446484',
  dark = '#09122a',
  amber = '#ffae55',
  white = '#fff5cb';
export const launchDuration = 4.5;
const clamp = (n: number) => min(1, max(0, n));

// The upper half of the sky scrolls into view as the launch deck falls away.
function skyLayer(seed: number, ice: boolean, afloat: boolean) {
  const sky = cityLayer(320, 380);
  const { sky: stars, halo, field } = scenery(sky, seed);
  const { box, dot } = pixelBrush(sky);
  stars('violet', 320, 380);
  if (!afloat) return sky.canvas;
  const gradient = sky.createLinearGradient(0, 200, 0, 380);
  gradient.addColorStop(0, '#0b153000');
  gradient.addColorStop(0.55, ice ? '#163163' : '#191f48');
  gradient.addColorStop(0.81, ice ? '#3785ba' : '#a44c69');
  gradient.addColorStop(1, ice ? '#b8ffff' : '#ffd491');
  sky.fillStyle = gradient;
  sky.fillRect(0, 200, 320, 180);
  halo(239, 351, 126, ice ? '#76efffc0' : '#ff793cd4');
  halo(239, 351, 63, ice ? '#86fdffdd' : '#ffae43ec');
  dot(239, 351, 24, ice ? '#c3ffff' : '#ffe284');
  dot(239, 349, 22, ice ? '#f0ffff' : '#fff4be');
  for (let i = 0; i < 32; i++) {
    const u = round(hash(i, seed) * 360) - 20,
      v = round(hash(i + 32, seed) * 72) + 291;
    for (let x = u - 35; x <= u + 35; x++) {
      const h = round((field(x / 28, v / 6) - abs(u - x) / 44) * 8);
      if (h <= 0) continue;
      box(x, v - h, 1, h, ice ? '#21406d82' : '#40274b8f');
      box(x, v, 1, 1, ice ? '#afffff93' : '#ffbd819c');
    }
  }
  for (let k = 0; k < 2; k++)
    for (let x = 0; x < 320; x++) {
      const h = round(
        (20 - k * 7) * (noise(x / 25, k + seed) + 0.25 * noise(x / 4, seed)) * min(1, abs(x - 235) / 70),
      );
      box(x, 377 - h, 1, h + 3, k ? '#161c3c' : ice ? '#23507d' : '#9e4862');
    }
  return sky.canvas;
}

export function shipyard(
  c: CanvasRenderingContext2D,
  paint: (t: number) => void,
  seed: number,
  floatingCity: HTMLCanvasElement | undefined,
  ice: boolean,
  ready: boolean,
  launch: boolean,
) {
  const { box, oval } = pixelBrush(c);
  const { halo } = scenery(c, seed);
  const rand = (n: number) => hash(n, seed);
  const ship = spacecraft(c);
  const afloat = !!floatingCity;
  const deck = afloat ? 105 : 196;
  const sky = afloat || launch ? skyLayer(seed, ice, afloat) : undefined;
  function ocean(t: number) {
    paint(t);
    c.imageSmoothingEnabled = false;
    c.drawImage(floatingCity!, 0, 70, 320, 190);
    c.drawImage(sky!, 0, deck - 380);
    for (let x = 0; x < 320; x++) {
      const h = ice ? 2 + 5 * rand(round(x / 6)) : 2 + sin(t * 1.6 + x / 6) + sin(x / 13 + t);
      box(x, deck - h, 1, h + 4, ice ? '#75b6d0' : '#276486');
      box(x, deck - h, 1, 1, ice ? '#e1ffff' : '#fec093');
    }
    for (let j = 0; j < 68; j++) {
      const x = rand(j) * 320 + 3 * sin(j + t);
      const y = deck + rand(j + 40) * 8;
      box(x, y, rand(j + 76) * 13, 1, abs(x - 233) < 22 && !ice ? '#ffde82d7' : '#98faff90');
    }
    halo(235, deck, 43, ice ? '#7affff8f' : '#ffb7478a');
  }
  function platform(t: number, release: number) {
    box(111, deck, 99, 10, dark);
    box(117, deck + 10, 87, 4, '#101c33');
    box(111, deck, 99, 2, steel);
    box(111, deck, 99, 1, '#bdefff');
    for (let i = 0; i < 16; i++) {
      const x = 113 + i * 6;
      box(x, deck + 3, 4, 1, i % 4 ? amber : '#89ebff');
      box(x, deck + 6, 3, 3, '#213558');
    }
    for (const d of [-1, 1]) {
      const x = 160 + 34 * d;
      const h = d < 0 ? 66 : 46;
      box(x - 6, deck - 8, 13, 8, dark);
      box(x - 4, deck - h, 9, h - 6, dark);
      box(x + 3, deck - h, 1, h, steel);
      box(x - 1, deck - h - 9, 1, 10, dark);
      for (let j = 0; j < h - 9; j++) {
        const n = j % 12;
        box(x - 3 + min(n, 12 - n), deck - h + j, 1, 1, steel);
        if (n === 0) {
          box(x - 5, deck - h + j, 11, 2, steel);
          box(x - 4, deck - h + j, 4, 1, amber);
        }
      }
      const top = deck - h + 14;
      const arm = round(24 * (1 - release));
      box(x - (d > 0 ? arm : 0), top, arm + 1, 3, dark);
      box(x - (d > 0 ? arm : 0), top, arm + 1, 1, steel);
      box(x - d * arm - 1, top, 3, 5, '#18243f');
      const pulse = (0.5 + 0.5 * sin(4 * t + d)) ** 4;
      halo(x - 1, deck - h - 9, 5 + 10 * pulse, '#ff4328d8');
      box(x - 2, deck - h - 10, 3, 2, pulse > 0.4 ? white : '#ff6f44');
      halo(x, deck - 7, 14, '#5bdaff97');
      box(x - 2, deck - 8, 5, 1, white);
    }
  }
  function exhaust(t: number, heat: number) {
    c.save();
    // Steam splits at the deck and rolls out to both sides of the gantry.
    for (let i = 0; i < 64; i++) {
      const d = i % 2 ? 1 : -1;
      const p = (rand(i) + t * (0.6 + rand(i + 16) * 0.43)) % 1;
      const r = 2 + p * 13;
      const x = 160 + d * (7 + p * (38 + rand(i + 10) * 60)) * heat;
      const y = deck - 2 - p * p * (8 + rand(i + 50) * 23);
      c.globalAlpha = heat * (1 - p) * 0.8;
      oval(x, y, r, r * 0.68, '#697899');
      oval(x, y - 2, r * 0.92, r * 0.55, p < 0.44 ? '#ffe9b0' : '#cbdcf1');
    }
    c.globalAlpha = heat;
    halo(160, deck, 69, '#ff6e25d9');
    halo(160, deck, 27, '#fff4adf2');
    box(108, deck - 1, 104, 1, '#fffaaa92');
    c.restore();
  }
  return (t: number) => {
    const elapsed = launch ? t : 0;
    const thrust = clamp((elapsed - 0.18) / 0.48);
    const rise = clamp((elapsed - 0.65) / 3.65);
    const scroll = round(270 * rise * rise);
    const heat = thrust * clamp((2.5 - elapsed) * 1.3);
    const track = clamp(rise * 1.55);
    const y = round(deck - 1 - (deck - 112) * track ** 2 * (3 - 2 * track) - 189 * rise ** 7);
    c.save();
    c.translate(0, scroll);
    if (afloat) ocean(t);
    else {
      paint(t);
      if (scroll > 0) {
        c.drawImage(sky!, 0, -380);
        const edge = c.createLinearGradient(0, -55, 0, 34);
        edge.addColorStop(0, '#161b4300');
        edge.addColorStop(55 / 89, '#161b43');
        edge.addColorStop(1, '#161b4300');
        c.fillStyle = edge;
        c.fillRect(0, -55, 320, 89);
      }
    }
    platform(t, clamp(elapsed * 1.9));
    if (heat > 0) exhaust(t, heat);
    c.restore();
    if (ready) {
      c.save();
      c.beginPath();
      c.rect(0, 0, 320, deck + scroll);
      c.clip();
      ship(160, y, t, thrust);
      c.restore();
    }
  };
}
