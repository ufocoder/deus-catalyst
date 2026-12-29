import { creatureForm } from '../../morphology';
import { msg } from '../../locales';
import { feedingLesson } from '../../game/feedingLesson';
import { drawCreature } from '../creature';
import { silhouette } from '../habitat';
import type { SpecimenState } from '../specimen';
import { layer } from './landscape';
import { filmStage } from './stage';

const { sin, cos, PI, round } = Math;

export function imitationFilm(output: CanvasRenderingContext2D, p: SpecimenState) {
  const { c, rotate, start, finish, smooth, alpha, oval, line, glow, pixel, rand, mix, look, land } = filmStage(output, p);
  const method = feedingLesson(p.home, p.biology);
  const form = creatureForm(p.home, p.biology);
  const facing = [msg.forms.webbedOctopus, msg.forms.fanWing, msg.forms.deepSinger, msg.forms.glider].includes(form) ? -1 : 1;
  const sprite = layer(180, 180);
  const actor = { ...p, solitary: true };

  function sail(
    t: number,
    u: number,
    young: boolean,
    sign: number,
    x: number,
    y: number,
    a: number,
    burst: number,
  ) {
    rotate(x, y, sign * (0.08 * sin(t * 2) + 0.18 * burst), () => {
      for (let i = -9; i <= 9; i++) {
        const k = i / 9,
          d = k * 1.14 + 0.15 * sin(t * 3 + i * 0.06) + sign * burst * 0.28;
        const span = (i % 2 ? 34 : 41) + 3 * sin(i * 0.88 + t * 2);
        const sx = span * sin(d),
          sy = -span * cos(d) - 6;
        line(0, -5, sx * 0.58, sy * 0.5, '#ffb18e95');
        line(sx * 0.58, sy * 0.5, sx, sy, '#ffe8cd99');
        line(sx * 0.72, sy * 0.74, sx, sy, '#fffada99', 2);
        pixel(sx, sy, '#fff9e6');
      }
      glow(0, -3, 26, '#ffbd5555');
      for (const d of [-1, 1]) {
        for (let i = 0; i < 26; i++) {
          const v = i / 26,
            b = sin(v * PI) ** 0.7;
          const dx = d * (v * 27 + 2),
            dy = 5 - 11 * v + v * v * 8 + 5 * sin(t * 4) * v;
          line(dx, dy - b * 5, dx, dy + b * 3, i % 6 ? '#af8dde99' : '#f1bfdcc0');
          pixel(dx, dy - b * 5, '#ffe1bb');
        }
      }
      for (const s of [-1, 1]) {
        rotate(0, -9, -s * a * 1.45, () => {
          for (let j = 0; j <= 24; j++) {
            const w = 12 * sin((j * PI) / 24) ** 0.75;
            line(0, j, s * w, j, '#391d4a', 2);
            line(s, j, s * w * 0.86, j, '#a34160');
            line(s * 2, j, s * w * 0.51, j, '#de654d');
            pixel(s * w * 0.73, j, '#ffb17a');
            pixel(s * w, j, '#ffc399');
            if (j % 5 === 1) line(s * 3, j, s * w * 0.8, j - 3, '#ff9569');
          }
        });
      }
      oval(0, -9, 3, 2, '#fcaf55');
    });
    const out = smooth(1.58, 2.38, u);
    if (!young && a > 0.03) {
      const px = x - sign * (out * 43 - 5 * sin(PI * out)),
        py = y + 2 + out * 6 + 19 * sin(PI * out);
      alpha(smooth(0.03, 0.4, a), () => {
        glow(px, py, 22, '#ff9c23df');
        oval(px, py, 5, 7, '#eb6629');
        oval(px, py - 1, 4, 5, '#ffbd40');
        oval(px - 1, py - 3, 2, 2, '#fff8bc');
        for (let i = 0; i < 9; i++) {
          const v = smooth(1.65 + i * 0.04, 2.75 + i * 0.045, u);
          if (v && v < 1) pixel(x + sin(i * 4) * v * 32, y + 4 + v * (13 + rand(i) * 30), '#fffabd');
        }
      });
    }
  }
  function reef(x: number, y: number) {
    for (let j = 0; j < 93; j++) {
      const w = 24 + Math.sqrt(j) * 3 + sin(j * 0.32) * 1.8;
      line(x - w, y + j, x + w, y + j, '#06172e');
      line(x - w + 1, y + j, x - w * 0.42, y + j, j % 6 ? '#143454' : '#1c5162');
      for (let i = 0; i < 9; i++) {
        const k = x + sin(i * 3.4 + 0.12 * j) * w * 0.88;
        pixel(k, y + j, rand(j + i) > 0.75 ? '#27647a' : '#0e2b46');
      }
    }
    oval(x, y + 1, 25, 5, '#287890');
    oval(x, y, 21, 4, '#0e2b46');
    for (let i = 0; i < 9; i++) {
      const sx = x + (i % 2 ? 1 : -1) * (20 + rand(i) * 12);
      const h = 7 + rand(45 + i) * 19;
      for (let j = 0; j < h; j++)
        oval(sx + 2 * sin(j * 0.26 + i), y + 9 - j, 1, 1, i % 2 ? '#378d86' : '#256071');
      oval(sx + 2 * sin((h - 1) * 0.26 + i), y + 9 - h, 1, 1, '#93e7ae');
    }
  }
  function shell(x: number, y: number, dir: number, angle: number) {
    oval(x, y + 4, 18, 5, '#421e44');
    oval(x, y + 2, 18, 4, '#bd5072');
    oval(x, y, 17, 3, '#ffab82');
    for (const i of [-1, 0, 1]) {
      oval(x + i * 6, y - 3, 4, i ? 3 : 5, '#e46435');
      oval(x + i * 6, y - 4, 3, i ? 2 : 4, '#ffc752');
      oval(x + i * 6 - 1, y - 6, 1, 1, '#fff5b7');
    }
    glow(x, y - 5, 24, '#ffb0208c');
    rotate(x + dir * 18, y, angle, () => {
      for (let i = 0; i <= 36; i++) {
        const h = Math.pow(sin((PI * i) / 36), 0.65) * 14;
        line(-i, 0, -i, -h, '#572049', 2);
        line(-i, -1, -i, -h * 0.83, '#b04b6e');
        line(-i, -2, -i, -h * 0.42, '#e46962');
        if (i % 5 === 0) line(-i, -1, -(i * 0.72 + 4), -h * 0.87, '#ffb16b');
        pixel(-i, -h, '#ffbe91');
      }
      line(-36, 0, 0, 0, '#ffdb93', 2);
    }, dir);
  }

  function fruit(x: number, y: number, r: number, open: number) {
    glow(x, y, r * 2.7, '#ffb03996');
    oval(x, y, r * 0.72, r * 0.78, '#ef8a31');
    oval(x - 1, y - 2, r * 0.46, r * 0.51, '#ffdd68');
    oval(x - r * 0.2, y - r * 0.4, 2, 2, '#fffdd2');
    for (const s of [-1, 1]) {
      rotate(x, y + r, s * open * 1.04, () => {
        for (let i = 0; i <= 2 * r; i++) {
          const span = r * sin((i * PI) / (2 * r)) ** 0.62;
          const seam = i % 7 < 3 ? 0 : 1;
          line(0, -i, s * span, -i, '#491e39');
          line(s * seam, -i, s * span * 0.85, -i, '#b84439');
          line(s * 2, -i, s * span * 0.56, -i, '#e87739');
          pixel(s * span * 0.53, -i, '#ffbd67');
          if (i % 5 === 1) pixel(s * span * 0.75, -i, '#ffd688');
        }
      });
    }
  }

  function ledge(x: number, y: number) {
    for (let i = 0; i < 184 - y; i++) {
      const w = 17 + 0.25 * i + sin(i * 0.33);
      line(x - w, y + i, x + w, y + i, '#28162b');
      line(x - w + 1, y + i, x + w * 0.29, y + i, i % 7 ? '#713c48' : '#482636');
      line(x - w + 1, y + i, x - w * 0.62, y + i, '#a85244');
    }
    oval(x, y, 18, 3, '#ea945f');
    oval(x + 2, y, 13, 2, '#683449');
  }

  function show(x: number, y: number, scale: number, sign: number, angle = 0) {
    c.save();
    c.translate(round(x), round(y));
    c.scale(facing * sign * scale, scale);
    c.rotate(angle);
    c.drawImage(sprite.canvas, -90, -90);
    c.restore();
  }

  function pose(time: number, grip?: number, reach?: SpecimenState['reach'], walking = false) {
    sprite.clearRect(0, 0, 180, 180);
    drawCreature(sprite, { ...actor, grip, reach, walking }, time);
  }

  function groundLesson(
    t: number,
    u: number,
    young: boolean,
    sign: number,
    size: number,
    lean: number,
    open: number,
  ) {
    const stone = method === 'stone',
      peck = method === 'peck',
      bite = method === 'bite';
    const impact = smooth(1.07, 1.39, u) - smooth(1.45, 2, u);
    const grip = peck || bite ? lean * (0.5 + 0.5 * cos((u - 1.42) * 13)) : impact;
    const lift = smooth(0.3, 1.05, u) - smooth(1.05, 1.39, u);
    const handX = 42 - 8 * lift,
      handY = 6 - 38 * lift + 12 * impact;
    const time = t + (young ? 1 : 0);
    pose(time, grip, stone ? { x: 90 + handX, y: 90 + handY } : undefined, !stone && lean > 0 && lean < 1);
    const edge = silhouette(sprite);
    const y = 183 - size * (edge.bottom - 90);
    const clawhorn = form === msg.forms.armoured;
    const x = young ? 260 : clawhorn ? 180 : 148;
    // Place the fruit between the tips of the raised pincer.
    const jawScale = actor.biology[24] === 0 ? 0.85 : 1;
    const distance = clawhorn ? 45 * jawScale : stone ? 42 : peck ? 49 : bite ? 0 : edge.x - 90;
    const push = method === 'nudge' ? smooth(0.95, 1.45, u) * 16 : 0;
    const cx =
      x - sign * (distance * size + (1 - lean) * (stone ? 0 : 26) + (method === 'nudge' ? 12 - push : 0));
    oval(cx, 183, 36 * size, 4, '#0e07189c');
    if (stone) {
      const fy = Math.min(172, 200 - 44 * size);
      ledge(x, fy + 10);
      fruit(x, fy, 10, open);
      show(cx, y, size, sign);
      const sx = cx + sign * size * handX,
        sy = y + size * handY;
      oval(sx, sy, 10, 8, '#191933');
      oval(sx, sy - 1, 9, 6, '#67617d');
      oval(sx - 2, sy - 3, 6, 3, '#a097a9');
      line(sx - 6, sy - 4, sx, sy - 6, '#ffdbab');
    } else if (peck || bite) {
      const fy = clawhorn ? y - 38 * jawScale * size : peck ? y - 56 * size : Math.min(172, 193 - 54 * size);
      for (let i = 0; i < 184 - fy; i++) {
        const sx = x + sign * 10 * sin(i * 0.055);
        oval(sx, fy + i, 2, 1, '#214339');
        pixel(sx - 1, fy + i, '#95c573');
        if (i % 18 === 12)
          for (let k = 0; k < 14; k++)
            oval(sx + sign * k, fy + i - k * 0.48, 1, sin((k * PI) / 14) * 3, '#75a54f');
      }
      show(cx, y, size, sign);
      fruit(x, fy, 10, open);
    } else {
      const fx = x + push * sign;
      show(cx, y, size, sign);
      for (let j = 0; j < 20; j++)
        line(x + sign * (38 - j * 0.54), 183 - j, x + sign * 44, 183 - j, '#583747');
      line(x + sign * 38, 183, x + sign * 27, 164, '#ffbd93', 2);
      fruit(fx, 171, 12, open);
    }
  }

  // Food moves into the actual moving feeding zone. The juvenile loses its catch.
  function gather(t: number, u: number, young: boolean, sign: number, size: number, lean: number) {
    const filter = method === 'filter',
      net = method === 'net',
      tendrils = method === 'tendrils';
    const close = smooth(1.05, 1.95, u) - smooth(2.23, 2.95, u);
    const take = smooth(1.36, 2.5, u);
    const time = t + (young ? 1 : 0);
    pose(time, close, undefined, land && !net && lean > 0 && lean < 1);
    const x = (young ? 305 : 88) + sign * lean * (net && land ? 0 : tendrils ? 47 : 22);
    const y = land
      ? 183 - (silhouette(sprite).bottom - 90) * size
      : (tendrils ? 98 : 122) + 4 * sin(t * 1.6 + sign) + lean * (tendrils ? 12 : 0);
    const turn = land ? 0 : method === 'current' ? 0.84 * lean : method === 'rays' ? 0.34 * lean : 0;
    if (land) oval(x, 183, 34 * size, 4, '#0e07189c');
    show(x, y, size, sign, turn);
    const drift = land ? 0 : round(sin(time * 1.5) * (look.env === 'air' ? 6 : 2)) * size;
    const cy = y + drift;
    const [ink, , skin, light, tip] = look.colors;
    const miss = young ? take : 0;
    if (net || filter || method === 'current') {
      const spread = net ? 14 + 16 * lean : filter ? 18 - 12 * lean : 20;
      const base = net ? 30 : filter ? 51 : 18;
      const edge = (v: number) => x + sign * size * (base + (net ? 11 * (1 - v * v) * lean : 0));
      const row = (v: number) => cy + size * (spread * v + (filter ? 10 : net ? -12 : 0));
      if (net) {
        for (const side of [-1, 1]) {
          line(x, cy, edge(side), row(side), ink, 3);
          line(x, cy, edge(side), row(side), skin, 2);
          oval(edge(side), row(side), 2, 2, tip);
        }
        for (let i = 0; i < 33; i++) {
          const v = i / 16 - 1;
          line(edge(v), row(v), edge(v + 0.0625), row(v + 0.0625), light);
          if (i % 4 === 0) line(edge(v), row(v), x + sign * 12 * size, cy + v * 11 * size, '#a4eaff9b');
        }
      }
      for (let i = 0; i < 16; i++) {
        const v = rand(i + 8) * 2 - 1;
        const f = smooth(0.04 + i * 0.054, 1.23 + i * 0.058, u);
        const swallow = smooth(1.3 + i * 0.06, 2.35 + i * 0.05, u);
        const px =
          mix(
            (young ? 237 : 164) + 35 * (rand(i + 28) - 0.5) + 5 * sin(i + t),
            edge(v) + (net ? 0 : (rand(i + 53) - 0.5) * size * 24),
            f,
          ) -
          sign * size * swallow * (young ? -35 : filter ? 18 : net ? 22 : 14);
        const py = mix(y + v * 39 + 5 * sin(t * 2 + i), row(v), f) + miss * 22;
        alpha(young ? 1 - 0.6 * swallow : 1 - swallow ** 3, () => {
          glow(px, py, 8, '#ffb330a0');
          oval(px, py, i % 3 ? 1 : 2, 2, '#ee923b');
          pixel(px, py - 1, '#ffffb8');
        });
      }
      return;
    }
    const reach = smooth(0.12, 1.44, u);
    const px =
      mix(young ? 226 : 170, x + sign * size * (tendrils ? 0 : 39), reach) -
      sign * size * (tendrils ? 0 : 32) * take +
      sign * 58 * miss;
    const py =
      mix(tendrils ? 154 : cy - 13, cy + size * (tendrils ? 37 : 0), reach) -
      size * 26 * take * (tendrils ? 1 : 0) +
      miss * 19;
    const radius = (young ? 6 : 9) * (1 - (young ? 0 : take * 0.95));
    alpha(1 - (young ? 0 : take ** 3), () => {
      glow(px, py, radius * 2.7, '#ffae22b0');
      oval(px, py, radius, radius * 0.86, '#ab402c');
      oval(px - 1, py - 1, radius * 0.82, radius * 0.64, '#ffb340');
      oval(px - 2, py - 3, radius * 0.36, radius * 0.2, '#fff6aa');
    });
    // The soft edge folds around the food. Ray tips instead converge to a point.
    if (method === 'rays' || method === 'absorb') {
      const soft = method === 'absorb';
      const spread = (young ? 0.48 : 1) * close;
      if (!spread) return;
      for (const side of [-1, 1]) {
        const segments = soft ? 5 : 18;
        for (let i = 0; i <= segments; i++) {
          const f = i / segments;
          const dx = 14 + f * (soft ? 29 : 37) + sin(PI * f) * 6 - take * f * 19;
          const dy = side * (8 + 10 * sin(PI * f) + f * (11 - spread * 17));
          const ax = x + sign * size * dx,
            ay = cy + size * dy;
          const r = size * spread * (soft ? 10 + sin(PI * f) * 2 : 9 - 7 * f);
          oval(ax, ay, r + 1, r + 1, ink);
          oval(ax, ay, r, r, skin);
          oval(ax - 1, ay - r * 0.42, r * 0.65, r * 0.37, light);
          if (soft || i === segments) pixel(ax - 1, ay - r * 0.55, tip);
        }
      }
    }
  }

  return (t: number) => {
    start(t, 0.065 * smooth(0, 6, t));
    for (const young of [false, true]) {
      const sign = young ? -1 : 1,
        u = t - (young ? 3.05 : 0);
      const lean = smooth(0.15, 1.3, u) - smooth(2.22, 3.18, u);
      const burst = smooth(0.75, 1.36, u) - smooth(1.7, 2.1, u);
      const open = young ? 0.18 * burst * (0.65 + 0.35 * sin(11 * u)) : smooth(1.34, 2.06, u);
      const size = young ? 0.56 : 0.87;
      if (method === 'peck' || method === 'stone' || method === 'nudge' || method === 'bite') {
        groundLesson(t, u, young, sign, size, lean, open);
        continue;
      }
      if (method !== 'gust' && method !== 'shell') {
        gather(t, u, young, sign, size, lean);
        continue;
      }
      const air = method === 'gust';

      const x = (young ? 249 : 164) + sign * (air ? burst * 6 : 0);
      const y = air ? (young ? 146 : 130) + 4 * sin(t * 2 + sign) + burst * 6 : young ? 175 : 163;

      const startX = form === msg.forms.glider ? (young ? 318 : 94) : (young ? 327 : 77);
      const cx = startX + sign * lean * (air ? 13 : 24),
        cy = y - (air ? 21 : young ? 19 : 31) - (1 - lean) * 14 + 3 * sin(t * 2 + sign);
      let reach;
      if (air) {
        if (burst)
          alpha(burst * 0.84, () => {
            for (let i = 0; i < 9; i++) {
              const phase = (t * 2 + rand(i)) % 1;
              const px = cx + sign * (size * 33 + phase * 37),
                py = y - 2 + (i - 4) * 4 + 4 * sin(phase * PI);
              line(px, py, px + sign * 7, py + sin(phase * PI * 2) * 2, '#ffe7be8a');
              pixel(px + sign * 7, py, '#fff8bc');
            }
          });
        sail(t, u, young, sign, x, y, open, burst);
      } else {
        reef(x, y + 6);
        const angle = 1.21 * open;
        shell(x, y, sign, angle);
        const grip = smooth(0.42, 1.31, u) - smooth(2.13, 3.06, u);
        reach = {
          x: mix(cx + sign * size * 55, x + sign * (18 - 36 * cos(angle)), grip),
          y: mix(cy + size * (24 + 5 * sin(t * 4)), y - 36 * sin(angle), grip),
        };
        if (open) alpha(open, () => glow(x, y - 5, 16, '#ffb34172'));
      }
      const target = reach ? c.getTransform().transformPoint(reach) : undefined;
      c.save();
      c.translate(cx, cy);
      c.scale(size * sign * facing, size);
      c.translate(-90, -90);

      drawCreature(
        c,
        { ...actor, reach: target, walking: land && lean > 0 && lean < 1 },
        t + (young ? 1 : 0) + (air ? 1.08 * smooth(0.65, 2.2, u) : 0),
      );
      c.restore();
    }
    finish(t);
  };
}
