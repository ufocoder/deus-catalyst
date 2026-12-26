import type { Appearance } from './appearance';
import { pixelBrush, deep, type SpecimenState } from './specimen.ts';

export function drawOctopod(c: CanvasRenderingContext2D, p: SpecimenState, t: number, look: Appearance, age = 1, unfold = 0) {
  const { dot, oval, box } = pixelBrush(c);
  const { sin, cos } = Math;
  const gas = p.home.kind === 'giant',
    ice = p.home.kind === 'icy';
  const [shade, base, skin, glint, spot] = look.colors;
  const growth = p.stage === 1 ? 0.12 : p.stage === 2 ? 0.5 : p.stage === 3 ? 0.82 : 1;
  // Even the first body needs four free, separately visible tips on each side.
  const armScale = (0.66 + 0.34 * growth) * (.68 + .32 * age);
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
    const a = t * 1.35 + lane * 0.95 + side * 0.6;
    if (look.env === 'land') {
      const stride = !p.walking ? 0 : t * 4 + lane * Math.PI / 2 + side * Math.PI / 2;
      return {
        x: side * (6 + lane * 5 + u * (4 + lane * 10)) + (p.walking ? 6 * u * cos(stride) : 0) + 4 * sin(u * Math.PI * 2),
        y: 7 + u * (43 - lane * 2 - 9 * Math.max(0, sin(stride))) - 7 * sin(u * Math.PI),
      };
    }
    const root = 4 + lane * 5.5;
    const spread = 4 + lane * (11 + 3 * unfold);
    const length = 54 + 8 * unfold - lane * lane * 2 - lane;
    const wave = 5.5 * u - a;
    const curl = u ** 4;
    return {
      x: side * (root + armScale * (u * (spread + 5 * sin(wave)) + 6 * curl)),
      y: 7 + armScale * (u * (length + 4 * cos(wave)) - (6 + lane * 2) * curl),
    };
  }
  // Draw the web behind all eight arms, leaving the tips free.
  if (gas) {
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
    // Paint each layer along the full curve so the overlapping dots form a smooth arm.
    const points = Array.from({ length: 49 }, (_, j) => {
      const u = j / 48;
      return { ...arm(i, u), w: 1 + (4 + growth) * (1 - u) };
    });
    for (const { x, y, w } of points) dot(x, y, w + 1, shade);
    for (const { x, y, w } of points) dot(x, y, w, base);
    for (const { x, y, w } of points) dot(x - 1, y - 1, w * 0.78, skin);
    // A thin reflected edge along the outer curve keeps the arms distinct in deep water.
    for (let j = 7; j < 40; j++) {
      const { x, y, w } = points[j];
      box(x - .65 * w, y - .5 * w, 1, 2, glint);
    }
    for (let j = growth > 0.7 ? 21 : 33; j <= 45; j += 6) {
      const { x, y, w } = points[j];
      dot(x + (i < 4 ? 1 : -1) * w * 0.5, y, 1, j === 45 ? spot : glint);
    }
  }
  oval(0, -h * 0.78, r + 1, h + 1, shade);
  oval(0, -h * 0.78, r, h, base);
  // The mantle catches light from above. Its flecks follow the curved surface
  // as the animal contracts, rather than flickering at random each frame.
  oval(-1, -h * .9, r - 2, h * .88, skin);
  oval(-4, -h * 1.15, r * .78, h * .59, glint);
  oval(-7, -h * 1.38, r * .49, h * .28, spot + '76');
  for (let i = 0; i < 36; i++) {
    const a = i * 2.4, spread = Math.sqrt((i + 1) / 36);
    const x = sin(a) * r * .83 * spread;
    const y = -h * (.93 + .76 * cos(a) * spread);
    dot(x, y, i % 4 ? 1 : 2, i % 3 ? skin + '88' : glint + '99');
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = side * r * (.22 + .105 * i);
      const y = -h * (1.21 - .095 * i + .14 * sin(i * .78));
      dot(x, y, i < 3 ? 2 : 1, look.pigment);
      box(x, y - 1, 1, 1, spot);
    }
  }
  oval(-r * .34, -h * 1.56, 4, 1, '#eaffffba');
  oval(0, 3, 24, 12, skin);
  for (const side of [-1, 1]) {
    const x = side * 18;
    if (senses) {
      oval(x, -4, 11, 10, shade);
      oval(x, -4, 10, 9, base);
      oval(x, -5, 9, 8, glint);
      oval(x, -5, 7, 6, spot);
      if (p.biology[12] === 0) {
        for (let i = 0; i < 5; i++) {
          const u = x + side * (i * 3 - 10), v = -16 - sin(i * .7) * 3;
          dot(u, v, 2, shade);
          dot(u, v, 1, sin(t * 2 - i * .5) > .3 ? '#ffeb97' : spot);
        }
        const aperture = 2 + Math.round(1.3 * (1 + sin(t * 2)));
        box(x - 6, -5 - Math.floor(aperture / 2), 13, aperture, deep);
      } else oval(x, -5, 4, 5, deep);
      dot(x - 3, -8, 2, '#f8ffff');
      box(x + 3, -3, 2, 1, '#ffffff');
    } else for (let i = 0; i < 4; i++) dot(side * (5 + i * 4), -4 + sin(i + t) * 2, 2, spot);
    for (let i = 0; i < 4; i++) dot(side * (2 + i * 4), 7 + cos(i + t), 1, spot);
  }
}
