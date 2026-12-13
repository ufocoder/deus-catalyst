import type { SpecimenState } from './specimen';
import { paint } from './paint';
// Sample the actual membrane and contents before the fatal choice. Adjacent
// pixels initially travel together, then separate as each fragment dissolves.
export function rupture(ctx: CanvasRenderingContext2D, state: SpecimenState, done: () => void) {
  paint(ctx, state, 0, true);
  const pixels = ctx.getImageData(0, 0, 180, 180).data;
  const particles: {
    x: number;
    y: number;
    dx: number;
    dy: number;
    vx: number;
    vy: number;
    delay: number;
    driftX: number;
    driftY: number;
    color: string;
    alpha: number;
    life: number;
  }[] = [];
  const count = state.chemistry[18] === 0 ? 2 : state.chemistry[18] === 2 ? 4 : 1;
  const centers = Array.from({ length: count }, (_, j) => {
    const angle = (2 * Math.PI * j) / count;
    const orbit = count === 1 ? 0 : count === 2 ? 40 : 43;
    return { x: 90 + orbit * Math.cos(angle), y: 90 + orbit * Math.sin(angle) + Math.sin(j) * 2 };
  });
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  for (let k = 0; k < pixels.length; k += 4) {
    if (!pixels[k + 3]) continue;
    const x = (k / 4) % 180,
      y = Math.floor(k / 720);
    const dist = (c: (typeof centers)[number]) => (x - c.x) ** 2 + (y - c.y) ** 2;
    const center = centers.reduce((a, b) => (dist(a) < dist(b) ? a : b));
    const dx = x - center.x,
      dy = y - center.y;
    const angle = Math.atan2(dy, dx);
    const shard = Math.floor((angle + Math.PI) * 3.2);
    const direction = shard / 3.2 - Math.PI + 0.15 + 0.32 * Math.sin(shard * 17);
    const speed = 15 + 16 * Math.sin(shard * 7) ** 2;
    const [r, g, b, a] = pixels.subarray(k, k + 4);
    const bright = Math.max(r, g, b) > 130;
    particles.push({
      x,
      y,
      dx,
      dy,
      vx: Math.cos(direction) * speed,
      vy: Math.sin(direction) * speed,
      delay: 0.18 + 0.12 * Math.sin(shard * 3) ** 2 + Math.random() * 0.04,
      driftX: (Math.random() - 0.5) * 53,
      driftY: (Math.random() - 0.5) * 53,
      color: 'rgb(' + r + ',' + g + ',' + b + ')',
      alpha: a / 255,
      life: (bright ? 0.68 : 0.38) + Math.random() * 0.29,
    });
  }

  const start = performance.now();
  let frame = 0;
  function draw(now: number) {
    const t = clamp((now - start) / 2100);
    ctx.clearRect(0, 0, 180, 180);
    const pulse = -0.09 * Math.sin(Math.min(1, t / 0.28) * Math.PI) ** 2;
    for (const p of particles) {
      if (t >= p.life) continue;
      const split = clamp((t - p.delay) / 0.67);
      const burst = 1 - (1 - split) ** 3;
      const drift = split ** 1.4;
      const x = p.x + p.dx * pulse + p.vx * burst + p.driftX * drift;
      const y = p.y + p.dy * pulse + p.vy * burst + p.driftY * drift + drift * 6;
      ctx.globalAlpha = p.alpha * clamp((p.life - t) / 0.22);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
    ctx.globalAlpha = 1;
    if (t < 1) frame = requestAnimationFrame(draw);
    else done();
  }
  draw(start);
  return () => cancelAnimationFrame(frame);
}
