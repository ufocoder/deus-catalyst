import type { Appearance } from './appearance';
import { pixelBrush, deep, type SpecimenState } from './specimen';

export function drawOctopod(c: CanvasRenderingContext2D, p: SpecimenState, t: number, webbed: boolean, look: Appearance) {
  const { dot, oval, box } = pixelBrush(c);
  const { sin, cos } = Math;
  const gas = p.home.kind === 'giant',
    ice = p.home.kind === 'icy';
  const [shade, base, skin, glint, spot] = look.colors;
  const growth = p.stage === 1 ? 0.12 : p.stage === 2 ? 0.5 : p.stage === 3 ? 0.82 : 1;
  const senses = p.biology[12] >= 0;
  const h = (gas ? 34 : ice ? 24 : 29) * (0.65 + growth * 0.35) + sin(t * 2) * 1.2;
  const r = (gas ? 24 : ice ? 31 : 28) + cos(t * 2);
  const target = p.reach && c.getTransform().inverse().transformPoint(p.reach);
  function arm(index: number, u: number) {
    if (target && index === 7) {
      return { x: 21 + u * (target.x - 21), y: 7 + u * (target.y - 7) + Math.sin(Math.PI * u) * 16 };
    }
    const side = index < 4 ? -1 : 1;
    const lane = side === 1 ? index - 4 : 3 - index;
    const a = t * 1.35 + lane * 1.7 + side * 0.6;
    if (look.env === 'land') {
      const stride = t * 4 + lane * Math.PI / 2 + side * Math.PI / 2;
      return {
        x: side * (6 + lane * 5 + u * (4 + lane * 10)) + 6 * u * cos(stride) + 4 * sin(u * Math.PI * 2),
        y: 7 + u * (43 - lane * 2 - 9 * Math.max(0, sin(stride))) - 7 * sin(u * Math.PI),
      };
    }
    const spread = 6 + lane * 6;
    const length = (46 - lane * 6) * growth;
    const bend = u * u * (lane * 0.58 + 0.7);
    return {
      x: side * (spread + growth * (u * (lane * 10 + 4) + sin(u * 6 + a) * u * 6 + sin(bend * 2.7) * 7 * u)),
      y: 7 + length * u + growth * (u * sin(a + u * 5) * 5 + u * u * 10 * cos(bend * 2.7)),
    };
  }
  // Draw the web behind all eight arms, leaving the tips free.
  if (webbed || gas) {
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 28; j++) {
        const u = j / 46,
          left = arm(i, u),
          right = arm(i + 1, u);
        for (let k = 0; k <= 18; k++) {
          const v = k / 18;
          dot(
            left.x * (1 - v) + right.x * v,
            left.y * (1 - v) + right.y * v - 7 * sin(Math.PI * v) * u,
            1,
            j === 27 ? glint : j % 6 ? base : skin,
          );
        }
      }
  }
  for (const i of [0, 7, 1, 6, 2, 5, 3, 4]) {
    for (let j = 48; j >= 0; j--) {
      const u = j / 48,
        { x, y } = arm(i, u),
        w = 1 + 5 * (1 - u);
      dot(x, y, w + 1, shade);
      dot(x, y, w, base);
      dot(x - 1, y - 1, w * 0.78, skin);
      if (growth > 0.7 && j % 6 === 0) dot(x + (i < 4 ? 1 : -1) * w * 0.62, y, 1, spot);
    }
  }
  oval(0, -h * 0.78, r + 1, h + 1, shade);
  oval(0, -h * 0.78, r, h, base);
  oval(-2, -h * 0.84, r - 3, h * 0.91, skin);
  oval(-5, -h * 1.06, r * 0.72, h * 0.63, glint);
  for (let i = 0; i < 32; i++) {
    const x = sin(i * 11) * r * 0.77,
      y = -h * (0.88 + 0.67 * cos(i * 27) * Math.sqrt(1 - (x * x) / r / r));
    dot(x, y, i % 3 ? 1 : 2, i % 4 ? skin : look.pigment);
  }
  oval(0, 3, 24, 12, skin);
  for (const side of [-1, 1]) {
    const x = side * 18;
    if (senses) {
      oval(x, -4, 10, 9, base);
      oval(x, -5, 9, 8, glint);
      oval(x, -5, 7, 6, spot);
      if (p.biology[12] === 0) box(x - 6, -6, 13, 3, deep);
      else oval(x, -5, 4, 5, deep);
      dot(x - 2, -7, 1, '#ffffff');
    } else for (let i = 0; i < 4; i++) dot(side * (5 + i * 4), -4 + sin(i + t) * 2, 2, spot);
    for (let i = 0; i < 4; i++) dot(side * (2 + i * 4), 7 + cos(i + t), 1, spot);
  }
}
