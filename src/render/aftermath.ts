import { horizonDust, ledges, liquidLight } from './defeatTerrain.ts';
import type { AftermathScene } from '../game/aftermath';
import { scenery } from './scenery';
import { pixelBrush, tau } from './specimen';

const { sin, cos, abs, round, max } = Math;
const coral = '#ff714e', gold = '#ffcd74', ice = '#9decff', white = '#fff6db';

export function drawAftermath(c: CanvasRenderingContext2D, art: AftermathScene, seed: number, early = false) {
  const { dot, box, oval } = pixelBrush(c);
  const rand = (i: number) => {
    const n = sin(i * 173.7 + seed) * 6237;
    return n - Math.floor(n);
  };
  function line(x: number, y: number, u: number, v: number, color: string, w = 1) {
    const n = max(1, Math.ceil(max(abs(x - u), abs(y - v))));
    for (let i = 0; i <= n; i++) box(x + (u - x) * i / n, y + (v - y) * i / n, w, w, color);
  }
  const { sky, globe, halo: glow, field, shade, mist, mountain } = scenery(c, seed);
  function dust(color: string, count = 180) {
    for (let i = 0; i < count; i++) {
      const x = rand(i) * 400, y = rand(i + 711) * 180;
      box(x, y, 1, 1, color);
      if (i % 23 === 0) {
        box(x - 1, y, 3, 1, color);
        box(x, y - 1, 1, 3, color);
      }
    }
  }
  function atom(x: number, y: number, r: number, color: string) {
    const ramp = ['#100e28', '#292043', '#583351', color, white];
    if (r > 4) glow(x, y, r * 2.3, color + '64');
    for (let j = -r; j <= r; j++) {
      const half = Math.floor(Math.sqrt(r * r - j * j));
      for (let i = -half; i <= half; i++) {
        const z = Math.sqrt(r * r - i * i - j * j) / r;
        const light = (i + j) / r;
        const level = 1.6 + z * 1.25 - light * 1.28;
        box(x + i, y + j, 1, 1, shade(i, j, ramp, level));
      }
    }
    box(x - .46*r, y - .52*r, max(1, .47*r), max(1, .25*r), white);
    box(x + .24*r, y + .72*r, max(1, .36*r), 1, color);
  }
  function chain(x: number, y: number, count: number, angle: number, r: number, color: string) {
    for (let i = 0; i < count; i++) {
      const u = x + cos(angle) * r * 2.8, v = y + sin(angle) * r * 2.8;
      if (i < count - 1) line(x, y, u, v, '#b0b3c9', max(1, r / 2));
      atom(x, y, r, i % 2 ? color : ice);
      x = u; y = v; angle += (i % 2 ? 1 : -1) * 0.94;
    }
  }
  function burst(x: number, y: number, size: number, color: string) {
    glow(x, y, size, color + 'c0');
    for (let i = 0; i < 80; i++) {
      const a = i * 2.4, r = size * rand(i);
      line(x + r * cos(a), y + r * sin(a), x + r * cos(a) * 0.55, y + r * sin(a) * 0.55, i % 4 ? color + '55' : white);
    }
    dot(x, y, size / 9, white);
  }
  function membrane(x: number, y: number, r: number, color: string, gap = 0) {
    glow(x, y, r * 1.5, color + '47');
    const ramp = ['#110f29','#241b3d','#382b55','#654061',color,white];
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        const a = Math.atan2(j, i);
        const d = Math.hypot(i, j) / (r * (1 + sin(a * 7) * .034 + cos(a * 3) * .055));
        if (d >= .97 || (abs(a) < gap && d > .62 + .18 * sin(j))) continue;
        const n = field((i + x) / 15 + d, (j + y) / 12 + sin(i / 9));
        const light = 1.2 + d ** 4 * 2.2 - (i + j) / r * .8 + (n - .5) * 2.8;
        box(x + i, y + j, 1, 1, shade(i, j, ramp, light));
      }
    }
    for (let i = 0; i < r * .45; i++) {
      const a = i * 2.4, d = r * (.4 + rand(i + x) * .4);
      if (abs(Math.atan2(sin(a), cos(a))) > gap)
        box(x + d * cos(a), y + d * sin(a), i % 4 ? 1 : 2, 1, color);
    }
    for (let i = 0; i < 360; i++) {
      const a = tau * i / 360;
      if (Math.min(a, tau - a) < gap) continue;
      const d = r * (1 + sin(a * 7) * 0.034 + cos(a * 3) * 0.055);
      const u = cos(a), v = sin(a);
      line(x + u * (d - 4), y + v * (d - 4), x + u * d, y + v * d, color + '90');
      box(x + u * d, y + v * d, 2, 2, i % 12 < 3 ? white : color);
      if (i % 6 === 0) dot(x + u * (d - 5), y + v * (d - 5), 1, color);
    }
  }
  function ridge(y: number, color: string, rim?: string) {
    const pale = art === 'ice' || art === 'deep' || art === 'famine' || art === 'nova';
    const ramp = pale ? ['#18274c', '#365389', '#5a97bd', '#a8f4ff']
                      : ['#38162f', '#7d2942', '#d75739', '#ffbc62'];
    const offset = y < 120 ? 1 : 0;
    mountain(y, [color, ramp[offset], ramp[offset + 1], rim ?? ramp[offset + 2]], y < 120 ? 79 : 53);
  }

  function snapshot() {
    const layer = document.createElement('canvas');
    layer.width = c.canvas.width;
    layer.height = c.canvas.height;
    layer.getContext('2d')!.drawImage(c.canvas, 0, 0);
    return layer;
  }

  if (art === 'climate') {
    // Sample one strip at different offsets to bend the thermal front around eddies.
    const strip = document.createElement('canvas');
    strip.width = 800;
    strip.height = 1;
    const water = strip.getContext('2d')!;
    const ramp = water.createLinearGradient(180, 0, 620, 0);
    ['#33132f', '#823048', '#bb5347', '#874160', '#405185', '#207c98', '#144365', '#102747', '#080f28']
      .forEach((color, i) => ramp.addColorStop(i / 8, color));
    water.fillStyle = ramp;
    water.fillRect(0, 0, 800, 1);
    liquidLight(c, seed);
    const shafts = snapshot();
    const cells = [[75, 79, 14], [130, 113, 19], [152, 49, 12], [207, 84, 23],
      [249, 128, 13], [275, 49, 16], [333, 87, 12]];
    return (t: number) => {
      const front = (y: number) => 310 - 211 * Math.min(1, t / 6) +
        33 * sin(y * .049 + .7 * t) + 6 * cos(y * .11 - t);
      for (let y = 0; y < 180; y++) {
        const x = round(front(y));
        c.drawImage(strip, 400 - x, 0, 400, 1, 0, y, 400, 1);
        for (let j = 0; j < 9; j++) {
          const wave = x + 17 + j * 7 + 11 * sin(y * .06 + t - j * .29);
          box(wave, y, j % 3 ? 1 : 3, 1, j % 3 ? '#70f8ff29' : '#9befff1c');
        }
      }
      c.drawImage(shafts, 0, 0);
      // Streaks of light trace the shear between the two currents.
      for (let j = 0; j < 16; j++) {
        const base = (rand(j) * 260 + t * 10) % 260 - 80;
        const offset = (rand(j + 40) - .32) * 134;
        c.beginPath();
        for (let k = 0; k < 72; k++) {
          const y = base + k;
          c.lineTo(front(y) + offset + 11 * sin(k * .09 + j), y);
        }
        const shimmer = c.createLinearGradient(0, base, 0, base + 72);
        shimmer.addColorStop(0, '#acebff00');
        shimmer.addColorStop(.64, offset < 0 ? '#ffd4ad77' : '#adffff9a');
        shimmer.addColorStop(1, '#acebff00');
        c.strokeStyle = shimmer;
        c.lineWidth = j % 3 ? 1 : 2;
        c.stroke();
      }
      for (let j = 0; j < 160; j++) {
        const x = 420 - (rand(j) * 420 + t * (8 + 22 * rand(j + 90))) % 420;
        const y = 180 * rand(j + 160) + 6 * sin(t + j);
        box(x, y, j % 5 ? 1 : 4, 1, x > front(y) ? '#a1faffaf' : '#ffcc9899');
      }
      cells.forEach(([u, v, size], i) => {
        const phase = i * 2 + t;
        const y = v + 5 * sin(phase);
        const x = u + 6 * cos(phase * .73) - 13 * Math.min(1, t / 6);
        const cold = Math.min(1, max(0, .5 + (x - front(y)) / 54));
        const r = size * (1 - .27 * cold + .03 * sin(phase * 2));
        const color = [gold, '#ffc7aa', '#d2c4fa', '#ade5ff', ice][round(cold * 4)];
        glow(x, y, r * 2, color + '63');
        c.save();
        c.translate(x, y);
        c.rotate(.28 * sin(phase));
        c.beginPath();
        for (let j = 0; j < 64; j++) {
          const a = j * tau / 64;
          const d = r * (1 + .06 * sin(3 * a + phase) + .035 * cos(5 * a - phase));
          c.lineTo(d * cos(a), d * sin(a) * .9);
        }
        c.closePath();
        const plasma = c.createRadialGradient(-r * .33, -r * .32, 0, 0, 0, r);
        plasma.addColorStop(0, color + '88');
        plasma.addColorStop(.48, '#413361b8');
        plasma.addColorStop(.78, '#16193ce0');
        plasma.addColorStop(1, color + 'c4');
        c.fillStyle = plasma;
        c.fill();
        c.strokeStyle = color;
        c.lineWidth = 1.6;
        c.stroke();
        c.scale(.84, .84);
        c.strokeStyle = color + '88';
        c.lineWidth = 1;
        c.stroke();
        c.restore();
        c.save();
        c.translate(round(x), round(y));
        const angle = .28 * sin(phase);
        const point = (u: number, v: number): [number, number] => [
          .84 * (u * cos(angle) - v * sin(angle)), .84 * (u * sin(angle) + v * cos(angle)),
        ];
        atom(...point(-r * .19, r * .09 * cos(phase)), round(r * .30), color);
        oval(...point(r * .48, .16 * r * sin(phase)), r * .12, r * .20, color + 'be');
        for (let j = 0; j < 9; j++) {
          const a = phase * .3 + j * 2.4;
          dot(...point(.67 * r * cos(a), .61 * r * sin(a)), j % 3 ? 0 : 1, color);
        }
        oval(...point(-.45 * r, -.83 * r), r * .16, 1, white);
        c.restore();
      });
    };
  }

  if (art === 'impact') {
    sky('ember', 400, 180, true);
    horizonDust(c, seed, 98, '#ff9263');
    const horizon = snapshot();
    c.clearRect(0, 0, 400, 180);
    ridge(109, '#772439');
    ridge(134, '#49152a');
    ridge(151, '#160d20');
    ledges(c, seed, 'ash', 151, 181);
    const mountains = snapshot();

    return (time: number) => {
      c.drawImage(horizon, 0, 0);
      c.save();
      // The comet passes behind the ridge. Its incandescent trail lingers in the sky.
      const t = time - 1.2;
      const x = 181 - 144 * Math.min(t, 0), y = 116 + 111 * Math.min(t, 0);
      const age = max(0, t);
      const trail = Math.exp(-age * 1.35);
      c.globalAlpha = trail;
      glow(x, y, 46, '#ff6526df');
      for (let i = 0; i < 145 && trail > .004; i++) {
        const f = i / 145;
        const u = x + i, v = y - i * 111 / 144;
        const width = 4 + f * (6 + 4 * rand(i));
        c.globalAlpha = (1 - f) * trail;
        box(u, v - width, 1, 2 * width, '#ff551c99');
        box(u, v - width * .5, 1, width, '#ffac43');
        box(u, v - 2, 1, 4, white);
      }
      if (t < 0) {
        c.globalAlpha = 1;
        dot(x, y, 5, gold);
        dot(x, y, 3, white);
      }
      // A single flash spreads along the horizon, then subsides to a low glow.
      const flash = Math.exp(-abs(t) * (t < 0 ? 9 : 2.8));
      c.globalAlpha = flash;
      glow(181, 111, 130 + Math.min(age, 2) * 45, '#ff9a37');
      glow(181, 106, 71, '#fff0b0');
      c.globalAlpha = .46 + .08 * sin(time * 2) + .04 * sin(time * 5);
      glow(181, 124, 95, '#ff5919');
      c.globalAlpha = 1;
      c.drawImage(mountains, 0, 0);
      c.globalAlpha = flash / 3;
      glow(181, 101, 88, '#ff8b38');
      c.restore();
    };
  }

  const warm = art === 'heat' || art === 'rupture' || art === 'infection' || art === 'escape';
  sky(warm ? 'ember' : 'sea');
  glow(200, 90, 150, warm ? '#ce413955' : '#1e64985a');
  if (['heat','dilute','fragments','energy','mutation','empty','leak','division',
       'starvation','infection','rupture','uniform','deep','famine'].includes(art)) {
    // At microscopic scale, use lit currents rather than a star field.
    box(0, 0, 400, 180, warm ? '#300e22e6' : '#061731e8');
    liquidLight(c, seed, warm);
    glow(207, 87, 132, warm ? '#ff453651' : '#1185af56');
  }
  if (early && art === 'fragments') {
    // The bond breaks once. The pieces drift rather than snapping back into place.
    glow(145, 85, 120, '#1cbac267');
    glow(252, 101, 114, '#be4d7e61');
    c.globalAlpha = .33;
    for (let i = 0; i < 10; i++) {
      chain(51 + i * 31, i % 2 ? 128 + rand(i) * 29 : 26 + rand(i) * 20, 3, i * 4, 3, coral);
    }
    c.globalAlpha = 1;
    dust('#89e4ff99', 170);
    const backdrop = snapshot();
    return (time: number) => {
      c.drawImage(backdrop, 0, 0);
      const age = max(0, time - .7);
      const drift = 1 - Math.exp(-1.6 * age);
      glow(200, 90, 72 - drift * 24, '#ff884547');
      if (!age) line(182, 90, 218, 90, gold, 4);
      else {
        const flare = Math.exp(-age * 3);
        glow(200, 90, 10 + 64 * flare, '#ffbb54ac');
        for (let i = 0; i < 45; i++) {
          const a = i * 2.4, r = (7 + 64 * rand(i)) * drift;
          const x = 200 + cos(a) * r * .55, y = 90 + sin(a) * r;
          box(x, y, 1 + i % 2, 1 + flare * 4, i % 3 ? '#ffad5c' : white);
        }
      }
      for (const side of [-1, 1]) {
        const a = side * (.18 * drift + .035 * sin(time + side));
        const point = (x: number, y: number): [number, number] => [
          200 + side * (17 + drift * (25 + 3 * sin(time)) + x * cos(a) - y * sin(a)),
          90 - side * 12 * drift + x * sin(a) + y * cos(a),
        ];
        for (const [x, y, dx, dy] of [[0, 0, 26, -16], [26, -16, 54, 4], [54, 4, 82, -11],
          [82, -11, 109, 4], [26, -16, 28, -39], [54, 4, 49, 26], [82, -11, 88, -30]]) {
          line(...point(x, y), ...point(dx, dy), '#44719a', 5);
          line(...point(x, y), ...point(dx, dy), '#b8eff4', 2);
        }
        atom(...point(28, -39), 5, gold);
        atom(...point(49, 26), 6, ice);
        atom(...point(88, -30), 5, gold);
        atom(...point(109, 4), 8, ice);
        atom(...point(82, -11), 11, coral);
        atom(...point(54, 4), 13, ice);
        atom(...point(26, -16), 12, ice);
        atom(...point(0, 0), 15, coral);
        glow(...point(-12, 0), 21, '#ff96399d');
      }
    };
  }
  switch (art) {
    case 'heat':
      mist(154, 'ember', 32);
      glow(200, 89, 128, '#ff631ada');
      dust('#ffd587ae', 330);
      for (let i = 0; i < 32; i++) {
        const x = 25 + i * 11;
        for (let j = 0; j < 20 + rand(i) * 50; j++)
          box(x + 4 * sin(j * 0.15 + i), 170 - j, 2, 1, '#ffb43940');
      }
      chain(49, 66, 6, 0.61, 10, coral);
      chain(352, 116, 6, 3.84, 10, gold);
      burst(200, 90, 43, '#ffb327');
      for (let i = 0; i < 12; i++)
        atom(200 + (rand(i) - 0.5) * 73, i % 2 ? 32 + rand(i) * 24 : 121 + rand(i) * 30, 2 + i % 3, gold);
      break;
    case 'dilute':
      for (let i = 0; i < 29; i++)
        for (let x = 0; x < 400; x++)
          box(x, 90 + (i - 14) * (2 + abs(x - 180) / 32) + 12 * sin(x / 45 + i * 0.14), 1, 1, '#45c8ff30');
      for (let i = 0; i < 9; i++) {
        const x = 54 + i * 36, y = 52 + (i * 43) % 89;
        glow(x, y, 24, '#30cfe77a');
        atom(x, y, 5, ice);
        atom(x + 6, y - 4, 3, coral);
      }
      break;
    case 'fragments':
      glow(180, 90, 140, '#743a8a99');
      break;
    case 'energy':
      for (let i = 0; i < 6; i++) {
        const x = 80 + i * 46, y = 88 + sin(i * 2.5) * 22;
        const color = ['#ffcc64','#ff7843','#b94839','#714658','#405372','#243b56'][i];
        glow(x, y, 57, color + '88');
        for (let j = 0; j < 52; j++) box(x + cos(j) * 19, y + sin(j) * 19, 2, 2, color);
        atom(x, y, 11 - i, color);
      }
      break;
    case 'mutation':
      for (let i = 0; i < 30; i++) {
        const x = 54 + i * 10, y = 90 + 15 * sin(i * 0.32);
        const broken = [8, 14, 15, 23].includes(i);
        line(x, y - 22, x, y + (broken ? -10 : 22), broken ? coral : '#598aa8', 3);
        atom(x, y - 22, 4, ice);
        if (!broken) atom(x, y + 22, 4, i % 2 ? gold : '#79e9ba');
        else {
          glow(x, y + 22, 26, '#ff3019cc');
          atom(x + 3, y + 43, 4, coral);
          line(x - 4, y + 18, x + 4, y + 26, coral, 2);
          line(x + 4, y + 18, x - 4, y + 26, coral, 2);
        }
      }
      break;
    case 'empty':
      for (const [x,y,r] of [[85,99,27],[139,58,18],[204,91,55],[291,106,29],[322,57,12]])
        membrane(x,y,r,ice);
      break;
    case 'leak':
      membrane(150,90,58,ice,0.36);
      chain(128,87,6,0.5,5,gold);
      for (let i = 0; i < 28; i++) {
        const x = 195 + 5 * i;
        atom(x, 90 + (rand(i) - 0.5) * (i * 4 + 16), 2 + i % 3, i % 2 ? coral : ice);
      }
      break;
    case 'division':
      for (const sign of [-1, 1]) {
        const x = 200 + sign * 64;
        membrane(x,90,47,sign < 0 ? ice : gold);
        chain(x - 20,90,4,0.45,5,sign < 0 ? coral : '#65e2aa');
        for (let i = 0; i < 8; i++) dot(200 + sign * rand(i) * 11, 60 + i * 9, 1, ice);
      }
      break;
    case 'starvation':
      membrane(200,90,53,'#bf778f');
      glow(202,92,17,'#ff934085');
      atom(202,92,4,gold);
      for (let i = 0; i < 37; i++) atom(200 + (i % 2 ? 1 : -1) * (65 + rand(i) * 80), 26 + rand(i + 30) * 125, 2, '#576997');
      break;
    case 'infection':
    case 'rupture':
      glow(200,90,155,'#9b183d99');
      for (let i = 0; i < 3; i++) {
        const x = 98 + 100 * i, y = 97 - i % 2 * 18;
        membrane(x,y,36 + 10 * (i % 2),'#ff8979',0.64);
        chain(x - 16,y,3,0.4,5,coral);
      }
      for (let i = 0; i < 72; i++) {
        const x = rand(i) * 330 + 35, y = rand(i+87) * 140 + 20;
        if (art === 'infection' && i % 4 === 0) {
          for (let j = 0; j < 8; j++) dot(x + 9 * cos(j * tau / 8), y + 9 * sin(j * tau / 8), 1, gold);
          dot(x,y,7,coral); dot(x,y,4,'#631538');
        } else box(x,y,2,2,gold);
      }
      break;
    case 'uniform':
      for (let i = 0; i < 10; i++) {
        const x = 89 + i % 5 * 55, y = 62 + Math.floor(i / 5) * 55;
        membrane(x,y,21,'#c5759a',0.42);
        chain(x - 9,y,3,0.5,3,coral);
      }
      break;

    case 'cloudFamine':
    case 'storm': {
      const storm = art === 'storm';
      sky(storm ? 'violet' : 'ember', 400, 180, true);
      const clouds = storm
        ? ['#0c102b','#1c1a42','#30265c','#514387','#896cc0','#bcacff','#a2eaff','#f0ffff']
        : ['#160e29','#301736','#582343','#943654','#de5650','#ff955d','#ffdc91','#fff9da'];
      // Layers of billows with a bright edge facing the open sky.
      function bank(base: number, direction: number, light: number) {
        for (let x = 0; x < 400; x++) {
          const front = base - direction * (abs(x - 200) * .17 + 7 * sin(x / 32 + base));
          for (let j = -26; j < 90; j++) {
            const y = round(front + direction * j);
            if (y < 0 || y >= 180) continue;
            const n = field(x / 38, y / 22);
            const depth = j + (n - .5) * 43;
            if (depth < 0) continue;
            const rim = 4 * Math.exp(-depth / 5);
            box(x, y, 1, 1, shade(x, y, clouds, light + rim + 4 * (n - .5) - depth / 13));
          }
        }
      }
      if (storm) {
        glow(136, 91, 94, '#60caffcb');
        glow(277, 80, 72, '#c598ffca');
        function lightning(x: number, y: number, drift: number, steps: number, fork = false) {
          for (let i = 0; i < steps; i++) {
            const u = x + drift + (rand(i + x) - .5) * 17;
            const v = y + 2 + rand(i + y) * 7;
            if (!fork) {
              glow(x, y, 15, '#62bcff90');
              line(x - 1, y - 1, u - 1, v - 1, '#9deaff66', 3);
              if (i % 7 === 4) lightning(x, y, drift * 2, 6, true);
            }
            line(x, y, u, v, fork ? '#a8deffac' : '#f6ffff');
            x = u; y = v;
          }
        }
        lightning(156, 46, -3, 21);
        lightning(252, 37, 2, 20);
        // Twist the cloud texture around a narrowing, bent funnel.
        for (let y = 24; y < 158; y++) {
          const t = (y - 24) / 134;
          const radius = 8 + 102 * (1 - t) ** 2.5;
          const center = 204 + 13 * sin(t * 5.3) - t * 9;
          for (let x = 65; x < 335; x++) {
            const u = (x - center) / radius;
            if (abs(u) > 1.45) continue;
            const v = y + u * 7 - u * u * 6 + sin(u * 3 + t * 10) * 2;
            const n = field(x / 42, v / 9);
            const edge = abs(u) + (n - .5) * .62;
            if (edge > 1.06) continue;
            const light = 1.3 + 5 * (n - .5) + 2.7 * u ** 2 - u + (edge > .97 ? 1.5 : 0);
            box(x, y, 1, 1, shade(x, y, clouds, light));
          }
        }
        bank(38, -1, 1.2);
        bank(148, 1, 1.6);
      } else {
        glow(256, 91, 117, '#ff9621ec');
        dot(256, 91, 21, '#fff2b0');
        glow(256, 91, 48, '#ffdf76da');
        mist(113, 'ember', 17);
        bank(134, 1, 2);
        // A fractured diatom shell seen obliquely, with rows of tiny pores.
        function shell(cx: number, cy: number, r: number, tilt: number) {
          glow(cx, cy, r * 1.5, '#ffc26866');
          for (let j = -r; j <= r; j++) {
            for (let i = -r; i <= r; i++) {
              const u = (i * cos(tilt) + j * sin(tilt)) / r;
              const v = (j * cos(tilt) - i * sin(tilt)) / (r * .73);
              const d = Math.hypot(u, v), a = Math.atan2(v, u);
              if (d > 1 || d < .24 || abs(a - .6) < .78 + .13 * sin(d * 23) ||
                  abs(a + 1.9 + .09 * sin(d * 21)) < .07 * d) continue;
              const ribs = cos(28 * a), rings = cos(40 * d);
              const rim = d > .94 || d < .3;
              const light = 2.6 + u - v + (rim ? 3 : ribs + rings) + rand(i + j * 89) * .6;
              box(cx + i, cy + j, 1, 1, shade(i, j, clouds, light));
            }
          }
        }
        shell(95, 64, 13, .5);
        shell(294, 110, 16, -1);
        shell(169, 85, 49, -.55);
        for (let i = 0; i < 145; i++) {
          const t = rand(i), x = 189 + t * 133;
          const y = 82 - t * 23 + (rand(i + 381) - .5) * (37 + t * 70);
          const size = 1 + (1 - t) * rand(i + 729) ** 5 * 6;
          line(x, y, x + size, y - size * rand(i + 15), i % 3 ? gold : white);
          if (size > 3) line(x, y, x + size, y + 1, '#b84b38', 2);
        }
      }
      horizonDust(c, seed, 140, storm ? '#bcb1ff' : '#ffae65');
      bank(169, 1, .2);
      break;
    }
    case 'vapor':
    case 'frost': {
      const frozen = art === 'frost';
      sky(frozen ? 'glacier' : 'ember', 400, 180, true);
      glow(200, 145, 135, frozen ? '#76eeff55' : '#ffb234ad');
      mist(28, frozen ? 'glacier' : 'violet', 34);
      horizonDust(c, seed, 119, frozen ? ice : gold);
      for (let i = 0; i < 13; i++) {
        const x = 68 + i * 22, y = 52 + i * 39 % 73;
        const r = i === 6 ? 16 : 4 + i % 4;
        glow(x, y, r * 2.7, frozen ? '#9feaff77' : '#ffdc7455');
        if (frozen) {
          for (let j = 0; j < 6; j++) {
            const a = j * tau / 6;
            line(x, y, x + r * cos(a), y + r * sin(a), ice, 2);
            for (const b of [-1, 1]) line(x + r * 0.52 * cos(a), y + r * 0.52 * sin(a),
              x + r * 0.83 * cos(a + b * 0.4), y + r * 0.83 * sin(a + b * 0.4), white);
          }
        } else {
          // A translucent droplet with a warm lower rim facing the hot cloud deck.
          const glass = ['#14375d','#1b6091','#439ecc','#78dafa','#c8fcff'];
          for (let j = -r; j <= r; j++) {
            for (let k = -r; k <= r; k++) {
              const d = Math.hypot(j, k) / r;
              if (d > 1) continue;
              const level = 1.8 - (k + j) / r + d ** 6 * 2;
              box(x + k, y + j, 1, 1, d > .84 && j > r * .38 ? gold : shade(k, j, glass, level));
            }
          }
          oval(x - r / 3, y - r / 3, r / 4, r / 2, white);
          for (let k = 0; k < 15; k++) dot(x + 9 * sin(k), y + r + k * 2, 1, gold);
        }
      }
      mist(155, frozen ? 'glacier' : 'ember', 37);
      break;
    }
    case 'escape':
      glow(83, 106, 98, '#ff762677');
      for (let i = 0; i < 185; i++) {
        const x = 150 + rand(i) * 195;
        const y = 110 - (x - 150) * 0.27 + sin(i) * (37 + (x - 150) * 0.1);
        line(x, y, x + rand(i + 8) * 56, y - 12, i % 5 ? '#5bcaff67' : '#ffe7b493');
      }
      glow(149, 93, 96, '#ffa942c5');
      globe(149, 93, 65, 'ember');
      for (let i = 0; i < 155; i++) {
        const a = i / 47 - 1.65;
        box(149 + 65 * cos(a), 93 + 65 * sin(a), 1, 1, '#ffe4a3');
      }
      // Torn limb: filaments of escaping gas catch the light above the surface.
      for (let i = 0; i < 58; i++) {
        const a = (rand(i + 88) - .5) * 2.7;
        const x = 149 + 65 * cos(a), y = 93 + 65 * sin(a);
        for (let j = 0; j < 19 + rand(i) * 88; j++) {
          const v = y + 6 * sin(j * .08 + a) - 6 * sin(a) - j * .23;
          box(x + j, v, 1, 1, j < 5 ? white : j < 19 ? ice : '#59aff099');
        }
      }
      for (let i = 0; i < 11; i++) {
        const x = 38 + i * 9, y = 24 + rand(49 + i) * 55;
        line(x - 26,y - 18,x,y,'#ffb47183');
        atom(x,y,2 + i % 3,coral);
      }
      break;
    case 'drought':
    case 'greenhouse':
      sky('ember', 400, 180, true);
      glow(206, 79, 120, '#ffb62b');
      globe(206, 79, 46, 'ember', true);
      if (art === 'greenhouse') {
        mist(39, 'ember', 30);
        mist(98, 'ember', 21);
        ridge(122,'#812438',gold);
        for (let i = 0; i < 44; i++) oval(50 + i * 7, 115 + i % 10, 4, 17 + rand(i) * 26, '#ffd58723');
        horizonDust(c, seed, 127, gold);
        ridge(146,'#330e29',coral);
        ledges(c, seed, 'ash', 149);
      } else {
        ridge(105,'#a13835');
        // Map the dry lake bed into perspective. Adjacent clay plates share a fissure.
        const clay = ['#35162c','#552039','#77293b','#96383d','#b64b3c','#ce613e',
          '#e57844','#f99850','#ffbd67','#ffdb83'];
        const bank = ['#702239','#96313b','#b84b38','#de653e','#ff9951'];
        for (let x = 0; x < 400; x++) {
          const shore = 111 + round(7 * field(x / 46, 3));
          const sun = Math.exp(-(((x - 206) / 70) ** 2));
          for (let y = shore - 8; y < 180; y++) {
            const grain = field(x / 16, y / 3);
            if (y < shore) {
              // Low, broken foothills soften the line where the mountains meet the basin.
              const rise = field(x / 37, 8) * 9;
              if (shore - y < rise) box(x, y, 1, 1, shade(x, y, bank, grain * 2 + sun + (shore - y < 2 ? 1 : 0)));
              continue;
            }
            const depth = (y - 111) / 69;
            const scale = 10 + depth * 53;
            const u = (x - 206) / scale + .13 * grain;
            const v = 3.8 * Math.log(scale) + .15 * field(x / 8, y / 6);
            let near = Infinity, next = Infinity, plate = 0;
            for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++) {
              for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++) {
                const id = j * 97 + i;
                const dx = i + .16 + .68 * rand(id) - u;
                const dy = j + .16 + .68 * rand(id + 3000) - v;
                const distance = dx * dx + dy * dy;
                if (distance < near) {
                  next = near;
                  near = distance;
                  plate = rand(id + 6000);
                } else next = Math.min(next, distance);
              }
            }
            const edge = next - near;
            const light = 5.5 - depth * 4 + sun * (2.6 - depth) + (grain - .5) * 2 + plate;
            const relief = edge < .058 ? -3.8 : edge < .115 ? 1.25 : 0;
            box(x, y, 1, 1, shade(x, y, clay, light + relief * Math.min(1, depth * 3)));
          }
        }
        ridge(168,'#41162b');
      }
      break;
    case 'deep':
    case 'famine': {
      const deep = art === 'deep';
      mist(10, 'sea', 27);
      glow(185, 0, deep ? 85 : 148, '#51ebff90');
      for (let i = 0; i < 70; i++) line(160 + i * 2, 0, 100 + i * 3, deep ? 65 : 130, '#84edff17');
      dust('#bcfff759');
      ridge(130, '#0c1e37');
      if (deep) {
        for (let i = 0; i < 11; i++) {
          const x = 100 + i * 19;
          const y = 125 + 6 * sin(i);
          membrane(x,y,5 + i % 4,'#5988a1');
          dot(x,y,2,'#315675');
        }
      } else {
        function coralBranch(x: number, y: number, a: number, n: number) {
          if (!n) return;
          const u = x + cos(a) * n * 5, v = y + sin(a) * n * 5;
          line(x,y,u,v,n > 2 ? '#73596a' : '#deb89f', n);
          coralBranch(u,v,a - 0.56,n - 1);
          coralBranch(u,v,a + 0.68,n - 1);
        }
        for (let i = 0; i < 7; i++) coralBranch(62 + i * 46,142,-1.7 + 0.22 * sin(i),3 + i % 3);
      }
      ridge(150,'#030918');
      ledges(c, seed, 'reef', 151, 130);
      break;
    }
    case 'nova':
    case 'expansion':
      if (art === 'nova') {
        // Uneven shells of illuminated ejecta around the stellar flash.
        for (let i = 0; i < 520; i++) {
          const a = i * tau / 520, r = 64 + 13 * sin(5 * a) + 4 * sin(11 * a);
          const x = 200 + cos(a) * r * 1.48, y = 91 + sin(a) * r * .8;
          dot(x, y, 2 + i % 5, i % 3 ? '#6687ff12' : '#9df7ff22');
        }
        burst(200,91,136,'#58bdff');
        oval(200,91,117,1,white);
        dot(200,91,23,white);
      } else {
        glow(200,100,174,'#ff4325');
        globe(200,116,94,'ember',true);
        for (let i = 0; i < 12; i++) {
          const a = 3.5 + .21 * i;
          for (let j = 0; j < 64; j++) {
            const r = 93 + (10 + rand(i) * 18) * sin(j * Math.PI / 64);
            box(200 + r * cos(a + j * .003),116 + r * sin(a + j * .003),2,2,coral);
          }
        }
      }
      horizonDust(c, seed, 119, art === 'nova' ? ice : coral);
      ridge(136,'#080919',art === 'nova' ? ice : coral);
      ledges(c, seed, art === 'nova' ? 'ice' : 'ash', 137);
      break;
    case 'eruption':
    case 'radiation':
    case 'ice':
    case 'extinction': {
      const cold = art === 'ice';
      sky(cold ? 'glacier' : art === 'radiation' ? 'violet' : 'ember', 400, 180, true);
      if (art === 'radiation') {
        burst(205,71,107,'#ffa6ff');
        globe(205,71,40,'violet',true);
      } else if (art !== 'eruption') {
        globe(239,79,51,cold ? 'glacier' : 'violet');
        mist(98, cold ? 'glacier' : 'ember', 14);
      }
      horizonDust(c, seed, 100, cold ? ice : art === 'radiation' ? '#e298ff' : '#ff9255');
      ridge(109,cold ? '#487698' : '#772439',cold ? ice : undefined);
      if (art === 'eruption') {
        const basalt = ['#170f23','#2b1229','#491831','#782337','#b5362a','#ff692b'];
        // Fluted cone with incandescent channels widening towards the foot.
        for (let j = 0; j < 76; j++) {
          const width = 10 + j * (.6 + j * .008);
          for (let i = -round(width); i <= width; i++) {
            const slope = i / width;
            const strata = field(slope * 7, j / 26);
            const level = 1.5 + 4 * (strata - .5) + 2.8 * Math.exp(-j / 12) - j / 85;
            box(200 + i, 65 + j, 1, 1, shade(i, j, basalt, level));
          }
          for (const flow of [-.68, -.3, .46]) {
            const x = 200 + width * flow + 5 * (field(flow * 42, j / 10) - .5);
            box(x - 2, 65 + j, 5, 1, '#ff421880');
            box(x, 65 + j, flow === -.3 ? 2 : 1, 1, j < 18 || flow === -.3 ? gold : coral);
          }
        }
        for (let j = 0; j < 100; j++) {
          const x = (rand(j) - .5) * 112;
          const y = 63 - rand(j + 127) * 40 + x * x / 90;
          line(200 + x, y, 200 + x * 1.06, y + 2, j % 4 ? coral : gold);
        }
        burst(200,64,37,'#ff6129');
        for (let j = 0; j < 24; j++) {
          const r = 6 + j * .8;
          const x = 200 + j * 2 + sin(j) * r * .55, y = 56 - j * 3;
          dot(x - 1, y + 2, r, j < 7 ? '#e55529' : '#893041');
          dot(x, y, r, j < 5 ? '#932537' : j % 3 ? '#41172e' : '#31132b');
        }
        glow(200, 66, 32, '#ff711ae0');
        oval(200, 65, 10, 2, white);
      }
      ridge(134,cold ? '#244467' : '#49152a',cold ? ice : undefined);
      if (cold) {
        // Broken glacial plates with bright facets, dark clefts and snow caps.
        for (let j = 0; j < 26; j++) {
          const x = 18 + j * 14, h = round(14 + rand(j + 22) * 32 + abs(x - 210) / 8);
          const lean = (rand(j) - .5) * 22;
          for (let k = 0; k < h; k++) {
            const w = 1 + Math.min(k * .66, h * .24);
            const left = x + lean * (1 - k/h) - w;
            const face = w * (.7 + .13 * sin(k * .12 + x));
            box(left,148 - h + k,2*w,1,k < h * .28 ? '#689fc8' : '#28457b');
            box(left,148 - h + k,face,1,k < h * .46 ? '#aef8ff' : '#519dcb');
            box(left + face,148 - h + k,w * .44,1,k < h * .32 ? white : '#66c8e3');
            const vein = field((left + k * .35) / 8, k / 16);
            if (vein > .56) box(left,148 - h + k,face,1,vein > .68 ? ice : '#7bcaec');
            if (k > h * .65) box(left,148 - h + k,2*w,1,'#0c366960');
          }
        }
        dust('#dcffffbc', 110);
      }
      ridge(151,cold ? '#102543' : '#160d20');
      ledges(c, seed, cold ? 'ice' : art === 'eruption' ? 'ash' : 'violet', 149, art === 'extinction' ? 239 : 200);
      break;
    }
    default: {
      const missing: never = art;
      throw new Error('Unknown illustration: ' + missing);
    }
  }

  // Keep the expensive terrain and sky rasterized while the foreground evolves.
  const background = snapshot();
  const snow = art === 'ice' || art === 'frost';
  const fire = ['eruption', 'greenhouse', 'heat', 'drought', 'expansion'].includes(art);
  const wind = art === 'escape' || art === 'storm' || art === 'dilute';

  return (time: number) => {
    c.clearRect(0, 0, 400, 180);
    c.drawImage(background, 0, 0);
    c.save();
    if (art === 'fragments') {
      // Four chains lose their middle bond in sequence, then drift apart.
      for (let i = 0; i < 4; i++) {
        const t = max(0, time - .35 - i * .29);
        const split = 1 - Math.exp(-1.9 * t);
        const x = 119 + i % 2 * 160, y = 52 + Math.floor(i / 2) * 74;
        const dx = 8 + split * (33 + 4 * sin(time + i));
        const dy = split * (12 * sin(i * 5 + 1) + 4 * cos(time));
        if (!t) line(x - dx, y, x + dx, y, '#b0b3c9', 3);
        else if (t < .6) glow(x, y, 24 * (1 - t/.6), '#ffcd74aa');
        for (const side of [-1, 1]) {
          const tilt = .4 + split * sin(i + side * time * .65);
          chain(x + side * dx, y + side * dy, 3, side < 0 ? Math.PI + tilt : tilt, 6, coral);
        }
      }
    } else if (art === 'radiation' || art === 'nova') {
      const nova = art === 'nova';
      const x = nova ? 200 : 205, y = nova ? 91 : 71;
      const pulse = Math.exp(-((time % 4 - 1.1) ** 2) * 3);
      glow(x, y, 65 + 85 * pulse, nova ? '#9addff94' : '#ffc7ef88');
      for (let i = 0; i < 58; i++) {
        const a = i * 2.4 + time * .035;
        const phase = (rand(i) + time * .48) % 1;
        const r = (nova ? 10 : 41) + phase * (70 + 42 * pulse);
        if (!nova && y + r * sin(a) > 85) continue;
        c.globalAlpha = sin(phase * Math.PI) * (.45 + .55 * pulse);
        const end = r + 4 + 14 * pulse;
        line(x + r*cos(a), y + r*sin(a), x + end*cos(a), y + end*sin(a), white);
      }
    } else {
      for (let i = 0; i < 68; i++) {
        const phase = (rand(i) + time * (.06 + rand(i+90) * .15)) % 1;
        const x = wind ? 400 * phase : 400 * rand(i+200) + sin(time+i) * 6;
        const y = wind ? rand(i+300) * 180 + sin(time+i)*9 : 180 * (snow ? phase : 1-phase);
        c.globalAlpha = sin(phase * Math.PI) * .8;
        const size = i % 5 ? 1 : 2;
        box(x, y, wind ? 7 : size, size, fire ? gold : snow ? white : ice);
      }
    }
    c.restore();
  };
}
