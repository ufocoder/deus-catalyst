import { msg } from '../../locales/index.ts';
import { signalOf, type Signal } from '../../game/culture.ts';
import type { Film, MindFilm } from '../../game/films.ts';
import { foragingMethod, type Mind } from '../../game/mind.ts';
import type { SpecimenState } from '../specimen';
import { filmCreature } from './filmCreature';
import { filmStage } from './stage';

const { sin, cos, PI } = Math;
const copy = msg.mindLife;

export function learningCaption(scene: Film, m: Mind) {
  const cue = signalOf(m);
  const channel = cue && msg.culture.signals[cue].name;
  switch (scene) {
    case 'alarm-call': return [channel, copy.alarmNote].filter(Boolean).join(' · ');
    case 'foraging': {
      const key = foragingMethod(m.path, m.habitat!);
      const species = key === 'mesh' || key === 'pod' || key === 'cocoon' ? msg.habitat[key] : msg.mind.paths[key];
      return m.choices[5] === 1 ? copy.foodNote : species.usedTool;
    }
    case 'signs': return [copy.past, copy.order, copy.place][m.choices[13]];
    case 'passing-on': return [copy.specialistFilm, copy.archiveFilm, copy.practiceFilm][m.choices[18]];
  }
}

export function learningFilm(output: CanvasRenderingContext2D, specimen: SpecimenState, scene: MindFilm, mind: Mind) {
  const p = { ...specimen, kind: 'creature' as const, stage: 10, phase: 4 };
  const { c, start, finish, land, smooth, glow, oval, line, mix, alpha, rand, pixel } = filmStage(output, p);
  const draw = filmCreature(c, p);
  const method = foragingMethod(mind.path, mind.habitat!);
  const channel = signalOf(mind);
  const floor = land ? 184 : 139;
  const row = floor - (land ? 26 : 2);
  const gold = '#ffcb68', mint = '#85ffe1', dark = '#251936';

  const heads = new Map<number, { x: number; y: number }>();
  function member(t: number, x: number, size: number, left: boolean, lean = 0, height = 0) {
    heads.set(x, draw(t, x, floor - height + (land ? 0 : 4 * sin(t * 2 + size * 9)), size, land ? 0 : lean, land, left));
  }
  function food(x: number, y: number) {
    glow(x, y, 13, '#ffb5368f');
    oval(x, y, 5, 5, dark);
    oval(x, y, 4, 4, '#e47839');
    oval(x - 1, y - 1, 3, 3, gold);
    pixel(x - 2, y - 2, '#fffac8');
  }

  // Signals are schematic. Electrical fields stay local and contact impulses
  // follow a physical connection. Colour changes stay on the sender.
  function send(key: Signal, x: number, u: number, y: number, q: number, col: string) {
    if (q < 0 || q >= 1) return;
    const from = heads.get(x), to = heads.get(u);
    if (from && to && key !== 'link') {
      x = from.x;
      u = to.x;
      y = from.y;
    }
    const endY = key === 'link' ? y : to?.y ?? y;
    const gain = sin(PI * q);
    const pulse = .5 + .5 * cos(q * PI * 6);
    alpha(gain, () => {
      if (key === 'link') {
        line(x, y, u, y + 3, '#4d897d', 4);
        line(x, y, u, y + 3, '#8dc7ac');
        glow(mix(x, u, q), y, 12, col + 'c0');
        oval(mix(x, u, q), y, 3, 3, col);
      } else if (key === 'chemical') {
        for (let i = 0; i < 54; i++) {
          const f = q * (.48 + rand(i) * .63);
          oval(mix(x, u, f), mix(y, endY, f) + 7 * sin(i + 8 * f) + (rand(i + 9) - .5) * 24, 1, 1, col);
        }
      } else if (key === 'light') {
        glow(x, y, 25 + pulse * 55, col + 'cf');
        oval(x, y, 2 + pulse * 5, 2 + pulse * 5, '#fffbd6');
      } else if (key === 'color') {
        for (let i = -2; i <= 2; i++) line(x - 9, y + i * 4, x + 8, y + i * 4 - 2, i % 2 ? dark : col, 2);
      } else if (key === 'electric') {
        for (const sign of [-1, 1]) for (let i = 0; i < 46; i++)
          pixel(x - 22 + i, y + sign * (5 + 13 * sin(i * PI / 46)) + 2 * sin(i * 2 + q * 26), col);
      } else {
        const direction = Math.atan2(endY - y, u - x);
        const distance = Math.hypot(u - x, endY - y);
        for (let i = 0; i < 3; i++) {
          const r = q * (distance + 16) - i * 8;
          if (r < 4 || r > distance - 4) continue;
          const spread = Math.min(.72, 15 / r);
          for (let a = -spread; a <= spread; a += .006)
            pixel(x + r * cos(direction + a), y + r * sin(direction + a), col);
        }
      }
    });
  }

  function demonstration(t: number, x: number, y: number, side: number, scale: number) {
    const reach = smooth(.15, 1.1, t), open = smooth(1.1, 1.65, t), take = smooth(1.65, 2.45, t);
    c.save();
    c.translate(x, y);
    c.scale(side * scale, scale);
    const fibre = '#ebd298';
    if (method === 'water') {
      for (const d of [-1,1]) {
        oval(10, d * 17, 26, 13, '#29384f');
        oval(8, d * 17 - 3, 22, 8, '#506782');
      }
      alpha(reach * (1 - take), () => {
        for (let i = 0; i < 40; i++) {
          const f = (rand(i) + t * 1.8) % 1;
          oval(-48 + f * 53, sin(i * 5 + f) * (2 + 5 * f), 2, 1, mint);
        }
      });
    } else if (method === 'network' || method === 'mesh' || method === 'sky' || method === 'swarm') {
      const bridge = method === 'swarm';
      const w = 12 + 19 * reach, h = bridge ? 5 : 24 - 17 * open;
      line(-52, 0, -w, h, fibre, 2);
      for (let i = -3; i <= 3; i++) {
        const d = i / 3;
        line(-w, h * d, w, h * d, fibre);
        line(w * d, -h, w * d, h, fibre);
      }
      if (bridge) memberOnBridge(open * 38 - 26);
    } else {
      const stone = method === 'land', shell = method === 'arms';
      for (const d of [-1,1]) {
        const offset = d * (9 + open * 13);
        oval(offset, 0, 10, 15, dark);
        oval(offset, -1, 9, 13, shell ? '#ce9faf' : '#bd8145');
        for (let j = -2; j <= 2; j++) line(offset + j * 2, 9, offset + j * 3, -9, '#ffe0a6');
      }
      if (stone) {
        const height = 19 + 40 * sin(PI * reach) + 10 * open;
        oval(-28 + 28 * reach, -height, 13, 10, '#344255');
        oval(-28 + 28 * reach, -height - 3, 11, 6, '#9ca7ab');
      } else {
        const end = -31 + reach * 30 - open * 19;
        line(-48, -5, end, -5 - 8 * open, fibre, shell ? 4 : 2);
        if (shell) line(end - 8, -9, end, -5 - 8 * open, '#fff7ca', 3);
      }
    }
    if (method !== 'water' || open > 0) food(-44 * take, -10 * sin(PI * take));
    c.restore();
  }
  function memberOnBridge(x: number) {
    oval(x, -6, 5, 3, dark);
    oval(x, -7, 4, 2, mint);
  }

  return (t: number) => {
    heads.clear();
    start(t, .07 * smooth(.2, 4.5, t));
    const key = channel ?? 'wave';
    if (scene === 'foraging') {
      const teaching = mind.choices[5] === 1;
      const repeat = smooth(2.6, 3.35, t);
      member(t, 96 + 14 * sin(PI * smooth(.1, 2.3, t)), .82, false);
      demonstration(t, 172, row, 1, 1);
      if (teaching) {
        member(t, 331 - 30 * repeat, .55, true, -.14 * repeat);
        alpha(repeat, () => demonstration(t - 3.25, 247, row, -1, .74));
      } else member(t, 305 - 52 * smooth(2.3, 5, t), .58, true);
    } else if (scene === 'alarm-call') {
      const danger = smooth(0, 3, t) - smooth(3.2, 6.2, t);
      const retreat = smooth(2.2, 4.35, t);
      const x = 102 + retreat * 92, u = 204 + retreat * 79;
      const shadow = -35 + danger * 96;
      for (let i = 0; i < 112; i++) {
        const h = Math.sqrt(i / 111) * (1 - i / 112) * 56;
        line(shadow - i, row - h, shadow - i, row + h, '#171630');
      }
      oval(shadow - 14, row - 6, 3, 2, '#ff8967');
      member(t, x, .72, false, -.23 * sin(PI * retreat), land ? 0 : 31 * retreat);
      member(t, u, .54, false, 0, land ? 0 : 23 * retreat);
      member(t, u + 72, .42, false);
      send(key, x, u, row, (t - .85) / 1.65, gold);
      send(key, u, u + 72, row, (t - 1.67) / 1.35, gold);
    } else if (scene === 'signs') {
      const pass = mind.choices[13] !== 2;
      const move = smooth(3.1, 6.2, t);
      const x = 163 + 161 * move;
      const offset = pass ? 0 : sin(PI * move) * 69;
      for (let j = 0; j < 5; j++) oval(238 + j * 7, floor + 12, 8, 8 + j % 3 * 5, '#34465d');
      member(t, 79, .71, false);
      member(t, x, .52, false, -.2 * sin(PI * move), offset);
      send(key, 79, x, row, (t - .25) / 1.5, gold);
      if (pass) send(key, 79, x, row, (t - 1.65) / 1.45, mint);
    } else {
      const practice = mind.choices[18] === 2, few = mind.choices[18] === 0;
      const onward = smooth(2.5, 4.25, t);
      const x = 194 + onward * 19;
      alpha(1 - onward, () => member(t, 76, .82, false));
      member(t, x, .49 + .19 * onward, onward < .5);
      if (!few) alpha(onward, () => member(t, 329, .42, true));
      if (practice) {
        alpha(1 - onward, () => demonstration(t, 143, row, 1, .7));
        alpha(onward, () => demonstration(t - 3.4, 272, row, 1, .7));
      } else {
        send(key, 76, x, row, (t - .25) / 2.2, gold);
        if (!few) send(key, x, 329, row, (t - 3.4) / 2.3, gold);
        else glow(x, heads.get(x)?.y ?? row, 39 * onward + 1, '#ffc45a80');
      }
    }
    finish(t);
  };
}
