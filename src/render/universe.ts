import { hash, noise } from './noise';

const arms = [
  '#080d1e',
  '#101937',
  '#1d2c58',
  '#2d4481',
  '#3966b0',
  '#5499d9',
  '#77cbfa',
  '#affaff',
  '#f1fcff',
];
const nucleus = ['#372345', '#6c3654', '#b84b48', '#ff7541', '#ffa954', '#ffcf83', '#fff1c1', '#fffdf1'];

type Cluster = { x: number; y: number };

function spiralGalaxy(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  // Cache the projected disk and the static star field. Only arm density changes each frame.
  const { width: w, height: h } = ctx.canvas;
  const image = ctx.getImageData(0, 0, w, h);
  const pixels = new Uint32Array(image.data.buffer);
  const stars = pixels.slice();
  function palette(colors: string[]) {
    const bytes = Uint8Array.from(
      colors.flatMap((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).concat(255)),
    );
    return new Uint32Array(bytes.buffer);
  }
  const blue = palette(arms),
    warm = palette(nucleus);
  const density = Float32Array.from({ length: 4097 }, (_, i) => Math.exp((i / 2048 - 2) * 2.5));
  const width = Math.ceil(size * 1.1);
  const height = Math.ceil(size * 0.64);
  const capacity = (2 * width + 1) * (2 * height + 1);
  const offset = new Uint32Array(capacity);
  const phaseX = new Float32Array(capacity),
    phaseY = new Float32Array(capacity);
  const base = new Float32Array(capacity),
    brightness = new Float32Array(capacity),
    core = new Float32Array(capacity);
  const target = new Uint8Array(capacity);
  let count = 0;
  const tilt = -0.19;
  const cos = Math.cos(tilt),
    sin = Math.sin(tilt);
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
      const phase = 4 * angle + cloud * 0.9 + dust * 0.6;
      const fade = Math.min(1, (1.1 - r) * 2.6);
      offset[count] = (cy + y) * w + cx + x;
      phaseX[count] = Math.cos(phase);
      phaseY[count] = Math.sin(phase);
      base[count] = fade * (1.4 + grain ** 4 * 3 - r);
      brightness[count] = fade * (5.3 + cloud * 4 + dust * 3);
      core[count] = 12 * Math.exp(-Math.hypot(u, v * 1.45) * 9) + grain;
      target[count] = Number(r > 0.35 && r < 0.88);
      count++;
    }
  }
  const clusters: Cluster[] = [];
  function render(rotation: number) {
    const dx = Math.cos(4 * rotation),
      dy = Math.sin(4 * rotation);
    let n = 0;
    for (let i = 0; i < count; i++) {
      const index = offset[i];
      const ridge = phaseX[i] * dx + phaseY[i] * dy;
      const arm = density[Math.round((ridge + 1) * 2048)];
      const light = base[i] + brightness[i] * arm;
      const glow = core[i];
      pixels[index] =
        glow > 1 && glow + 3 > light
          ? warm[Math.min(7, Math.floor(glow) - 1)]
          : light >= 1
            ? blue[Math.min(8, Math.floor(light) - 1)]
            : stars[index];
      if (target[i] && arm > 0.8 && light > 6) {
        const point = (clusters[n] ??= { x: 0, y: 0 });
        point.x = (index % w) + 0.5;
        point.y = Math.floor(index / w) + 0.5;
        n++;
      }
    }
    clusters.length = n;
    ctx.putImageData(image, 0, 0);
  }
  render(0);
  return { render, clusters };
}

export function drawStars(canvas: HTMLCanvasElement, reading = false) {
  const scale = Math.max(2, canvas.clientWidth / 560, canvas.clientHeight / 460);
  const w = (canvas.width = Math.round(canvas.clientWidth / scale));
  const h = (canvas.height = Math.round(canvas.clientHeight / scale));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = reading ? '#000' : '#030609';
  ctx.fillRect(0, 0, w, h);

  const textOffset = Math.min(w * 0.27, h * 0.26);
  const textWidth = Math.min(350 / scale, w * 0.47);
  const textHeight = Math.min(h / 2 - 8, (canvas.clientWidth <= 560 ? 370 : 265) / scale);
  const stars = ['#243658', '#426293', '#82bad6', '#ffd1ab', '#d2f6ff'];
  for (let i = 0; i < (w * h) / 145; i++) {
    const x = Math.floor(Math.random() * w);
    const y = Math.floor(Math.random() * h);
    const behindText = reading
      ? Math.abs(x - w / 2) < textWidth && Math.abs(y - h / 2) < textHeight
      : y < h / 2 - textOffset && y > h / 2 - textOffset - h * 0.14
        ? Math.abs(x - w / 2) < w * 0.46
        : y > h / 2 + textOffset && y < h / 2 + textOffset + 30 && Math.abs(x - w / 2) < 70;
    if (behindText && Math.random() < 0.8) continue;
    ctx.fillStyle = stars[behindText ? 0 : Math.floor(Math.random() ** 3 * stars.length)];
    if (!behindText && i % 53 === 0) {
      ctx.fillStyle = i % 2 ? '#f59474' : '#6ebede';
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
      ctx.fillStyle = '#fff6db';
    }
    ctx.fillRect(x, y, 1, 1);
  }
  return ctx;
}

