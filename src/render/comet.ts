import { hash } from './noise';

// Draw on top of a clean planet frame. A pending encounter stops short of impact.
export function drawComet(ctx: CanvasRenderingContext2D, radius: number, progress: number, count: number, pending: boolean) {
  const scale = Math.min(ctx.canvas.width, ctx.canvas.height) / 160;
  const r = radius / scale;
  ctx.save();
  ctx.translate(Math.floor(ctx.canvas.width / 2), Math.floor(ctx.canvas.height / 2));
  ctx.scale(scale, scale);
  let opacity = 1;
  function dot(x: number, y: number, color: string, alpha: number, size = 1) {
    ctx.globalAlpha = alpha * opacity;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), size, size);
  }
  for (let i = 0; i < count; i++) {
    const t = Math.max(0, (progress - i * .09) / .56);
    const k = count === 1 ? 1 : .58;
    const travel = pending ? (1 - t) / (1 + t * 1.8) : 1 - t ** 1.45;
    const x = -r * .42 + i * 6 - (pending ? r * .42 : 0) - 48 * travel;
    const y = -r * .42 - i * 5 - (pending ? r * .39 : 0) - 39 * travel;
    const hit = !pending && t >= 1;
    const fade = pending ? Math.min(1, (1 - progress) * 5) : hit ? Math.max(0, 1 - (t - 1) * 2.2) : 1;
    if (!fade) continue;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, k * (hit ? 36 : 14));
    glow.addColorStop(0, '#fffddd');
    glow.addColorStop(.24, hit ? '#ffb452ed' : '#81eaffaa');
    glow.addColorStop(1, hit ? '#ff510000' : '#437aff00');
    ctx.globalAlpha = fade;
    ctx.fillStyle = glow;
    ctx.fillRect(-80, -80, 160, 160);
    if (hit) {
      const spread = (1 - fade) * 25 * k;
      for (let j = 0; j < 72; j++) {
        const a = j * Math.PI / 36;
        const distance = spread * (j % 3 ? 1 : hash(j, i) * 1.6);
        dot(x + Math.cos(a) * distance, y + Math.sin(a) * distance * .75,
          j % 3 ? '#ffac50' : '#fffad4', fade);
      }
      continue;
    }
    opacity = pending ? fade : 1;
    for (let j = 0; j < 36; j++) {
      const u = j / 36;
      const tail = (1 - u) * k;
      const tx = x - j * k, ty = y - j * k * .81;
      dot(tx, ty, '#76caff', tail * .55, Math.ceil(3 * tail));
      dot(tx, ty, '#eaffff', tail);
      const drift = (hash(j, i) - .5) * (4 + 12 * u);
      dot(tx + drift, ty - drift, j % 3 ? '#85ddff' : '#ffba6c', 1 - u);
    }
    const size = Math.round(3 * k);
    for (let j = -size; j <= size; j++)
      for (let l = -size; l <= size; l++) {
        const d = Math.hypot(j, l) / size;
        if (d <= 1) dot(x + j, y + l, d < .7 ? '#ffffed' : '#a9efff', 1);
      }
  }
  ctx.restore();
}
