import { hash, noise } from './noise';

const arms = [
  '#080d1e', '#101937', '#1d2c58', '#2d4481', '#3966b0', '#5499d9',
  '#77cbfa', '#affaff', '#f1fcff',
];
const nucleus = ['#372345', '#6c3654', '#b84b48', '#ff7541', '#ffa954', '#ffcf83', '#fff1c1', '#fffdf1'];

function spiralGalaxy(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const width = Math.ceil(size * 1.1);
  const height = Math.ceil(size * 0.64);
  const tilt = -0.19;
  const cos = Math.cos(tilt), sin = Math.sin(tilt);
  for (let y = -height; y <= height; y++) {
    for (let x = -width; x <= width; x++) {
      const u = (x * cos + y * sin) / size;
      const v = (y * cos - x * sin) / size;
      const r = Math.hypot(u, v / 0.54);
      if (r >= 1.1) continue;

      // Four logarithmic arms, broken up by dust lanes and bright star clusters.
      const cloud = noise(10 * u, 17 * v) - 0.5;
      const dust = noise(38 * u, 63 * v) - 0.5;
      const grain = hash(x, y);
      const angle = Math.atan2(v / 0.54, u) + 2.45 * Math.log(r + 0.1) + 0.45;
      const ridge = Math.cos(4 * angle + cloud * 0.9 + dust * 0.6);
      const arm = Math.exp((ridge - 1) * 2.5);
      const fade = Math.min(1, (1.1 - r) * 2.6);
      const light = fade * (1.4 + (5.3 + cloud * 4 + dust * 3) * arm + grain ** 4 * 3 - r);
      const glow = 12 * Math.exp(-Math.hypot(u, v * 1.45) * 9) + grain;
      const color = glow > 1 && glow + 3 > light
        ? nucleus[Math.min(7, Math.floor(glow) - 1)]
        : arms[Math.min(8, Math.floor(light) - 1)];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(cx + x, cy + y, 1, 1);
    }
  }
}

export function drawUniverse(canvas: HTMLCanvasElement) {
  const scale = Math.max(2, canvas.clientWidth / 560, canvas.clientHeight / 460);
  const w = canvas.width = Math.round(canvas.clientWidth / scale);
  const h = canvas.height = Math.round(canvas.clientHeight / scale);
  const ctx = canvas.getContext('2d')!;
  const size = Math.min(w * 0.436, h * 0.4);
  ctx.fillStyle = '#030609';
  ctx.fillRect(0, 0, w, h);

  const textOffset = Math.min(w * 0.27, h * 0.26);
  const stars = ['#243658', '#426293', '#82bad6', '#ffd1ab', '#d2f6ff'];
  for (let i = 0; i < w * h / 145; i++) {
    const x = Math.floor(Math.random() * w);
    const y = Math.floor(Math.random() * h);
    const behindText = y < h / 2 - textOffset && y > h / 2 - textOffset - h * 0.14
      ? Math.abs(x - w / 2) < w * 0.46
      : y > h / 2 + textOffset && y < h / 2 + textOffset + 16 && Math.abs(x - w / 2) < 70;
    if (behindText && Math.random() < .8) continue;
    ctx.fillStyle = stars[behindText ? 0 : Math.floor(Math.random() ** 3 * stars.length)];
    if (!behindText && i % 53 === 0) {
      ctx.fillStyle = i % 2 ? '#f59474' : '#6ebede';
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
      ctx.fillStyle = '#fff6db';
    }
    ctx.fillRect(x, y, 1, 1);
  }
  spiralGalaxy(ctx, Math.round(w / 2), Math.round(h / 2), size);
}
