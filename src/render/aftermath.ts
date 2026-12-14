import type { AftermathScene } from '../game/aftermath';
import { pixelBrush, tau } from './specimen';

const { sin, cos, abs, round, max } = Math;
const coral = '#ff714e', gold = '#ffcd74', ice = '#9decff', white = '#fff6db';

export function drawAftermath(c: CanvasRenderingContext2D, art: AftermathScene, seed: number) {
  const { dot, box, oval } = pixelBrush(c);
  const rand = (i: number) => {
    const n = sin(i * 173.7 + seed) * 6237;
    return n - Math.floor(n);
  };
  function line(x: number, y: number, u: number, v: number, color: string, w = 1) {
    const n = max(1, Math.ceil(max(abs(x - u), abs(y - v))));
    for (let i = 0; i <= n; i++) box(x + (u - x) * i / n, y + (v - y) * i / n, w, w, color);
  }
  function sky(top: string, middle: string, bottom: string) {
    const gradient = c.createLinearGradient(0, 0, 0, 180);
    gradient.addColorStop(0, top);
    gradient.addColorStop(0.58, middle);
    gradient.addColorStop(1, bottom);
    c.fillStyle = gradient;
    c.fillRect(0, 0, 400, 180);
  }
  function glow(x: number, y: number, radius: number, color: string) {
    const halo = c.createRadialGradient(x, y, 0, x, y, radius);
    halo.addColorStop(0, color);
    halo.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = halo;
    c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }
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
    dot(x, y, r + 1, '#091026');
    dot(x, y, r, color);
    oval(x + 1, y + r * 0.45, r * 0.78, r * 0.48, '#27164170');
    box(x - r * 0.5, y - r * 0.5, max(1, r / 2), max(1, r / 3), white);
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
    glow(x, y, r * 1.5, color + '42');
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
  function clouds(y: number, color: string, rim: string) {
    for (let i = 0; i < 27; i++) {
      const h = y + 9 * sin(i * 0.65 + y) + 10 * rand(i);
      const r = 9 + rand(i + y) * 15;
      oval(i * 16, h, r * 1.9, r, rim);
      oval(i * 16, h + 3, r * 1.9, r, color);
    }
  }
  function ridge(y: number, color: string, rim?: string) {
    for (let x = 0; x < 400; x++) {
      const h = y + sin(x * 0.057 + y) * 9 + cos(x * 0.143) * 4 + rand(x + y) * 4;
      box(x, h, 1, 90, color);
      if (rim) box(x, h, 1, 1 + rand(x) * 4, rim);
    }
  }

  sky('#030611', '#112847', '#040819');
  dust('#80ccff70');
  switch (art) {
    case 'heat':
      sky('#100922', '#691d34', '#e14d25');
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
      for (let i = 0; i < 8; i++) chain(70 + i % 4 * 72, 47 + 61 * Math.floor(i / 4) + i * 3, sin(i * 4) > 0 ? 2 : 3, 0.4 + sin(i), 6, coral);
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
    case 'climate':
      for (let y = 0; y < 180; y++) {
        const x = 202 + 37 * sin(y * 0.045) + 3 * sin(y * 0.4);
        box(0,y,x,1,'#6c2a43');
        for (let i = -22; i <= 22; i++) {
          box(x + i * 8 + sin(i) * 5,y,2,1,i < 0 ? '#ff8b6044' : '#50d8ff55');
        }
      }
      dust('#d5fff9a0');
      for (let i = 0; i < 7; i++) membrane(96 + i * 34,90 + sin(i) * 34,9,i < 3 ? gold : ice,0.5);
      break;
    case 'storm':
      sky('#100c29','#5e4382','#12203c');
      clouds(45,'#251d44','#856dcd');
      for (let i = 0; i < 125; i++) {
        const y = 32 + i, r = (130 - i) * 0.8;
        const x = 200 + 20 * sin(i * 0.04);
        box(x - r,y,r * 2,1,i % 8 ? '#24183f' : '#684e85');
        box(x + r * cos(i * 0.53),y,8,2,ice);
      }
      for (const x of [104,277])
        for (let y = 37; y < 138; y++) box(x + sin(y * 0.1) * 8 + 4 * sin(y * 0.38),y,2,1,white);
      clouds(159,'#211734','#8b6db6');
      break;
    case 'vapor':
    case 'frost': {
      const frozen = art === 'frost';
      sky('#090c22', frozen ? '#346d9b' : '#823454', frozen ? '#16244d' : '#ff8840');
      glow(200, 145, 135, frozen ? '#76eeff55' : '#ffb234ad');
      clouds(31, '#172040', frozen ? '#678bc0' : '#af6480');
      for (let i = 0; i < 13; i++) {
        const x = 68 + i * 22, y = 52 + i * 39 % 73;
        const r = i === 6 ? 16 : 4 + i % 4;
        if (frozen) {
          for (let j = 0; j < 6; j++) {
            const a = j * tau / 6;
            line(x, y, x + r * cos(a), y + r * sin(a), ice, 2);
            for (const b of [-1, 1]) line(x + r * 0.52 * cos(a), y + r * 0.52 * sin(a),
              x + r * 0.83 * cos(a + b * 0.4), y + r * 0.83 * sin(a + b * 0.4), white);
          }
        } else {
          for (let j = 0; j < r * 2; j++) box(x - j / 2, y - 2 * r + j, 1 + j, 1, '#53b5df');
          dot(x, y, r, '#53b5df');
          oval(x - r / 3, y - r / 3, r / 4, r / 2, white);
          for (let k = 0; k < 15; k++) dot(x + 9 * sin(k), y + r + k * 2, 1, gold);
        }
      }
      clouds(160, frozen ? '#152348' : '#9a3040', frozen ? ice : gold);
      break;
    }
    case 'escape':
      glow(83, 106, 98, '#ff762677');
      for (let i = 0; i < 185; i++) {
        const x = 150 + rand(i) * 195;
        const y = 110 - (x - 150) * 0.27 + sin(i) * (37 + (x - 150) * 0.1);
        line(x, y, x + rand(i + 8) * 56, y - 12, i % 5 ? '#5bcaff67' : '#ffe7b493');
      }
      dot(145, 100, 54, ice);
      dot(146, 101, 51, '#a74644');
      for (let i = -48; i <= 48; i++) {
        const r = Math.sqrt(48 ** 2 - i ** 2);
        box(147 - r, 100 + i, 2 * r, 1, i % 7 ? '#502342' : '#713147');
      }
      dot(154, 104, 45, '#130f29');
      break;
    case 'drought':
    case 'greenhouse':
      sky('#270e28','#f77838','#4d1930');
      glow(206, 79, 120, '#ffb62b');
      dot(206, 79, 31, '#fff0aa');
      if (art === 'greenhouse') {
        clouds(46, '#63213d', '#a64648');
        clouds(94, '#ba4140', '#ffbc57');
        ridge(122,'#812438',gold);
        for (let i = 0; i < 44; i++) oval(50 + i * 7, 115 + i % 10, 4, 17 + rand(i) * 26, '#ffd58723');
        ridge(146,'#330e29',coral);
      } else {
        ridge(105,'#a13835');
        box(0,115,400,65,'#bf5c38');
        for (let i = 0; i < 38; i++) {
          const x = 20 + rand(i) * 360, y = 116 + rand(i + 3) * 60;
          const r = 5 + (y - 115) / 2;
          for (let j = 0; j < 3; j++) {
            const a = j * tau / 3 + i;
            line(x,y,x + r * cos(a),y + r * 0.43 * sin(a),'#562333',r > 20 ? 2 : 1);
          }
        }
        ridge(168,'#41162b');
      }
      break;
    case 'deep':
    case 'famine': {
      const deep = art === 'deep';
      sky('#4cabc1', deep ? '#05142b' : '#23475b', '#06091c');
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
      break;
    }
    case 'nova':
    case 'expansion':
      if (art === 'nova') {
        burst(200,91,136,'#58bdff');
        oval(200,91,117,1,white);
        dot(200,91,23,white);
      } else {
        glow(200,100,174,'#ff4325');
        ['#a7202b','#ef3523','#ff5521','#ff772b','#ff9d38','#ffd677'].forEach((color,i) =>
          dot(200,116,95 - i * 3,color));
      }
      ridge(136,'#080919',art === 'nova' ? ice : coral);
      break;
    case 'impact':
    case 'eruption':
    case 'radiation':
    case 'ice':
    case 'extinction': {
      const cold = art === 'ice';
      sky('#030612',cold ? '#265784' : art === 'radiation' ? '#703486' : '#983741',cold ? ice : gold);
      dust('#ffecd880');
      if (art === 'impact') {
        for (let i = 0; i < 95; i++) line(180,116 + i / 5,320 + i % 3,12 + rand(i) * 14,'#ff8b353e');
        burst(180,120,65,'#ff8432');
      } else if (art === 'radiation') {
        burst(205,71,107,'#ffa6ff');
        dot(205,71,34,white); dot(209,74,31,'#64308f');
      } else if (art !== 'eruption') {
        dot(245,86,39,cold ? ice : gold);
        dot(249,89,37,'#251732');
      }
      ridge(109,cold ? '#487698' : '#772439',cold ? ice : undefined);
      if (art === 'eruption') {
        for (let j = 0; j < 76; j++) {
          box(189 - j,65 + j,22 + j * 2,1,'#23122a');
          box(196 - j * 0.56 + sin(j * 0.26) * 4,65 + j,5,1,gold);
        }
        burst(200,64,43,'#ff6129');
        for (let j = 0; j < 18; j++) dot(200 + j * 2 + sin(j) * 6,57 - j * 4,7 + j,'#32162a');
      }
      ridge(134,cold ? '#244467' : '#49152a',cold ? ice : undefined);
      if (cold) {
        for (let j = 0; j < 50; j++) {
          const x = 45 + rand(j) * 316, h = round(12 + rand(j + 22) * 53);
          for (let k = 0; k < h; k++) box(x - k / 8,145 - h + k,1 + k / 4,1,k % 4 ? '#88cee5' : ice);
        }
      }
      ridge(151,cold ? '#102543' : '#160d20');
      break;
    }
    default: {
      const missing: never = art;
      throw new Error('Unknown illustration: ' + missing);
    }
  }
}