export function drawUniverse(canvas: HTMLCanvasElement) {
  const ctx = drawStars(canvas);
  const { width: w, height: h } = canvas;
  return spiralGalaxy(ctx, Math.round(w / 2), Math.round(h / 2), Math.min(w * 0.436, h * 0.4));
}

// Reuse the same star field across successive flights.
export function galaxyFlight(canvas: HTMLCanvasElement, clusters: Cluster[]) {
  const { width, height } = canvas;
  const cx = width / 2,
    cy = height / 2;
  function pickTarget(points: typeof clusters) {
    return points[Math.floor(Math.random() * points.length)] ?? { x: cx, y: cy };
  }
  let target = pickTarget(clusters);
  function transfer() {
    const from = target;
    const nearbyLimit = Math.min(width, height) * 0.18;
    const distant = clusters.filter((p) => Math.hypot(p.x - target.x, p.y - target.y) > nearbyLimit);
    target = pickTarget(distant.length ? distant : clusters.filter((p) => p !== target));
    const dx = target.x - from.x;
    const dy = target.y - from.y;
    // Bend towards the galactic centre, perpendicular to the line between systems.
    const side = dx * (cy - from.y) - dy * (cx - from.x) < 0 ? -1 : 1;
    return (t: number) => {
      const u = t * t * (3 - 2 * t);
      const bend = side * u * (1 - u);
      const focus = { x: from.x + dx * u - dy * bend, y: from.y + dy * u + dx * bend };
      // Keep the focus moving through the widest point of the zoom.
      const distance = 2 * t - 1;
      const progress = Math.sqrt(0.03 + 0.97 * distance ** 2);
      draw(progress, focus, (1 - distance ** 2) ** 2);
    };
  }
  const backdrop = document.createElement('canvas');
  backdrop.width = width;
  backdrop.height = height;
  backdrop.getContext('2d')!.drawImage(canvas, 0, 0);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const stars = Array.from({ length: 240 }, () => ({
    angle: Math.random() * Math.PI * 2,
    depth: Math.random(),
  }));

  function draw(progress: number, focus = target, offset = (1 - Math.min(1, progress / 0.72)) ** 3) {
    const zoom = Math.exp(4 * progress ** 2);
    const x = cx + (focus.x - cx) * offset;
    const y = cy + (focus.y - cy) * offset;
    ctx.fillStyle = '#030609';
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = Math.max(0, 1 - progress ** 3 * 2);
    ctx.drawImage(backdrop, x - focus.x * zoom, y - focus.y * zoom, width * zoom, height * zoom);

    const light = Math.sin(Math.PI * progress);
    ctx.globalAlpha = light;
    const radius = 8 + Math.min(width, height) * progress ** 3;
    const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
    halo.addColorStop(0, '#fff6db');
    halo.addColorStop(0.08, '#88eaff');
    halo.addColorStop(0.36, '#3966b099');
    halo.addColorStop(1, '#10193700');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#fff6db';
    ctx.fillRect(Math.round(x) - 4, Math.round(y), 9, 1);
    ctx.fillRect(Math.round(x), Math.round(y) - 4, 1, 9);

    ctx.globalAlpha = light * progress;
    ctx.strokeStyle = '#bcf5ff';
    ctx.beginPath();
    for (const star of stars) {
      const distance = (star.depth + progress ** 2) % 1;
      const r = distance ** 3 * Math.max(width, height);
      const dx = Math.cos(star.angle) * r,
        dy = Math.sin(star.angle) * r;
      const tail = 1 - 0.18 * progress ** 2;
      ctx.moveTo(x + dx * tail, y + dy * tail);
      ctx.lineTo(x + dx, y + dy);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  return { draw, transfer };
}
