import type { DefeatScene } from '../game/defeat';
import { creatureHabitat } from '../morphology';
import { cellPalette, drawCellBody, membrane } from './cellBody';
import { drawCreature } from './creature';
import { scenery } from './scenery';
import { pixelBrush, tau, type SpecimenState } from './specimen';

const { sin, cos, round } = Math;
function ease(value: number) {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
}

export function drawDefeat(c: CanvasRenderingContext2D, scene: DefeatScene, p: SpecimenState) {
  const seed = p.home.terrainSeed;
  const { box, dot, oval } = pixelBrush(c);
  const { halo } = scenery(c, seed);
  const city = scene === 'ruins' || scene === 'sunset';
  const habitat = scene === 'last' ? creatureHabitat(p.home, p.biology, p.stage) : 'water';
  const layer = document.createElement('canvas');
  layer.width = 400;
  layer.height = 180;
  const bg = layer.getContext('2d')!;
  const { sky, mountain, globe } = scenery(bg, seed);
  const hills = ['#10132e', '#252245', '#39305a', '#71456a', '#ca7970'];
  if (scene === 'signal') {
    sky('glacier');
    globe(106, 268, 154, 'sea');
  } else if (city || habitat !== 'water') {
    sky(scene === 'sunset' ? 'ember' : 'violet', 400, 180, true);
    mountain(121, hills, 62);
  } else {
    const light = bg.createRadialGradient(175, 45, 0, 200, 80, 196);
    light.addColorStop(0, '#105774');
    light.addColorStop(.58, '#0a2949');
    light.addColorStop(1, '#040a1a');
    bg.fillStyle = light;
    bg.fillRect(0, 0, 400, 180);
    if (scene === 'last') mountain(148, ['#04122b','#091e39','#144356','#246676','#4d969f'], 45);
  }

  function cell(x: number, y: number, r: number, t: number, core = false) {
    drawCellBody(c, { x: round(x), y: round(y), r, edge: membrane(p.chemistry, r, t) },
      p.chemistry, t, { isolated: true, dense: r < 20, core });
  }

  function rupture(t: number) {
    const tear = ease((t - .7) / 3.8);
    const x = 181 - 21 * tear, y = 89 + sin(t) * 2;
    const r = 51 - 13 * tear, angle = .51 * tear;
    const palette = cellPalette(p.chemistry[15]);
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
    box(-93, -3, 186, 6, '#7587a7');
    for (const sign of [-1, 1]) {
      const x = sign === 1 ? 34 : -98;
      box(x, -19, 64, 38, '#a7acc1');
      for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
        box(x + i * 9 + 1, -18 + j * 9, 8, 8, ['#40579d','#303576','#222659','#151948'][j]);
      }
      oval(25 * sign, 0, 5, 9, '#d58a57');
    }
    for (let i = -1; i <= 1; i++) {
      box(i * 14 - 6, -11, 13, 23, '#586186');
      box(i * 14 - 6, -10, 13, 8, '#d8e6e9');
      box(i * 14 - 5, 1, 10, 4, outage > .7 ? '#232540' : '#6afff3');
    }
    box(-2, -24, 4, 14, '#8e9abb');
    oval(0, -26, 13, 5, '#a1bbd1');
    box(-13, -31, 27, 4, '#e1ffff');
    dot(0, -34, 2, '#ff7157');
    c.globalAlpha = 1 - outage;
    halo(0, -34, 16, '#a1ffff');
    for (let i = 0; i < 3; i++) {
      const r = 6 + (t * 21 + i * 10) % 30;
      for (let a = -.86; a < .86; a += .025) dot(sin(a) * r, -34 - cos(a) * r, 0, '#9afaff');
    }
    c.restore();
  }

  function skyline(t: number) {
    const dark = ease((t - .6) / 4.8);
    if (scene === 'sunset') {
      c.save();
      c.globalAlpha = 1 - .92 * dark;
      halo(207, 72, 131, '#ff7729');
      dot(207, 72, 32, '#ffad56');
      dot(205, 70, 29, '#ffedb3');
      c.restore();
    }
    c.fillStyle = 'rgba(2, 8, 28,' + .76 * dark + ')';
    c.fillRect(0, 0, 400, 180);
    for (let i = 0; i < 28; i++) {
      const x = i * 15 - 8;
      const height = 22 + (i * 47 + seed) % 55;
      const y = 158 - height;
      box(x, y, 14, height, '#101632');
      box(x, y, 3, height, '#393459');
      box(x, y, 14, 2, '#817389');
      if (i % 3 === 0) box(x + 6, y - 11, 1, 11, '#8ba5b5');
      for (let j = 5; j < height; j += 5) {
        const lit = (i * 7 + j * 3) % 11;
        if (lit > (scene === 'ruins' ? 10 * ease(t / 3) : 3))
          box(x + 5, y + j, 6, 2, lit % 2 ? '#f5ae69' : '#72c7d7');
      }
      if (scene === 'ruins') {
        const length = ease((t - .9 - (i % 5) * .24) / 4) * height;
        for (let j = 0; j < length; j += 2) {
          const vine = x + 7 + 4 * sin(i + j * .26);
          oval(vine, 156 - j, 5, 3, '#11384a');
          oval(vine + sin(j) * 4, 154 - j, 3, 2, j % 4 ? '#21716a' : '#56ad7f');
        }
      }
    }
    box(0, 155, 400, 25, '#060c20');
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
