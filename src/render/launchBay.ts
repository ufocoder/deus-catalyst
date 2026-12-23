import type { Medium } from '../game/settlements';
import { flightMoons, type FlightSky } from './flightMoons';
import { hash, noise } from './noise';
import { pixelBrush } from './specimen';
import { light } from './hazardLight';

const { abs, exp, max, min, round, sin, sqrt } = Math;
const ink = '#060b1a', gold = '#ffa34a', pearl = '#fffbde';
const pad = 171, shore = 134;

function field(x: number, y: number) {
  return .48 * noise(x, y) + .26 * noise(x * 2.15, y * 2.15)
    + .15 * noise(x * 4.3, y * 4.3) + .075 * noise(x * 9, y * 9) + .035 * noise(x * 22, y * 22);
}

function ridge(c: CanvasRenderingContext2D, y: number, height: number, seed: number, palette: string[]) {
  const { box } = pixelBrush(c);
  let prev = 0;
  for (let x = 0; x < 400; x++) {
    const top = round(y + height * (field(x / 47, seed) - .5));
    box(x, top, 1, 180 - top, palette[0]);
    if (top <= prev) {
      for (let j = 0; j < height * .44; j++)
        if (noise((x + j * .48) / 4, j / 8 + seed) > .36 + j / height) box(x, top + j, 1, 1, palette[1]);
      if (top < prev) box(x, top, 1, 1, palette[2]);
    }
    prev = top;
  }
}

function coast(c: CanvasRenderingContext2D, world: FlightSky, medium: Medium) {
  const { box } = pixelBrush(c);
  const sky = c.createLinearGradient(0, 0, 0, 123);
  ['#090f27', '#272c56', '#8d435d', '#fd8b53'].forEach((color, i) => sky.addColorStop(i / 3, color));
  c.fillStyle = sky;
  c.fillRect(0, 0, 400, shore);
  for (let y = 0; y < shore; y++) {
    for (let x = 0; x < 400; x++) {
      const haze = field(x / 55, y / 8 + x * .004);
      if (haze > .6) box(x, y, 1, 1, haze > .76 ? '#fea37a44' : '#fea37a23');
      if (y < 75 && hash(x, y) > .997) box(x, y, 1, 1, '#fffbde88');
    }
  }
  light(c, 263, 100, 70, '#ff6722', .67);
  const rock = ['#191830', '#43384a', '#796069', '#b69a87', '#e3c3a0', '#ffe4b9'];
  const ice = ['#151932', '#28395c', '#546c95', '#84a1bc', '#b4d7ed', '#e1ffff'];
  for (const { x: cx, y: cy, radius, icy } of flightMoons(world, 'bay')) {
    const palette = icy ? ice : rock;
    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        const depth = 1 - (x * x + y * y) / (radius * radius);
        if (depth < 0) continue;
        const shade = .18 + (.84 * x - .32 * y) / radius + .21 * sqrt(depth) + .19 * hash(x, y);
        box(cx + x, cy + y, 1, 1, palette[max(0, min(5, round(shade * 5)))]);
      }
    }
  }
  if (medium === 'air') {
    // Layered banks of sunset clouds below a suspended gantry.
    for (let x = 0; x < 400; x++) {
      for (let y = 106; y < 180; y++) {
        const f = field(x / 48, y / 12) + (y - 112) / 42;
        if (f < .61) continue;
        box(x, y, 1, 1, f < .67 ? '#ffa56f' : f < .78 ? '#d67475'
          : f < .96 ? '#994569' : f < 1.24 ? '#573560' : '#241c46');
      }
    }
    const { oval } = pixelBrush(c);
    for (let layer = 0; layer < 3; layer++) {
      const shade = ['#372655', '#201c42', '#121433'][layer];
      for (let i = 0; i < 36; i++) {
        const x = i * 12, y = 159 + layer * 10 + 5 * sin(i * .6 + layer);
        const r = 6 + hash(i, layer) * 9;
        oval(x, y - 1, r * 2, r, layer ? '#423665' : '#69406b');
        oval(x, y + 1, r * 2 + 1, r, shade);
      }
    }
    for (let j = 0; j < 11; j++) {
      const w = 52 - j * 2;
      box(pad - w, 130 + j, 2 * w, 1, j % 4 ? ink : '#413657');
    }
    for (const x of [pad - 30, pad + 30]) {
      box(x - 6, 141, 12, 4, '#323754');
      box(x - 5, 145, 10, 1, '#acfcff');
    }
  } else if (medium === 'ice') {
    ridge(c, 119, 43, 4, ['#44416b', '#928ba9', '#ffc1a8']);
    for (let y = shore; y < 180; y++) {
      for (let x = 0; x < 400; x++) {
        const crack = field(x / 41, y / 6);
        box(x, y, 1, 1, abs(crack - .48) < .02 ? '#75bcc9' : crack < .5 ? '#25446c' : '#375783');
      }
      const d = y - shore;
      box(pad - d * .48 + 11 * sin(d), y, 8 + d * .36, 1, '#ffb08063');
    }
  } else if (medium === 'water') {
    box(0, 115, 400, 65, '#181934');
    for (let i = 0; i < 215; i++)
      box(hash(i, 2) * 400, 115 + hash(i, 9) * 19, 3 + i % 14, 1, i % 3 ? '#663659' : '#d37162');
    for (const x of [pad - 38, pad + 38]) box(x, 118, 2, 14, '#17142a');
  } else {
    ridge(c, 112, 38, 12, ['#6c304b', '#973c4e', '#ff905d']);
    ridge(c, 122, 46, 4, ['#2e1f3d', '#51254d', '#bc5f5f']);
  }
  const span = medium === 'air' || medium === 'water' ? 42 : 400;
  for (let x = max(0, pad - span); x < min(400, pad + span); x += 5) {
    const h = round(5 + 11 * hash(x / 5, 0) * (.4 + abs(200 - x) / 130));
    box(x, shore - h, 5, h, ink);
    for (let j = 0; j < 5; j++)
      box(x + 4 * hash(j, x), shore - 1 - hash(x, j) * (h - 2), 1, 1, j % 2 ? gold : '#70d6ff');
  }
  for (const x of [pad - 12, pad + 7]) {
    for (let j = 0; j < 36; j++) {
      box(x + j % 6, 99 + j, 1, 1, ink);
      box(x + 5 - j % 6, 99 + j, 1, 1, ink);
    }
    box(x, 97, 1, 37, ink);
    box(x + 5, 97, 1, 37, ink);
    box(x + 2, 91, 1, 9, ink);
    box(x + 2, 90, 1, 1, gold);
  }
  box(128, 130, 92, 4, ink);
  if (medium === 'water' || medium === 'land') box(0, shore, 400, 180 - shore, '#131633');
}

