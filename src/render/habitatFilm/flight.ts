import { msg } from '../../locales/index.ts';
import type { SpecimenState } from '../specimen';
import { filmCreature } from './filmCreature';
import { specialization, gait } from '../../morphology';
import { filmArt, W } from './landscape';
const { PI, sin, cos, round: r, min, max, pow, floor } = Math;
type Point3 = [number, number, number];
export function firstFlight(c: CanvasRenderingContext2D, specimen: SpecimenState) {
  const {
    box,
    oval,
    pixel,
    line,
    glow,
    grad,
    sky,
    alpha,
    cloud,
    ridge,
    spire,
    grass,
    petal,
    vignette,
    bake,
    rand,
    smooth,
    clamp,
  } = filmArt(c);
  // At the first choice, the population has membranes but no specialized gait yet.
  const specialized = specialization(specimen.home, specimen.biology);
  const visitor =
    gait(specimen.home, specimen.biology) || (specialized && specialized !== msg.forms.glider)
      ? filmCreature(c, specimen)
      : undefined;
  const airSky = bake(() => sky(true), 425, 240);
  const distant = bake(
    () => {
      ridge(170, 62, '#794278', '#ab5285', 63, 34);
      ridge(189, 49, '#7c3e6c', '#d56c7e', 83, 3);
      grad(
        137,
        290,
        [
          [0, '#ffa16700'],
          [0.24, '#ffa56fc4'],
          [0.54, '#ffdea5'],
          [1, '#dc7398'],
        ],
        500,
      );
      for (let i = 0; i < 32; i++)
        cloud(
          rand(i) * 520 - 100,
          157 + rand(i * 3) * 38,
          41 + rand(i + 9) * 100,
          rand(i + 32) * 14,
          '#dc7a8d',
          '#ffcb98',
          i * 3,
        );
    },
    500,
    300,
  );
  function pillars(s: boolean, w: number) {
    let colors = s
      ? ['#211538', '#372048', '#613058', '#bc5464']
      : ['#5d3375', '#813c75', '#9d4777', '#fb8974'];
    for (let i = 0; i < 17; i++) {
      const x = i * (w / 16) + rand(i) * 17,
        y = 113 + rand(i + 17) * 72 + (s ? 40 : 0),
        h = (s ? 25 : 16) + rand(i + 11) * 9;
      for (let j = 0; j < 3; j++) {
        let x1 = x + (j - 1) * h,
          y1 = y + rand(i + j) * 38;
        spire(x1, y1, 320 - y1, h * 0.57, colors, i + j * 16);
        for (let k = 0; k < 8; k++) {
          let a = x1 + rand(i + k) * 12 - 5;
          let u = y1 - 9 * rand(i + k);
          line(a, y1 + 4, a, u, colors[0]);
          oval(a, u, 3, 2, colors[1]);
          box(a + 1, u - 2, 2, 1, colors[3]);
        }
      }
    }
    if (!s)
      grad(
        125,
        300,
        [
          [0, '#ff797800'],
          [0.33, '#ff9b80a6'],
          [0.58, '#ffb188'],
          [1, '#b3638b'],
        ],
        w,
      );
  }
  const mtn = bake(() => pillars(false, 800), 800, 300);
  const near = bake(() => pillars(true, 1100), 1100, 300);
  function puff(i: number) {
    let x = rand(i) * 900 - 74,
      y = 183 + rand(i + 33) * 116;
    for (let j = 0; j < 10; j++) {
      let v = x + j * 13,
        u = y + 8 * sin(j * 0.8 + i) + rand(j + i) * 8,
        w = 14 + rand(i * 10 + j) * 17;
      oval(v, u, w, w * 0.57, '#ffcc9b');
      oval(v, u + 3, w, w * 0.57, '#e68895');
      oval(v, u + 9, w, w * 0.49, '#a4527d');
      oval(v, u + 18, w, w * 0.5, '#793f72');
    }
  }
  const clouds = bake(
    () => {
      for (let i = 0; i < 30; i++) puff(i);
    },
    900,
    340,
  );
  const crag = bake(
    () => {
      for (let i = -1; i < 5; i++) {
        let x = i * 27,
          y = 120 + max(0, i - 2) * 5;
        spire(x, y, 265 - y, 21, ['#100d28', '#211039', '#46204a', '#99405b'], 5 + i);
      }
      for (let j = 0; j < 22; j++) {
        let n = 144 - 1.6 * j + rand(j) * 8;
        box(
          0,
          115 + j,
          n,
          1,
          ['#ffa04d', '#f87440', '#c93f46', '#a3304b', '#6d264a', '#331943', '#20112f'][
            min(6, floor(j * 0.6))
          ],
        );
        for (let k = 0; k < 20; k++)
          box(rand(j * 9 + k) * n, 115 + j, rand(k) * 8, 1, j < 4 ? '#ffe59385' : '#090c2744');
      }
      for (let i = 0; i < 26; i++) grass(rand(i + 42) * 97, 115, rand(i) * 1.6 + 0.5, i);
      for (let i = 0; i < 9; i++) {
        let x = rand(i) * 55,
          y = 48 + rand(i + 6) * 59;
        line(x - 6, 116, x, y, '#331238', 2);
        for (let k = 0; k < 6; k++)
          petal(x, y, -3 + rand(k + i) * 3, rand(k + 5) * 18 + 4, 3, '#77214a', '#e5434f');
        glow(x, y, 12, '#ff632576');
        oval(x + 1, y, 3, 3, '#ff7431');
        pixel(x, y - 2, '#ffff94');
      }
      for (let i = 0; i < 16; i++) grass(i * 8, 144 + rand(i) * 27, 1.3, i + 43, true);
    },
    180,
    280,
  );
  function glider(
    x: number,
    y: number,
    t: number,
    scale: number,
    opening: number,
    bank: number,
    pitch: number,
    yaw: number,
    feet: number,
  ) {
    if (visitor) {
      visitor(t, x, y - 22 * feet, scale * (0.52 + 0.27 * opening), pitch + bank * 0.35, false);
      return;
    }
    // Project the curved membranes from the two shoulder joints.
    const P = (u: number, v: number, z: number): [number, number] => {
      let A = u * cos(yaw) + v * sin(yaw),
        B = -u * sin(yaw) + v * cos(yaw),
        Z = B * sin(bank) + z * cos(bank);
      let y1 = Z * 0.92 - 0.41 * (B * cos(bank) - z * sin(bank));
      return [x + scale * (A * cos(pitch) - y1 * sin(pitch)), y + scale * (A * sin(pitch) + y1 * cos(pitch))];
    };
    function segment(u: number, v: number, z: number, w: number, h: number, col: string) {
      let [a, b] = P(u, v, z);
      oval(a, b, w * scale, h * scale, col);
    }
    function stroke(a: Point3, b: Point3, col: string, w: number) {
      line(...P(...a), ...P(...b), col, max(1, w * scale));
    }
    const ink = '#070f2c',
      turq = '#42e8e4',
      gold = '#ffd773';
    function wing(side: number) {
      const k = opening,
        back = side === 1,
        tilt = (3 * sin(t * 3 + side * 0.21) + 1) * k;
      function sail(f: number, g: number): Point3 {
        let span = (8 + 58 * k) * f,
          width = (3 + 21 * k) * pow(sin(f * PI), 0.64) * (1.2 - 0.44 * f);
        let a = 10 - (38 - 4 * k) * f + 7 * k * sin(f * PI) - width * g;
        let z =
          -2 -
          3 * f -
          (1 - k) * 7 * sin(f * PI) +
          k * (-10 * sin(f * PI) + tilt * f * f + 6 * g * sin(f * PI)) -
          4 * f;
        return [a, side * span, z];
      }
      for (let j = 0; j <= 100; j++) {
        let f = j / 100;
        for (let i = 0; i < 5; i++) {
          let g = [0, 0.18, 0.43, 0.75, 0.93, 1],
            p = sail(f, g[i]),
            q = sail(f, g[i + 1]);
          let col = (
            back
              ? ['#166da1', '#218bb8', '#29648e', '#324177', '#1d1b53']
              : ['#31c9d7', '#1b9cc5', '#155599', '#393783', '#261950']
          )[i];
          if (f > 0.71 && f < 0.83 && i < 2) col = '#ff8a45';
          stroke(p, q, col, 1.6);
        }
      }
      for (let i = 1; i < 9; i++) {
        let f = i / 10;
        stroke(sail(f - 0.035, 0), sail(f + 0.09, 1), '#131946', 1);
        stroke(sail(f - 0.04, 0.02), sail(f + 0.08, 0.83), '#64dee4', 1);
      }
      for (let j = 0; j <= 80; j++) {
        let f = j / 80;
        stroke(sail(f, 1), sail(f + 0.00001, 1), ink, 1.6);
        stroke(sail(f, 0), sail(f + 0.00001, 0), f > 0.88 ? gold : '#a5ffff', 1.45);
      }
      if (opening > 0.55) for (let i = 0; i < 6; i++) segment(...sail(0.19 + i * 0.1, 0.85), 1.2, 1.2, gold);
    }
    wing(1);
    for (let side of [-1, 1]) {
      for (let j = 0; j <= 40; j++) {
        let f = j / 40;
        segment(
          -17 - 33 * f,
          side * (3 + 7 * f) + 2 * sin(t * 3 - f * 5),
          4 * f + sin(5 * f - t * 3) * 3,
          1.3,
          1.2,
          j > 34 ? gold : turq,
        );
      }
      if (feet > 0.05)
        for (let u of [8, -9]) {
          stroke([u, side * 5, 3], [u - 3, side * 6, 7 + feet * 4], ink, 2);
          stroke([u - 3, side * 6, 7 + feet * 4], [u + 2, side * 7, 8 + feet * 5], gold, 1.4);
        }
    }
    for (let j = 6; j >= 0; j--) {
      let u = -j * 4,
        z = sin(j * 0.8 - t * 3) * j * 0.36 + 1;
      segment(u, 0, z, 9 - j * 0.59, 9 - j * 0.83, ink);
      segment(u, 0, z - 1, 8 - j * 0.59, 7.8 - j * 0.83, j % 2 ? '#203c87' : '#1466a0');
      segment(u + 1, 0, z - 4 + j * 0.25, 5 - j * 0.33, 3 - j * 0.26, j === 4 ? gold : turq);
    }
    wing(-1);
    segment(8, 0, -1, 12, 10, ink);
    segment(9, 0, -2, 10, 8, '#10588e');
    segment(9, 0, -5, 9, 5, '#2cbad3');
    for (let s of [1, -1]) {
      const a: Point3 = [29 + sin(t * 3 + s) * 1.5, s * 7, -9 + sin(t * 4 + s)];
      stroke([16, s * 2, -4], a, '#19415f', 2);
      stroke([16, s * 2, -5], a, '#ff9748', 1);
      segment(...a, 1.7, 1.7, '#fff9a6');
    }
    segment(18, 0, -2, 9, 8, ink);
    segment(18, 0, -3, 8, 6, '#20b2c4');
    segment(19, 0, -6, 6, 3, '#77fff1');
    for (let s of [1, -1]) {
      segment(21, s * 4, -3, 4, 4, ink);
      segment(22, s * 4, -4, 2.4, 2.5, gold);
      segment(23, s * 4, -4, 1.5, 2, ink);
      segment(22, s * 4, -5, 1.1, 1, '#fff');
    }
  }

  // The rock faces scroll as one foreground layer throughout the glide.
  const foreground = bake(() => {
    for (let j = 0; j < 9; j++) {
      const x = 70 + j * 61;
      const y = 56 + 20 * sin(j * 4);
      spire(x, y, 120, 54, ['#0f1026', '#1b1637', '#3a2050', '#80365c'], j + 6);
      grass(x, y, 1.8, 33 + j, true);
    }
  }, 640, 160);
  function flight(t: number) {
    let leap = smooth(1.75, 2.4, t),
      dive = smooth(2.2, 3.8, t),
      rise = smooth(3.55, 6.6, t),
      travel = max(0, t - 1.85),
      cam = travel * 108 * smooth(0, 1.8, travel),
      tilt = 36 * dive - 49 * rise + 7 * smooth(6.7, 9, t);
    c.drawImage(airSky, -r(cam * 0.013), -r(tilt * 0.18));
    if (tilt < 0) box(0, 0, W, r(-tilt * 0.18), '#100d3d');

    c.drawImage(distant, -r(cam * 0.062), -r(tilt * 0.27));
    c.drawImage(mtn, -r(cam * 0.31), -r(tilt * 0.69));
    alpha(0.65, () => c.drawImage(clouds, -r(32 + cam * 0.43 + 4 * sin(t)), -r(tilt * 0.9)));
    c.drawImage(near, -r(cam * 0.75), -r(tilt));
    const open = smooth(2.52, 3.62, t),
      bank = -0.07 - 0.31 * open + 0.17 * sin(t * 2.35) * open;
    const dip = smooth(1.13, 1.79, t) * (1 - leap);
    const x = 98 + 19 * smooth(0.2, 1.5, t) + 48 * leap + 28 * dive + 38 * rise + 28 * smooth(7, 10, t),
      y = 100 + dip * 4 - 12 * leap + 78 * dive - 84 * rise + 7 * sin(t * 2) * rise;
    const yaw = -0.16 - 0.74 * open - 0.21 * sin(t * 2) * open;
    let size = 1.16 + 0.2 * dive - 0.21 * rise - 0.48 * smooth(7.1, 10, t);
    c.drawImage(crag, -r(cam), -r(tilt));
    for (let j = 0; j < 68; j++) {
      let a = (t * 0.49 + rand(j)) % 1,
        u = 100 + rand(j + 600) * 225 - 55 * a + 26 * sin(a * 5 + j * 0.35) - cam * 0.73;
      let v = 190 - a * 142 - tilt;
      if (u > 141 - cam)
        alpha(0.78 * sin(PI * a), () => {
          line(u, v, u + 1, v + 2, '#ffb25f');
          pixel(u, v, '#fff9a6');
        });
    }
    for (let j = 0; j < 32; j++) {
      let a = (t * 0.44 + rand(j)) % 1,
        u = 188 + rand(j + 200) * 240 - 94 * a + 12 * sin(a * 6 + j * 0.4) - cam * 0.28,
        v = 226 - 176 * a - tilt;
      alpha(0.77 * sin(PI * a) * smooth(0.8, 2, t), () => {
        line(u, v, u + 1, v + 2, '#ffb450');
        pixel(u, v, '#fffbc1');
      });
    }
    if (t < 2.1) alpha(1 - leap, () => oval(x, 116, 22, 2, '#150529cb'));
    for (let i = 0; i < 32; i++) {
      let a = clamp((t - 1.83 - rand(i) * 0.27) / 1.2);
      if (a > 0 && a < 1)
        alpha((1 - a) * 0.85, () =>
          box(
            136 - 51 * a * rand(i) - cam,
            115 - 105 * a * rand(i + 15) + 163 * a * a - tilt,
            2,
            2,
            '#ffb54d',
          ),
        );
    }
    for (let i = 0; i < 3; i++) {
      let u = 501 + i * 57 - cam * 0.41,
        v = 54 + sin(t * 2 + i * 3) * 6 + i * 34;
      if (u < 439) glider(u, v, t + i, 0.3 - 0.03 * i, 1, -0.28 + 0.18 * sin(t + i), -0.16, -0.95, 0);
    }
    glow(x, y, 44, '#40dfff21');
    glider(
      x,
      y,
      t,
      size,
      open,
      bank,
      0.16 * dip -
        0.35 * leap +
        0.79 * smooth(2.21, 2.96, t) -
        0.8 * smooth(3.2, 4.4, t) +
        0.34 * rise +
        0.12 * sin(2 * t) * rise,
      yaw,
      1 - smooth(1.92, 2.7, t),
    );
    for (let i = 0; i < 62; i++) {
      let x = ((i * 423 + 2500 - 1.1 * cam - 15 * t) % 490) - 35,
        y = rand(i) * 260 - tilt;
      alpha(0.24 + 0.23 * sin(i + t * 2), () => line(x, y, x + 1 + 3 * open, y - 0.4, '#ffe7c0'));
    }
    c.drawImage(foreground, r(594 - 1.35 * cam), r(170 - tilt * 0.3));
    vignette(t);
  }

  return flight;
}
