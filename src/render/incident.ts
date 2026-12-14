import type { World } from '../world';
import type { Crisis, Society } from '../society';
import { pixelBrush } from './specimen';
export type Incident = Crisis | 'blackout' | 'grounded' | 'signal';
export type LostCity = { society: Society; incident: Incident };
export function drawIncident(c: CanvasRenderingContext2D, w: World, event: Incident, t: number) {
  const { box, dot } = pixelBrush(c);
  const { sin, cos } = Math;
  const shadow = c.createLinearGradient(0, 45, 0, 175);
  shadow.addColorStop(0, '#13092024');
  shadow.addColorStop(1, event === 'blackout' ? '#03051ded' : '#13092085');
  c.fillStyle = shadow;
  c.fillRect(0, 0, 320, 260);
  if (event === 'war') {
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
  } else if (event === 'disaster' && w.kind !== 'giant') {
    if (w.kind === 'icy') {
      for (let j = 0; j < 142; j++) box(164 + sin(j * 0.14) * 9 + j * 0.35, 12 + j, 5, 1, '#bfffff');
      for (let j = 0; j < 22; j++)
        for (let k = 0; k < 15; k++)
          box(j * 17 + k * 0.4, ((j * 49 + t * 14) % 208) + k, 9 - k * 0.53, 1, '#96ddf5');
    }
    for (let x = 0; x < 320; x++) {
      const h = 57 + 12 * sin(x * 0.04 + t) + 3 * cos(x * 0.34 + t) + Math.max(0, 83 - x * 0.5);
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
    for (const x of [86,234]) {
      box(x - 2,103,5,94,'#080e20');
      dot(x,103,4,'#ff8368');
      for (let r = 14; r < 66; r += 13)
        for (let i = -48; i < 48; i++) {
          const a = i / 55;
          box(x + (x < 160 ? 1 : -1) * r * cos(a),103 + r * sin(a),2,2,'#90dcff');
        }
    }
    for (let i = 0; i < 30; i++) {
      box(146 + i,89 + i,3,3,'#ff7152');
      box(146 + i,119 - i,3,3,'#ff7152');
    }
  } else if (event === 'grounded') {
    for (const x of [92,203]) {
      box(x,80,7,122,'#0b1120');
      for (let i = 0; i < 12; i++) box(x,82 + i * 10,7,2,'#e6904b');
    }
    box(73,75,157,6,'#0b1120');
    box(136,81,1,37,'#e6904b');
    box(128,117,15,4,'#e6904b');
    for (let x = 58; x < 264; x += 12) box(x,191,8,6,'#ffad49');
  } else {
    const split = event === 'coalition' || event === 'council';
    for (let x = 0; x < 320; x += 17) box(x, 186, 6, 2, '#fc5d47');
    if (split) for (let y = 0; y < 180; y++) box(160 + sin(y * 0.17) * 5 + y * 0.16, 38 + y, 3, 1, '#ff7053');
  }
}
