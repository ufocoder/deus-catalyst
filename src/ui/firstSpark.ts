import { blue, warm, galaxyPixelSize } from '../render/galaxyPixels';
import './firstSpark.css';

const density = Float32Array.from({ length: 2049 }, (_, i) => Math.exp(3.1 * (i / 1024 - 2)));

// Project the tilted disk once per size. Only the light changes between frames.
function prepareSpark(canvas: HTMLCanvasElement) {
  const parent = canvas.parentElement!;
  const scale = galaxyPixelSize(parent.clientWidth, parent.clientHeight);
  const width = canvas.width = Math.max(1, Math.round(canvas.clientWidth / scale));
  const height = canvas.height = Math.max(1, Math.round(canvas.clientHeight / scale));
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(width, height);
  const pixels = new Uint32Array(image.data.buffer);
  const phaseX = new Float32Array(pixels.length);
  const phaseY = new Float32Array(pixels.length);
  const dust = new Float32Array(pixels.length);
  const light = new Float32Array(pixels.length);
  const core = new Float32Array(pixels.length);
  const flare = new Float32Array(pixels.length);
  let seed = 812;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const size = width * .45;

  for (let i = 0; i < pixels.length; i++) {
    const x = (i % width - Math.round(width / 2)) / size;
    const y = (Math.floor(i / width) - Math.round(height / 2)) / size;
    const u = x - .19 * y;
    const v = (y + .19 * x) / .4;
    const r = Math.hypot(u, v);
    if (r > 1.08) continue;

    const grain = random();
    const phase = 3 * Math.atan2(v, u) + 7 * Math.log(r + .13) + Math.sin(u * 19 + v * 5) * .24;
    phaseX[i] = Math.cos(phase);
    phaseY[i] = Math.sin(phase);
    const fade = Math.min(1, (1.08 - r) * 2.4, (.49 - Math.abs(y)) * 16);
    dust[i] = fade * (1.4 - r + 2.8 * grain ** 4);
    light[i] = fade * (2.6 + 2.6 * random());

    // A compact hot core with four streaks, distinct from the mature galaxy.
    const ray = Math.exp(-Math.min(Math.abs(x), Math.abs(y)) * 150 - Math.abs(x) * 4 - Math.abs(y) * 7);
    const heat = 11 * Math.exp(-Math.hypot(x, y * 1.18) * 14);
    core[i] = heat + grain + 6 * ray;
    flare[i] = .21 * heat + 3 * ray;
  }

  return (time: number) => {
    // Both documents share the same 12-second cycle, including during the crossfade.
    const phase = (time % 12000) / 12000 * 2 * Math.PI;
    const dx = Math.cos(phase), dy = Math.sin(phase);
    const pulse = Math.sin(phase * 4);
    for (let i = 0; i < pixels.length; i++) {
      const ridge = phaseX[i] * dx + phaseY[i] * dy;
      const arm = dust[i] + light[i] * density[Math.round((ridge + 1) * 1024)];
      const glow = core[i] + pulse * flare[i];
      pixels[i] = glow > 1 && glow + 3 > arm
        ? warm[Math.min(warm.length - 1, Math.floor(glow) - 1)]
        : arm >= 1 ? blue[Math.min(blue.length - 1, Math.floor(arm) - 1)] : 0;
    }
    ctx.putImageData(image, 0, 0);
  };
}

export function animateSpark(canvas: HTMLCanvasElement) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let draw = prepareSpark(canvas);
  let frame = 0;
  let last = 0;
  function tick(now: number) {
    if (now - last >= 1000 / 30 - 1) {
      draw(performance.timeOrigin + now);
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    last = performance.now();
    draw(motion.matches ? 0 : performance.timeOrigin + last);
    if (!motion.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function resize() {
    draw = prepareSpark(canvas);
    resume();
  }
  resume();
  window.addEventListener('resize', resize);
  motion.addEventListener('change', resume);
  document.addEventListener('visibilitychange', resume);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    motion.removeEventListener('change', resume);
    document.removeEventListener('visibilitychange', resume);
  };
}
