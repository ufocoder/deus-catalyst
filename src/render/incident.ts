import type { CityPlan } from '../game/settlements';
import { hash } from './noise';
import { hazard } from '../crises';
import type { World } from '../world';
import type { Incident } from '../society';
import { pixelBrush } from './specimen';
import { scenery } from './scenery';

export function drawIncident(c: CanvasRenderingContext2D, w: World, event: Incident, t: number, site: CityPlan['site']) {
  const disaster = event === 'disaster' ? hazard(w, site) : undefined;
  const { box, dot, oval } = pixelBrush(c);
  const { sin, cos } = Math;
  const shadow = c.createLinearGradient(0, 45, 0, 175);
  shadow.addColorStop(0, '#13092024');
  shadow.addColorStop(1, event === 'blackout' ? '#03051ded' : '#13092085');
  c.fillStyle = shadow;
  c.fillRect(0, 0, 320, 260);
  if (event === 'shortage') {
    // Empty loading racks in front of the dimmed city, one last delivery.
    for (const x of [67, 144, 221]) {
      box(x, 176, 38, 29, '#101629');
      for (let row = 0; row < 3; row++) {
        const y = 178 + row * 9;
        box(x, y + 6, 38, 2, '#547481');
        if (row === 2) {
          box(x + 2, y, 9, 6, '#bb6531');
          box(x + 2, y, 9, 1, '#ffc675');
        }
      }
      box(x + 16, 173, 5, 2, sin(t * 3) > 0 ? '#ffad61' : '#934938');
    }
    const cargo = 45 + (t * 29) % 222;
    box(cargo, 207, 16, 5, '#689486');
    box(cargo + 3, 202, 9, 5, '#ef9943');
    box(cargo + 14, 207, 2, 2, '#c2ffff');
  } else if (event === 'war' && site === 'water') {
    // Breached domes vent bubbles. Short arcs pick out broken seams.
    for (const x of [70, 160, 251]) {
      const power = Math.max(0, sin(t * 3 + x)) ** 6;
      const glow = c.createRadialGradient(x, 166, 0, x, 166, 54);
      glow.addColorStop(0, 'rgba(95,235,255,' + (.18 + .55 * power) + ')');
      glow.addColorStop(1, '#09558400');
      c.fillStyle = glow;
      c.fillRect(x - 54, 112, 108, 108);
      for (let j = -21; j <= 21; j++) {
        const y = 188 - Math.sqrt(441 - j * j);
        if (Math.abs(j) > 4) {
          box(x + j, y, 1, 190 - y, '#052444a8');
          box(x + j, y, 1, 2, '#60b2ce');
        }
        const arc = 167 + j * 1.2 + 3 * sin(j * .76) + hash(j, x) * 4;
        box(x + j, arc, 1, 4, '#071126');
        if (power > .23) box(x + j, arc, 1, 2, '#aaffff');
      }
      for (let i = 0; i < 49; i++) {
        const q = (t * (.24 + hash(i, x) * .28) + hash(x, i)) % 1;
        const u = x + sin(i + q * 9) * (3 + 17 * q), y = 166 - 117 * q;
        const r = 1 + 2 * hash(i, 2);
        oval(u, y, r, r, '#4bc4e570');
        box(u - 1, y - r, 1, 1, '#deffff');
      }
    }
  } else if (event === 'war' && site === 'air') {
    // Torn moorings sway below the platforms, shedding sparks into the wind.
    const { halo } = scenery(c, w.terrainSeed);
    for (const x of [68, 153, 246]) {
      const sway = 8 * sin(2 * t + x);
      const end = 188 + 8 * sin(t + x);
      for (let y = 139; y < end; y++) {
        const u = (y - 139) / (end - 139);
        const strand = x + sway * u * u + 3 * sin(u * 5 + t);
        box(strand, y, 3, 1, '#11152c');
        box(strand, y, 1, 1, y % 5 ? '#685478' : '#f2815a');
      }
      const tip = x + sway + 3 * sin(5 + t);
      halo(tip, end, 19 + 7 * sin(t * 11 + x), '#ff673cc0');
      dot(tip, end, 2, '#fff0bd');
      for (let i = 0; i < 42; i++) {
        const u = (t * .84 + hash(i, x)) % 1;
        const dx = (hash(i, 2) - .5) * 67;
        const y = end + 74 * u * u - 31 * u * hash(i, 1);
        box(tip + u * dx + 36 * u * u, y, 1 + u * 3, 1, u < .3 ? '#ffefa6' : '#fc7549');
      }
    }
  } else if (event === 'war') {
    for (const x of [37, 98, 165, 251, 280]) {
      for (let i = 12; i >= 0; i--)
        dot(x + i * 2 + sin(t + i) * 4, 174 - i * 9, 8 + i, i % 2 ? '#241625cc' : '#402535ca');
      for (let j = -13; j <= 13; j++) {
        const h = (1 - Math.abs(j) / 14) * (35 + 19 * sin(j * 13 + t * 6));
        box(x + j, 199 - h, 1, h, '#fa5033');
        box(x + j, 199 - h * 0.52, 1, h * 0.52, '#ffb642');
        box(x + j + sin(t + j) * 8, 190 - ((j * 19 + 300 + t * 19) % 72), 1, 2, '#ff8c51');
      }
    }
  } else if (disaster === 'meteor' && site === 'water') {
    // The impact is above the frame. Curved pressure fronts descend through the city.
    const light = c.createRadialGradient(184, -12, 4, 184, -12, 148);
    light.addColorStop(0, '#eaffffea');
    light.addColorStop(.38, '#7ce9ff77');
    light.addColorStop(1, '#2479cf00');
    c.fillStyle = light;
    c.fillRect(0, 0, 320, 150);
    c.save();
    for (let i = 0; i < 2; i++) {
      const phase = (t / 4 + .32 + i / 2) % 1;
      const radius = 72 + 236 * phase;
      c.globalAlpha = Math.sin(Math.PI * phase);
      for (let x = 0; x < 320; x++) {
        const d = radius * radius - (x - 184) ** 2;
        if (d < 3600) continue;
        const y = Math.round(Math.sqrt(d) - 60);
        box(x, y - 16, 1, 16, '#6dd9ef35');
        box(x, y - 5, 1, 5, '#76e2faa0');
        box(x, y, 1, 2, '#c6ffff');
        box(x, y + 3, 1, 2, '#269ad9');
      }
    }
    c.restore();
    for (let i = 0; i < 68; i++) {
      const x = hash(i, 41) * 320;
      const rise = (hash(i, 73) + t * .18) % 1;
      const y = 229 - rise * (28 + hash(i, 57) * 53);
      oval(x + 7 * sin(i + t), y, 12, 6, '#77adbd22');
      box(x + 9 * sin(i + t), y, 2, 1, '#a2deed99');
    }
    for (let i = 0; i < 38; i++) {
      const y = 211 - (i * 43 + t * (19 + i % 9)) % 205;
      const x = [74, 140, 228][i % 3] + 9 * sin(i * 5 + y * .06) + i % 8;
      const r = i % 3 === 1 ? 2 : 1;
      dot(x, y, r, '#99ecffaf');
      box(x, y - r, 1, 1, '#efffff');
    }
  } else if (disaster === 'meteor') {
    const x = 134 - 12 * sin(t),
      y = 106 + 9 * sin(t);
    const glow = c.createRadialGradient(x, y, 5, x, y, 76);
    glow.addColorStop(0, '#ffb14ae6');
    glow.addColorStop(1, '#ff412400');
    c.fillStyle = glow;
    c.fillRect(x - 76, y - 76, 152, 152);
    for (let i = 122; i >= 0; i--) {
      const r = 16 - i * 0.12;
      const v = y - i * 0.7 + sin(i * 0.18 + t * 5) * 1.5;
      box(x + i, v - r, 1, 2 * r, '#ff4124ad');
      box(x + i, v - r * 0.68, 1, 1.3 * r, '#ff962e');
      box(x + i, v - r * 0.3, 1, 0.6 * r, '#fff093');
    }
    for (let i = 0; i < 58; i++) {
      const d = (i * 17 + t * 42) % 135;
      dot(x + d, y - d * 0.7 + sin(i * 79) * 25, 1 + (i % 2), '#ffc471');
    }
    dot(x, y, 15, '#fff8c1');
    dot(x + 2, y - 2, 12, '#ba4934');
    dot(x + 4, y - 4, 9, '#432135');
    dot(x - 3, y - 6, 3, '#762536');
    dot(x + 6, y + 3, 4, '#782832');
  } else if (disaster === 'eruption') {
    for (let i = 0; i < 23; i++) {
      const u = (i + t * 2) % 23;
      oval(96 + u * 1.6 + sin(i) * u, 95 - u * 4, 9 + u, 10 + u * 0.36, i % 2 ? '#502339ba' : '#321f36df');
    }
    for (let j = 0; j < 90; j++) {
      const r = 13 + j * 0.9 + sin(j * 0.17) * 3;
      box(96 - r, 92 + j, 2 * r, 1, '#321a34');
      for (const d of [-0.7, -0.32, 0.5]) {
        const x = 96 + d * r + sin(j * 0.24 + d * 6) * 3;
        box(x, 92 + j, 6, 1, '#ce3733');
        box(x, 92 + j, 2, 1, '#ff9928');
      }
    }
    oval(96, 92, 14, 3, '#fff09a');
    for (let i = 0; i < 68; i++) {
      const k = (i * 0.39 + t * 0.52) % 1;
      dot(
        96 + sin(i * 4) * k * 85,
        90 - k * (1 - k) * (90 + i * 2) + k * 20,
        1 + (i % 2),
        i % 3 ? '#fe632c' : '#ffdd74',
      );
    }
  } else if (disaster === 'vortex') {
    for (let i = 0; i < 144; i++) {
      const x = 165 + 24 * sin(i * 0.028 + t),
        r = 9 + 96 * (1 - i / 144) ** 2;
      box(x - r, 45 + i, 2 * r, 1, '#382855bb');
      const u = sin(t * 3 + i * 0.3);
      box(x - r, 45 + i, r * (1 + u), 1, '#827badbc');
      box(x + r * u, 45 + i, 4, 1, '#c1ceef');
      box(x + r * cos(i * 10 + t * 3) * 1.45, 45 + i, 4, 1, '#ebc8ff');
    }
  } else if (disaster === 'slide' || disaster === 'fracture' || disaster === 'flood') {
    const rubble = disaster === 'slide';
    for (let i = 0; i < 170; i++) {
      const q = (hash(i, 7) + t * (.16 + .22 * hash(i, 8))) % 1;
      const x = (hash(i, 2) * 420 + q * 174) % 420 - 50;
      const y = 20 + 212 * q + 9 * sin(i + q * 7);
      const r = 2 + hash(i, 3) * 6;
      oval(x - r, y - r, r * 2, r * 1.6, rubble ? '#94818626' : '#59cfea24');
      if (rubble && i % 3) {
        const h = Math.ceil(r * (.46 + hash(i, 4) * .64));
        const lean = hash(i, 9) - .5;
        for (let j = -h; j <= h; j++) {
          const half = r * (1 - .6 * Math.abs(j / h)) + hash(i, j);
          const edge = x + lean * j - half;
          box(edge, y + j, half * 2, 1, '#24263f');
          box(edge, y + j, half * (1 - j / h), 1, j < -h * .52 ? '#937d8c' : '#51465f');
        }
      } else box(x, y, 2, 1, rubble ? '#b79ba8' : '#baffff');
    }
    if (disaster === 'fracture') {
      for (let j = 0; j < 142; j++) box(164 + sin(j * 0.14) * 9 + j * 0.35, 12 + j, 5, 1, '#bfffff');
      for (let j = 0; j < 22; j++)
        for (let k = 0; k < 15; k++)
          box(j * 17 + k * 0.4, ((j * 49 + t * 14) % 208) + k, 9 - k * 0.53, 1, '#96ddf5');
    }
  } else if (disaster === 'tsunami') {
    for (let x = 0; x < 320; x++) {
      const h =
        57 +
        12 * sin(x * 0.04 + t) +
        3 * cos(x * 0.34 + t) +
        Math.max(0, 113 - x * 0.62);
      box(x, 260 - h, 1, h, '#0c3d66dc');
      box(x, 260 - h, 1, 4 + sin(x * 21) * 3, '#9bdeef');
      box(x, 272 - h + sin(x * 0.15) * 3, 1, 2, '#357eb0');
    }
  } else if (event === 'storm' || event === 'disaster') {
    for (let i = 0; i < 320; i++) {
      const y = 55 + 22 * sin(i * 0.04 + t);
      box(i, y, 1, 15 + 12 * cos(i * 0.12 + t), '#8e78f37a');
      box(i, y, 1, 2, '#8bd6ef');
    }
    for (const x of [55, 243])
      for (let i = 0; i < 114; i++)
        box(x + 12 * sin(i * 0.084) + 4 * sin(i * 0.29) - i * 0.18, 34 + i, 2, 1, '#d7eaff');
  } else if (event === 'signal') {
    for (const x of [86, 234]) {
      box(x - 2, 103, 5, 94, '#080e20');
      dot(x, 103, 4, '#ff8368');
      for (let r = 14; r < 66; r += 13)
        for (let i = -48; i < 48; i++) {
          const a = i / 55;
          box(x + (x < 160 ? 1 : -1) * r * cos(a), 103 + r * sin(a), 2, 2, '#90dcff');
        }
    }
    for (let i = 0; i < 30; i++) {
      box(146 + i, 89 + i, 3, 3, '#ff7152');
      box(146 + i, 119 - i, 3, 3, '#ff7152');
    }
  } else if (event === 'grounded') {
    for (const x of [92, 203]) {
      box(x, 80, 7, 122, '#0b1120');
      for (let i = 0; i < 12; i++) box(x, 82 + i * 10, 7, 2, '#e6904b');
    }
    box(73, 75, 157, 6, '#0b1120');
    box(136, 81, 1, 37, '#e6904b');
    box(128, 117, 15, 4, '#e6904b');
    for (let x = 58; x < 264; x += 12) box(x, 191, 8, 6, '#ffad49');
  } else if (event === 'blackout') {
    const { halo } = scenery(c, w.terrainSeed);
    for (const [x, y] of [[38, 182], [121, 177], [210, 192], [280, 181]]) {
      if (sin(t * 3 + x) < -0.5) continue;
      halo(x, y, 13, '#ff713a88');
      dot(x, y, 1, '#ffd887');
    }
  } else {
    // Two convoys stop short of one another while the cities dispute supplies.
    const { halo } = scenery(c, w.terrainSeed);
    for (const dir of [-1, 1]) {
      const light = dir === 1 ? '#ffb358' : '#7efaff';
      const trim = dir === 1 ? '#c06447' : '#3c88bd';
      const advance = (1 - cos(t * 0.6)) * (event === 'council' ? 12 : 6);
      for (let i = 3; i >= 0; i--) {
        const x = 160 - dir * (58 + i * 22 - advance);
        const y = 96 + dir * 4 + [0, -22, 14, -8][i] + 2 * sin(t + i + dir);
        const scale = i ? 0.46 : 1;
        const tail = x - dir * 17 * scale;
        halo(tail, y, 19 * scale, light + '98');
        for (let j = 0; j < 17 * scale; j++) {
          const h = (1 - j / (17 * scale)) * 3 * scale;
          box(tail - j * dir, y - h, 1, 2 * h, light + '73');
        }
        oval(x - dir * 4 * scale, y - 4 * scale, 9 * scale, 5 * scale, '#10213d');
        oval(x - dir * scale, y - 5 * scale, 6 * scale, 3 * scale, trim);
        oval(x, y - 6 * scale, 5 * scale, scale, light);
        oval(x, y, 18 * scale, 6 * scale, '#08122d');
        oval(x, y - 2 * scale, 17 * scale, 4 * scale, '#284163');
        oval(x, y - 3 * scale, 15 * scale, 2 * scale, '#4f7090');
        box(x - 14 * scale, y - 4 * scale, 28 * scale, 1, light);
        for (let j = -2; j <= 2; j++) box(x + j * 5 * scale, y, scale * 2, 1, light);
        const nose = x + dir * 16 * scale;
        halo(nose, y, scale * (13 + 4 * sin(t * 2 + i)), light + 'af');
        dot(nose, y, i ? 0 : 1, '#fffde2');
      }
    }
  }
}