export function launchBay(c: CanvasRenderingContext2D, world: FlightSky, medium: Medium) {
  const background = document.createElement('canvas');
  background.width = 400;
  background.height = 180;
  coast(background.getContext('2d')!, world, medium);
  const { box } = pixelBrush(c);
  return (t: number) => {
    c.drawImage(background, 0, 0);
    // Start above the towers even on a static victory screen.
    const y = round(36 + 45 * exp(-t / 8));
    const x = round(pad + .0033 * (88 - y) ** 2);
    light(c, pad, 125, 36, gold, .5);
    for (let row = y + 9; row < shore; row++) {
      const f = (row - y - 9) / (shore - y - 9);
      const center = x + (pad - x) * f;
      const r = round(.9 + f * (5 + 1.4 * sin(f * 40 + t)));
      box(center - r, row, r * 2 + 1, 1, f < .35 ? '#ff9d4cda' : '#bc737a99');
      if (f < .45) box(center - 1, row, 3, 1, f < .2 ? pearl : '#ffd89faa');
    }
    c.save();
    for (let j = 0; j < 27; j++) {
      const age = (t * .082 + hash(j, 7)) % 1;
      const cx = pad + (j % 2 ? 1 : -1) * age * 55;
      const cy = 130 - 9 * age * hash(j, 5), r = round(3 + age * 9);
      c.globalAlpha = .78 * (1 - age);
      for (let v = -r; v < 4; v++) {
        const span = sqrt(r * r - v * v);
        box(cx - span, cy + v, span * 2, 1, age < .4 ? '#ffa663' : '#c07570');
      }
    }
    c.restore();
    for (let i = -12; i <= 8; i++) {
      const r = i < -6 ? (i + 12) / 3 : 2;
      box(x - r, y + i, 2 * r + 1, 1, i === 3 || i === 4 ? gold : pearl);
      box(x - r, y + i, r, 1, '#3a364b');
    }
    for (const side of [-1, 1]) {
      box(x + 3 * side, y - 1, 1, 10, '#f78e4c');
      box(x + 4 * side, y + 5, 1, 4, pearl);
    }
    light(c, x, y + 10, 19, gold, .83 + .06 * sin(t * 11));
    light(c, x, y + 10, 5, pearl, 1);

    if (medium === 'air') {
      for (const u of [pad - 30, pad + 30]) {
        light(c, u, 146, 17, '#55e6ff', .73);
        for (let j = 0; j < 12; j++) {
          const w = 5 * (1 - j / 12);
          box(u - w, 146 + j, 2 * w, 1, sin(j - t * 9) > 0 ? '#99f9ff87' : '#5a90ea60');
        }
      }
      return;
    }
    if (medium === 'ice') {
      light(c, pad, 140, 38, '#ff915e', .55 + .1 * sin(t * 7));
      return;
    }
    // Mirror the current launch and shoreline in the moving water.
    for (let row = 0; row < 180 - shore; row++) {
      const shift = round((sin(row * 1.65 + t * 1.7) + sin(row * .45 + t)) * row * .21);
      c.drawImage(c.canvas, 0, shore - 1 - row, 400, 1, shift, shore + row, 400, 1);
      box(0, shore + row, 400, 1, row % 3 ? '#141837a3' : '#141837d6');
      box(pad + (hash(row, 0) - .5) * row * 1.4 + shift, shore + row, 2 + row * .24, 1, '#ffa34a5e');
    }
    if (medium === 'land') ridge(c, 177, 44, 18, [ink, '#1e2142', '#373151']);
  };
}
