import { onCleanup, onMount } from 'solid-js';
import { ease } from '../render/hazardLight';
import { hash } from '../render/noise';
import { originPainter } from '../render/originFilm';
import type { OriginFilm as Scene } from '../game/originFilms';
import type { AppearanceFrame } from '../render/visualChange';

export default function OriginFilm(props: { frame: AppearanceFrame; name: string } &
  ({ scene: Scene } | { scene: 'colony-motion'; motion: number })) {
  let canvas!: HTMLCanvasElement;
  onMount(() => {
    const ctx = canvas.getContext('2d')!;
    const subject = document.createElement('canvas');
    const scene = props.scene;
    const render = originPainter(subject.getContext('2d')!, scene, props.frame, props.scene === 'colony-motion' ? props.motion : undefined);
    const ocean = scene === 'ocean';
    const delay = ocean || scene === 'birth' ? 2.2 : 1.1;
    const stars = Array.from({ length: 138 }, (_, i) => [hash(i, 1), hash(i, 2), hash(i, 3), hash(i, 4) * 6]);
    const start = performance.now();
    let ratio = 1;
    let request = 0;
    let last = -Infinity;

    function paint(t: number) {
      // Keep the 720 × 760 composition centred, extending the sky to the viewport edges.
      const scale = Math.min(canvas.width / 720, canvas.height / 760);
      const w = canvas.width / scale, h = canvas.height / scale;
      ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2 - 380 * scale);
      const pullback = ease((t - delay) / 1.4);
      const y = 408 - 12 * pullback;
      const sky = ctx.createRadialGradient(0, y, 100, 0, y, 394);
      sky.addColorStop(0, '#123454');
      sky.addColorStop(1, '#030609');
      ctx.fillStyle = sky;
      ctx.fillRect(-w / 2, 380 - h / 2, w, h);
      ctx.fillStyle = '#a6d4ff';
      for (const [u, v, r, phase] of stars) {
        const x = (u - .5) * w, row = 380 + (v - .5) * h;
        ctx.globalAlpha = .15 + r * .42 + .12 * Math.sin(t * 2 + phase);
        ctx.fillRect(x, row, 1 + r, 1 + r);
        if (r > .966) {
          ctx.fillRect(x - 2, row, 6, 1);
          ctx.fillRect(x, row - 2, 1, 6);
        }
      }
      ctx.globalAlpha = 1;

      render(t);
      ctx.imageSmoothingEnabled = false;
      const size = (736 - 136 * pullback) * (ocean ? 1 : .86);
      ctx.drawImage(subject, -size / 2, y - size / 2, size, size);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#9cc5dd';
      ctx.font = 'bold ' + Math.max(17, 11 * ratio / scale) + 'px Arial, sans-serif';
      ctx.fillText(Array.from(props.name.toUpperCase()).join(' '), 0, 52, 660);
      ctx.globalAlpha = 1;
    }

    function tick(now: number) {
      if (now - last >= 1000 / 24) {
        paint(Math.max(0, now - start) / 1000);
        last = now;
      }
      request = requestAnimationFrame(tick);
    }
    const observer = new ResizeObserver(([{ contentRect }]) => {
      ratio = Math.min(2, window.devicePixelRatio);
      canvas.width = Math.max(1, Math.round(contentRect.width * ratio));
      canvas.height = Math.max(1, Math.round(contentRect.height * ratio));
      paint((performance.now() - start) / 1000);
    });
    observer.observe(canvas);
    request = requestAnimationFrame(tick);
    onCleanup(() => {
      cancelAnimationFrame(request);
      observer.disconnect();
    });
  });
  return <canvas ref={canvas} aria-hidden="true" class="origin-film" />;
}
