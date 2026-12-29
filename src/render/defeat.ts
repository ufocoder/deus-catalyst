import { horizonDust, ledges, liquidLight } from './defeatTerrain.ts';
import { sceneMedium } from '../game/settlements';
import { settlementMemory } from './heritageLandscapes';
import { renderPixels } from './pixelScene';
import type { DefeatScene } from '../game/defeat';
import { creatureHabitat } from '../morphology';
import { cellPalette, drawCellBody, membrane } from './cellBody';
import { drawCreature } from './creature';
import { scenery } from './scenery';
import { drawOrbiter } from './station';
import { hash } from './noise';
import { pixelBrush, tau, type SpecimenState } from './specimen';

const { sin, cos, round, abs } = Math;
function ease(value: number) {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
}

export function drawDefeat(c: CanvasRenderingContext2D, scene: DefeatScene, p: SpecimenState) {
  const seed = p.home.terrainSeed;
  const { box, dot, oval } = pixelBrush(c);
  const { halo } = scenery(c, seed);
  const city = scene === 'ruins' || scene === 'sunset';
  const medium = sceneMedium(p.home, p.biology);
  if (city && medium !== 'land') return renderPixels(c, settlementMemory(scene, medium));
  const habitat = scene === 'last' ? creatureHabitat(p.home, p.biology, p.stage) : 'water';
  const layer = document.createElement('canvas');
  layer.width = 400;
  layer.height = 180;
  const bg = layer.getContext('2d')!;
  const reflection = city ? document.createElement('canvas').getContext('2d')! : undefined;
  if (reflection) {
    reflection.canvas.width = 400;
    reflection.canvas.height = 60;
  }
  const { sky, mountain, globe } = scenery(bg, seed);
  const hills = ['#10132e', '#252245', '#39305a', '#71456a', '#ca7970'];
  if (scene === 'signal') {
    sky('glacier');
    const { halo: limb } = scenery(bg, seed);
    limb(113, 143, 111, '#44cfff81');
    globe(106, 268, 154, 'sea');
    const { box: glint } = pixelBrush(bg);
    for (let x = 0; x < 234; x++) {
      const y = 268 - Math.sqrt(154 ** 2 - (x - 106) ** 2);
      glint(x, y - 2, 1, 2, '#66deff76');
      glint(x, y, 1, 1, '#c7ffff');
    }
  } else if (city || habitat !== 'water') {
    sky(scene === 'sunset' ? 'ember' : 'violet', 400, 180, true);
    horizonDust(bg, seed, 88, scene === 'sunset' ? '#fe844b' : '#ba98ed');
    mountain(121, hills, 62);
    if (!city && habitat === 'land') ledges(bg, seed, p.home.kind === 'icy' ? 'ice' : 'violet', 133);
    if (!city && habitat === 'air') scenery(bg, seed).mist(141, 'violet', 28);
  } else {
    const light = bg.createRadialGradient(175, 45, 0, 200, 80, 196);
    light.addColorStop(0, '#105774');
    light.addColorStop(.58, '#0a2949');
    light.addColorStop(1, '#040a1a');
    bg.fillStyle = light;
    bg.fillRect(0, 0, 400, 180);
    liquidLight(bg, seed);
    if (scene === 'last') {
      mountain(148, ['#04122b','#091e39','#144356','#246676','#4d969f'], 45);
      ledges(bg, seed, 'reef', 151);
    }
  }

  function cell(x: number, y: number, r: number, t: number, core = false) {
    drawCellBody(c, { x: round(x), y: round(y), r, edge: membrane(p.chemistry, r, t) },
      p.chemistry, t, { isolated: true, dense: r < 20, core });
  }

  function rupture(t: number) {
    const tear = ease((t - .7) / 3.8);
    const x = 181 - 21 * tear, y = 89 + sin(t) * 2;
    const r = 51 - 13 * tear, angle = .51 * tear;
    const palette = cellPalette(p.chemistry);
    halo(x, y, 92, palette[8] + '54');
    c.save();
    c.beginPath();
    // A ragged opening follows the moving rim, leaving the genome inside.
    c.arc(x, y, 95, angle, tau - angle);
    for (let i = -10; i <= 10; i++) {
      const a = i * angle / 10;
      const edge = r * (.77 + .06 * sin(7 * i) + .09 * cos(4 * i + t));
      c.lineTo(x + edge * cos(a), y + edge * sin(a));
    }
    c.closePath();
    c.clip();
    cell(x, y, r, t);
    c.restore();
    // Fragments leave the torn edge first. The smaller particles travel farther.
    for (let i = 0; i < 59; i++) {
      const flow = ease((t - .7 - (i % 13) * .19) / (3 + (i % 4) * .4));
      if (!flow) continue;
      const dx = x + r * (.82 + .15 * cos(i)) + flow * (40 + (i * 43) % 147);
      const dy = y + sin(i * 5) * (angle * 26 + 51 * flow) + sin(i + t) * 6;
      dot(dx, dy, i % 4 === 0 ? 2 : 1, i % 6 === 0 ? '#ffc482' : palette[7 + i % 3]);
    }
  }

  function scatter(t: number) {
    const split = ease((t - .5) / 4.7);
    const specialized = (p.cellTurn ?? 0) >= 16;
    const count = specialized ? 10 : 6;
    for (let i = 0; i < count + (specialized ? 4 : 1); i++) {
      const inner = i >= count;
      const a = i * tau / (inner ? 4 : count) + .25 + .22 * split;
      const d = inner ? specialized ? 20 : 0 : specialized ? 48 : 36;
      const drift = split * (inner ? 28 : 95 + sin(i * 4) * 25);
      const x = 200 + cos(a) * (d + drift) + 7 * sin(i + t) * split;
      const y = 90 + sin(a) * (d + drift * .16) + 4 * cos(i + t) * split;
      cell(x, y, specialized ? inner ? 12 : 14 : 17, t + i, inner && specialized);
    }
  }

  function disappear(t: number) {
    const lost = ease((t - 1) / 4.6);
    c.save();
    c.globalAlpha = 1 - lost;
    c.translate(185 + lost * 40, 88 + (habitat === 'land' ? 0 : 28 * lost));
    c.rotate(habitat === 'land' ? 0 : lost * .55);
    c.translate(-90, -90);
    drawCreature(c, { ...p, solitary: true }, 2 * (1 - Math.exp(-t / 2)));
    c.restore();
    for (let i = 0; i < 36; i++) {
      const x = (i * 79 + t * 9) % 400;
      oval(x, 141 + sin(i) * 24 - lost * 52, 16, 3, '#6d99bb0a');
    }
  }

  function station(t: number) {
    const outage = ease((t - 2.4) / 1.5);
    c.save();
    c.translate(197 + t * 3, 73 + sin(t * .6) * 5);
    c.rotate(-.16 + t * .048);
    drawOrbiter(c, t, 1 - outage);
    for (let i = 0; i < 3; i++) {
      const phase = (t * .7 + i / 3) % 1;
      c.globalAlpha = (1 - outage) * sin(phase * Math.PI);
      c.strokeStyle = '#a1ffff';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(0, -41, 5 + phase * 25, -2.52, -.62);
      c.stroke();
    }
    c.restore();
  }

  function skyline(t: number) {
    if (!reflection) return;
    const dark = ease((t - .6) / 4.8);
    if (scene === 'sunset') {
      c.save();
      c.globalAlpha = 1 - .92 * dark;
      halo(207, 72, 131, '#ff7729');
      dot(207, 72, 32, '#ffad56');
      dot(205, 70, 29, '#ffedb3');
      for (let i = 0; i < 16; i++) {
        const y = 69 + 2 * i;
        box(153 + 58 * hash(i, seed), y, 18 + hash(i, 3) * 47, 1, '#c7534678');
      }
      c.restore();
    }
    c.fillStyle = 'rgba(2, 8, 28,' + .76 * dark + ')';
    c.fillRect(0, 0, 400, 180);
    const ruins = scene === 'ruins';
    if (ruins) {
      halo(207, 97, 104, '#f58676c0');
      halo(207, 97, 48, '#ffd4a985');
      for (let j = 0; j < 17; j++) {
        const x = 138 + (hash(j, seed) * 112 + t * 3) % 112;
        box(x, 71 + j * 2, 14 + sin(j) * 12, 1, '#ffc99945');
      }
    }
    // A lower, hazier district behind the two banks of the inlet.
    for (let i = 0; i < 45; i++) {
      const x = i * 9, y = 88 + 30 * hash(i, seed) + 15 * cos((x - 202) / 47);
      box(x, y, 10, 151 - y, '#372953ad');
      box(x + 2, y - 4, 6, 4, '#463258');
      box(x, y, 2, 148 - y, '#7f4e7080');
    }
    halo(201, 130, 62, '#dc81967d');
    for (let x = 0; x < 400; x++) {
      const arch = Math.abs(sin(x * Math.PI / 44));
      box(x, 129, 1, 21 - 17 * Math.sqrt(arch), '#191631');
      box(x, 129, 1, 1, '#cc8c85');
    }
    const fade = ruins ? ease(t / 3.8) : dark * .6;
    for (let i = 0; i < 20; i++) {
      if (i === 9 || i === 10) continue;
      const x = i * 20 - 3;
      const w = 17 + round(hash(i, seed + 2) * 9);
      const height = round((38 + hash(i, seed + 3) * 51) * Math.min(1, abs(i - 9.5) / 4));
      const y = 150 - height;
      const edge = i < 10 ? x + w - 5 : x;
      box(x, y, w, height, '#0c1029');
      box(edge, y, 5, height, '#3e3051');
      box(edge, y, 1, height, '#94576a');
      if (i === 6 || i === 14) {
        // Twin observatories with open galleries above the old transit line.
        const top = i === 6 ? 42 : 53;
        for (let v = top; v <= y + 3; v++) {
          const r = 3 + 6 * ((v - top) / (y + 3 - top)) ** 2;
          box(x + w / 2 - r, v, r * 2, 1, '#13112f');
          box(x + w / 2 + r - 2, v, 2, 1, '#825273');
        }
        box(x + w / 2, top - 23, 1, 23, '#b48fae');
        for (const j of [0, 9]) {
          oval(x + w / 2, top + j, 17 - j / 2, 5, '#141530');
          oval(x + w / 2, top + j - 2, 16 - j / 2, 2, '#764866');
          box(x + w / 2 - 12 + j / 2, top + j - 4, 24 - j, 1, '#ffb28e');
        }
      } else if (i % 3 === 0) {
        oval(x + w / 2, y, w / 2, 9, '#1b1836');
        for (let j = 0; j < 5; j++) box(x + w / 2 + j, y - 9 + j * .5, 1, 8 - j, '#634362');
        box(x, y, w, 2, '#c78b83');
      } else {
        for (let j = 0; j < 3; j++) {
          const h = 3 + j * 4;
          box(x + j * 3, y - h, w - j * 6, 5, '#10122e');
          box(x + j * 3, y - h, w - j * 6, 1, '#925970');
        }
        if (i % 2) box(x + w / 2, y - 24, 1, 13, '#ce8996');
      }
      for (let j = 4; j < height; j += 5) {
        if (j % 20 === 4) box(x - 1, y + j - 1, w + 2, 1, '#44314e');
        for (let k = 2; k < w - 5; k += 4) {
          const lit = hash(i * 33 + k, j + seed);
          const light = lit > .32 + .68 * fade;
          box(x + k + (i < 10 ? 0 : 4), y + j, 2, 2, light ? lit > .8 ? '#ffb971' : '#81cded' : '#222441');
        }
      }
      if (ruins) {
        const length = ease((t - .7 - (i % 5) * .24) / 4) * height * (.45 + .62 * hash(i, seed));
        for (let j = 0; j < length; j += 2) {
          const vine = x + w / 2 + 6 * sin(i + j * .19) + hash(i, j) * 4;
          oval(vine, 149 - j, 5, 3, '#0e3042');
          oval(vine + sin(j) * 4, 148 - j, 3, 2, j % 4 ? '#186058' : '#39856e');
          box(vine + sin(j) * 4, 146 - j, 2, 1, '#8eb87b');
        }
      }
    }
    // Broken masonry along the banks, with a clear channel under the bridge.
    for (let i = 0; i < 125; i++) {
      const x = hash(i, seed) * 400;
      if (abs(x - 200) < 38) continue;
      const h = 1 + round(hash(i, 15) * (ruins ? 7 : 3));
      box(x, 150 - h, 2 * h, h, '#0f1026');
      box(x, 150 - h, h, 1, ruins ? '#577766' : '#744661');
    }
    // Fracture the reflected skyline into narrow ripples.
    reflection.drawImage(c.canvas, 0, -90);
    box(0, 150, 400, 30, '#080d22');
    c.save();
    for (let y = 0; y < 30; y++) {
      c.globalAlpha = .68 - y * .017;
      const shift = (2 + y * .24) * sin(t * 3 + y * 1.8);
      c.drawImage(reflection.canvas, 0, 59 - 2 * y, 400, 1, round(shift), 150 + y, 400, 1);
      box(195 + shift * 3 + 22 * sin(y * 4), 150 + y, 3 + 18 * hash(y, seed), 1, '#ffb495a0');
    }
    c.restore();
  }
  return (t: number) => {
    c.drawImage(layer, 0, 0);
    if (city) return skyline(t);
    if (scene === 'signal') return station(t);
    for (let i = 0; i < 110; i++) {
      box((i * 73 + t * (2 + i % 8)) % 400, (i * 37) % 180 + sin(t + i) * 5, 1, 1, '#96e9f784');
    }
    if (scene === 'membrane') rupture(t);
    else if (scene === 'colony') scatter(t);
    else disappear(t);
  };
}
