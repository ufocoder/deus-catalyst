import type { FoundationFilm } from '../../game/films';
import { settlementArt } from '../settlement';
import type { SpecimenState } from '../specimen';
import { filmCreature } from './filmCreature';
import { H, W, layer } from './landscape';
import { filmStage } from './stage';

const { sin, cos, PI, round } = Math;
const ink = '#16132e', copper = '#b65941', gold = '#ffae4a', cream = '#fff6b8', mint = '#85ffdf';

export function foundationFilm(
  output: CanvasRenderingContext2D,
  specimen: SpecimenState,
  scene: FoundationFilm,
  choice: number,
) {
  const p = { ...specimen, stage: 10, phase: 4 };
  const { c, rotate, start, finish, plan, smooth, mix, rand, glow, flare, alpha, line, box, oval, petal, grad } = filmStage(output, p);
  const animal = filmCreature(c, p);
  const { medium } = plan;
  const land = medium === 'land', air = medium === 'air', ice = medium === 'ice';
  const town = layer();
  const { ledge, build } = settlementArt(town, plan, p.home.terrainSeed, W, H);
  function village(x: number, y: number, size: number) {
    ledge(x, y, size * 2);
    build(x, y, size);
    for (const sign of [-1, 1]) build(x + sign * size * 1.4, y + 3, round(size * 0.56));
  }
  function resident(t: number, x: number, y: number, scale: number, face = 1) {
    if (land) oval(x, y, 42 * scale, 2, '#0c10259a');
    c.save();
    c.translate(round(x), round(y));
    c.scale(face, 1);
    animal(t, 0, land ? 0 : sin(x * 0.1 + t * 3) * 2, scale, 0, land);
    c.restore();
  }
  function basket(x: number, y: number, color = gold) {
    glow(x, y - 6, 18, '#ffb53b65');
    for (let i = -1; i <= 1; i++) {
      oval(x + i * 5, y - (i ? 7 : 10), 4, 4, ink);
      oval(x + i * 5, y - (i ? 7 : 10), 3, 3, color);
      oval(x + i * 5 - 1, y - (i ? 8 : 11), 1, 1, cream);
    }
    for (let i = 0; i < 7; i++) {
      const r = 10 - (i >> 1);
      box(x - r, y - 6 + i, 2 * r, 1, i % 2 ? copper : ink);
    }
  }

  if (scene === 'harvest') {
    village(80, 128, 34);
    village(328, 117, 24);
    ledge(200, 187, 169);
    return (t: number) => {
      start(t, 0.1 * smooth(0, 5.7, t));
      c.drawImage(town.canvas, 0, 0);
      if (choice === 0) {
        // The same food source as the opening question in this habitat.
        if (air) {
          const net = (x: number) => 105 + 21 * sin((x - 116) * PI / 168);
          for (const x of [116, 284]) line(x, 105, x, 187, ink, 3);
          for (let i = 0; i <= 21; i++) {
            const x = 116 + 8 * i;
            line(x, net(x), x, net(x) + 32, '#ffc686');
            if (i) for (let j = 0; j <= 4; j++)
              line(x - 8, net(x - 8) + j * 8, x, net(x) + j * 8, cream);
          }
          for (let i = 0; i < 90; i++) {
            const x = 118 + 164 * rand(i);
            const f = smooth(0.1, 1.2 + 5 * rand(i + 100), t);
            const y = mix(-20 - 120 * rand(i + 200), net(x) + 30 * rand(i + 300), f);
            oval(x + 25 * (1 - f) * sin(t + i), y, 2, 2, i % 3 ? gold : mint);
          }
        } else {
          for (let i = 0; i < 14; i++) {
            const x = 115 + i * 13;
            const size = smooth(0.4 + i * 0.11, 3.9 + i * 0.1, t);
            const h = size * (34 + 35 * rand(i + 25));
            if (ice) {
              for (let j = 0; j < 17 * size; j++) {
                const u = x + sin(j + i) * 8, v = 186 - j * h / 31;
                oval(u, v, 5, 5, '#16558a');
                oval(u - 1, v - 1, 3, 3, mint);
                glow(u, v, 9, '#77fff75a');
              }
              continue;
            }
            const sway = (land ? 3 : 10) * sin(t * 2 + i * 0.4);
            line(x, 186, x + sway, 186 - h, '#073a49', 3);
            line(x, 186, x + sway, 186 - h, mint);
            if (h < 2) continue;
            for (let j = 1; j <= 4; j++) {
              const f = j / 5;
              petal(x + sway * f, 186 - h * f, -PI / 2 + (j % 2 ? 1 : -1) * (land ? 1 : 0.38),
                h * (land ? 0.3 : 0.56), 4 * size, '#146459', mint);
            }
            alpha(smooth(0.6, 1, size), () => {
              glow(x + sway, 186 - h, 13, '#ffcb3eaa');
              oval(x + sway, 186 - h, 4, 6, gold);
              oval(x + sway - 1, 184 - h, 2, 3, cream);
            });
          }
        }
        resident(t, 78, land ? 187 : 167, 0.41);
        resident(t, 320, land ? 187 : 163, 0.38, -1);
      } else if (choice === 1) {
        resident(t, 91 - smooth(0.4, 2.8, t) * 85, land ? 187 : 160, 0.38, -1);
        // Prey follows the bait. The entrance closes behind it.
        const shut = smooth(3.35, 3.75, t);
        for (let i = 0; i <= 12; i++) {
          const x = 152 + 8 * i;
          line(x, 142, x, 187, '#d18158');
        }
        for (let j = 0; j <= 5; j++) line(152, 142 + j * 9, 248, 142 + j * 9, '#ffc97c');
        line(150, 140, 248, 140, ink, 4);
        line(150, 140, 150, 186, ink, 4);
        basket(170, 186);
        const x = mix(363, 200, smooth(0.4, 3.55, t)) + 6 * sin(t * 5);
        const y = (land ? 179 : 166) - 5 * Math.abs(sin(t * 5));
        oval(x, y, 12, 8, ink);
        oval(x, y - 1, 10, 6, '#2eb7ae');
        oval(x - 5, y - 2, 3, 3, cream);
        oval(x - 6, y - 2, 1, 2, ink);
        line(248, 140, 248 + 47 * cos(shut * PI / 2), 140 + 47 * sin(shut * PI / 2), ink, 5);
        line(250, 140, 250 + 47 * cos(shut * PI / 2), 140 + 47 * sin(shut * PI / 2), gold, 2);
      } else {
        const meet = smooth(0.2, 2.5, t) - smooth(4.3, 6.4, t);
        const exchange = smooth(2.6, 4.1, t);
        for (const sign of [-1, 1]) {
          const dx = mix(153, 55, meet);
          resident(t, 200 + sign * dx, land ? 187 : 157, 0.55, sign * (t > 4.5 ? 1 : -1));
          basket(200 + sign * (dx - 33) * (1 - 2 * exchange),
            181 - (sign === 1 ? 46 : 13) * sin(PI * exchange), sign === 1 ? gold : mint);
        }
      }
      finish(t);
    };
  }

  if (scene === 'crossing') {
    village(46, 141, 29);
    village(355, 141, 28);
    // The broken section lies between the two headlands.
    const workshop = layer();
    settlementArt(workshop, plan, p.home.terrainSeed, W, H).build(91, 141, 15);
    return (t: number) => {
      start(t, 0.1 * (1 - smooth(0, 5, t)));
      c.drawImage(town.canvas, 0, 0);
      if (land) {
        grad(177, H, [[0, '#1e718d'], [1, '#0b1638']]);
        for (let i = 0; i < 80; i++) {
          const y = 178 + 60 * rand(i);
          box((rand(i + 79) * 440 + t * (16 + y - 178)) % 440 - 20, y, 3 + rand(i) * 16, 1, '#94ecfc88');
        }
      }
      const salvage = choice === 2;
      const scouts = choice === 1;
      const rise = smooth(salvage ? 1.6 : 0.6, 3.65, t);
      if (salvage) {
        const remove = smooth(0.35, 1.8, t);
        const top = round(141 * remove);
        c.drawImage(workshop.canvas, 0, top, W, H - top, 0, top, W, H - top);
        for (let j = 0; j < 5; j++) {
          const f = smooth(0.8 + j * 0.3, 1.85 + j * 0.42, t);
          if (!f || f === 1) continue;
          const x = mix(82, 116 + 43 * j, f), y = mix(112, 145, f) - 29 * sin(f * PI);
          box(x, y, 19, 5, ink);
          box(x, y + 1, 18, 2, gold);
        }
      }
      const arc = (u: number) => sin(u * PI);
      const depth = ice ? 48 : land ? 12 : 23;
      const road = (u: number) => 141 + arc(u) * depth;
      if (ice) {
        for (let j = 0; j < 78; j++) {
          const x = 162 + j;
          const h = 25 + 139 * sin(j * PI / 78) ** 0.6 + 4 * sin(j / 4);
          box(x, 0, 1, h, '#275688');
          box(x, 0, 1, h * 0.8, '#3376a2');
          box(x, 0, 1, h * 0.5, '#529dc1');
          box(x, h - 4, 1, 7 * rand(j) + 2, '#8aebff');
        }
      }
      if (!scouts) {
        for (let j = 0; j <= 200 * rise; j++) {
          const x = 100 + j, f = j / 200, y = road(f);
          if (air) {
            if (j % 40) continue;
            const n = j / 40;
            const sway = sin(t * 2.4 - n);
            const v = y + 2 * sway;
            if (n) {
              const last = road(f - .2) + 2 * sin(t * 2.4 - n + 1);
              for (let k = 0; k < 40; k++) {
                const u = k / 40;
                box(x - 40 + k, mix(last, v, u) + 5 * sin(u * PI), 1, 1, copper);
              }
            }
            rotate(x, v, .06 * sway, () => {
              const h = 35 + (n * 7) % 12;
              const gust = 4 + 2 * sin(t * 3 - n);
              line(-5, -h, -14, -2, '#eab9a5');
              line(-5, -h, -5, -1, ink, 2);
              for (let k = 0; k < 12; k++)
                box(-5 + k, -h + sin(t * 5 - k * .5), 1, k < 7 ? 3 : 2, '#ff7154');
              // Wind bows each panel of canvas away from the spar.
              for (let k = 0; k < h - 10; k++) {
                const u = k / (h - 10);
                const bow = Math.sin(u * PI);
                const start = -4 + gust * bow;
                const span = 2 + (n % 2 ? 13 : 17) * u + 6 * bow;
                const top = k - h + 4;
                box(start, top, span, 1, '#be5c51');
                box(start + 1, top, span * .78, 1, n % 2 ? '#ffb861' : '#ff9666');
                box(start + 1, top, span * (.38 + bow * .2), 1, '#ffda91');
                if (k % 8 === 0 || k === h - 11) line(start, top, start + span, top - 2, cream);
              }
              oval(0, 0, 16, 5, ink);
              oval(0, -2, 15, 3, copper);
              box(-13, -4, 27, 2, gold);
              for (let k = -9; k <= 9; k += 6) box(k, 0, 3, 1, cream);
              glow(0, 4, 10, '#62edff66');
              box(-5, 4, 11, 1, mint);
            });
          } else if (land) {
            box(x, y, 1, 6, ink);
            box(x, y, 1, 3, j % 6 ? '#dc8454' : ink);
            const cable = 96 + 43 * arc(f);
            if (j % 10 === 0) line(x, y, x, cable, copper, 2);
            box(x, cable, 1, 2, cream);
            if (j === 0 || j === 200) box(x - 2, 91, 5, 53, ink);
          } else if (ice) {
            box(x, y - 21, 1, 38, '#468baa');
            box(x, y - 17, 1, 30, '#101e42');
            if (j % 15 === 0) box(x, y - 17, 3, 2, mint);
          } else {
            if (j % 50 === 0) {
              box(x - 1, y + 1, 3, H - y, '#347b94');
              oval(x, y, 4, 4, mint);
            }
            box(x, y, 1, 2, gold);
            box(x, y + 8, 1, 1, cream);
          }
        }
        if (rise > 0 && rise < 1) glow(100 + rise * 200, road(rise), 27, '#ffb44fb0');
      }
      for (let i = 0; i < (scouts ? 2 : 3); i++) {
        const f = smooth((scouts ? 0.45 : 2.45) + i * 0.36, 5.45 + i * 0.3, t);
        const rafting = land && scouts;
        const x = rafting ? mix(116, 284, f) : mix(75 - 18 * i, 325 - 23 * i, f);
        const u = Math.max(0, Math.min(1, (x - 100) / 200));
        const y = rafting ? 182 + i * 19 + 2 * sin(t * 4 + i)
          : scouts ? 141 + (ice ? 57 : -62) * arc(u) : road(u);
        if (rafting) {
          oval(x, y + 1, 16, 4, ink);
          box(x - 15, y - 1, 30, 2, gold);
        }
        resident(t, x, land ? y : y - 5, 0.23);
        basket(x + 14, y - 1);
      }
      finish(t);
    };
  }

  // At dusk the three caravans halt. Light travels from the nearest post to the far shore.
  village(318, 105, 30);
  village(53, 142, 20);
  ledge(200, 190, 191);
  const trail = (x: number) => 190 - 85 * smooth(70, 316, x);
  for (let x = 12; x < 355; x++) {
    const y = round(trail(x));
    if (land && x % 31 === 0) {
      town.fillStyle = '#251533';
      town.fillRect(x, y, 6, 189 - y);
      town.fillStyle = '#7b4051';
      town.fillRect(x, y, 2, 189 - y);
    }
    town.fillStyle = '#141735';
    town.fillRect(x, y, 1, 7);
    town.fillStyle = x % 6 ? '#8a5651' : '#dc905a';
    town.fillRect(x, y, 1, 2);
  }
  return (t: number) => {
    start(t, 0.07 * smooth(0, 5.6, t));
    box(-10, -10, W + 20, H + 20, '#030722c9');
    c.drawImage(town.canvas, 0, 0);
    box(0, 0, W, H, '#03092372');
    const watch = choice === 1, stores = choice === 2;
    for (let i = 0; i < 6; i++) {
      const x = 85 + i * 41, y = trail(x);
      const light = smooth(0.65 + i * 0.5, 1.25 + i * 0.5, t);
      const h = watch ? 17 + 13 * light + 3 * sin(4 * t + i) : 33;
      if (watch) resident(t, x - 6, y, 0.19);
      else {
        box(x - 3, y - h, 7, h, ink);
        box(x - 1, y - h, 2, h, '#925658');
      }
      for (const side of choice === 0 ? [-1, 1] : [0]) {
        const u = x + side * 6, v = y - h;
        line(x, y - 11, u, v, gold);
        oval(u, v, 6, 8, ink);
        oval(u, v, 4, 6, '#514460');
        const intensity = light * (watch ? 0.68 + 0.32 * sin(t * 6 - i * 2) : 1);
        alpha(intensity, () => {
          glow(u, v, 35, '#ff8b219d');
          glow(u, v, 16, '#ffc83ab8');
          oval(u, v, 4, 6, gold);
          flare(u, v, 6, cream);
          glow(x, y, 26, '#ffbc484d');
        });
      }
    }
    if (stores) for (let i = 0; i < 3; i++) basket(314 + i * 17, 107);
    for (let i = 0; i < 3; i++) {
      const move = stores && i !== 0 ? 0 : smooth(1.45 + i * 0.46, 5.9 + i * 0.25, t);
      const x = mix(81 - 30 * i, 303 - 41 * i, move);
      resident(t, x, trail(x) - (land ? 0 : 11), 0.24);
      basket(x + 14, trail(x + 14), i === 0 ? gold : mint);
    }
    finish(t);
  };
}
