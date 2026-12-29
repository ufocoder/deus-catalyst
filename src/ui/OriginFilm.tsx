import { onCleanup, onMount } from 'solid-js';
import { msg } from '../locales/index.ts';
import { ease } from '../render/hazardLight';
import { hash } from '../render/noise';
import { motionCaption } from '../game/colonyMotion';
import { originPainter } from '../render/originFilm';
import { originCaption, type OriginFilm as Scene } from '../game/originFilms';
import type { AppearanceFrame } from '../render/visualChange';

export default function OriginFilm(props: { frame: AppearanceFrame; name: string } &
  ({ scene: Scene } | { scene: 'colony-motion'; motion: number })) {
  let canvas!: HTMLCanvasElement;
  onMount(() => {
    const ctx = canvas.getContext('2d')!;
    const subject = document.createElement('canvas');
    const scene = props.scene;
    const render = originPainter(subject.getContext('2d')!, scene, props.frame, props.scene === 'colony-motion' ? props.motion : undefined);
    const [title, first, second] = props.scene === 'colony-motion'
      ? motionCaption(props.motion) : originCaption(props.scene, props.frame.specimen.chemistry);
    const ocean = scene === 'ocean';
    const delay = ocean || scene === 'birth' ? 2.2 : 1.1;
    const stars = Array.from({ length: 138 }, (_, i) => [hash(i, 1), hash(i, 2), hash(i, 3), hash(i, 4) * 6]);
    const start = performance.now();
    let request = 0;
    let last = -Infinity;

    function paint(t: number) {
      // Keep the 720 × 960 composition centred, extending the sky to the viewport edges.
      const scale = Math.min(canvas.width / 720, canvas.height / 960);
      const w = canvas.width / scale, h = canvas.height / scale;
      ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2 - 480 * scale);
      const pullback = ease((t - delay) / 1.4);
      const y = 448 - 82 * pullback;
      const sky = ctx.createRadialGradient(0, y, 100, 0, y, 394);
      sky.addColorStop(0, '#123454');
      sky.addColorStop(1, '#05070d');
      ctx.fillStyle = sky;
      ctx.fillRect(-w / 2, 480 - h / 2, w, h);
      ctx.fillStyle = '#a6d4ff';
      for (const [u, v, r, phase] of stars) {
        const x = (u - .5) * w, row = 480 + (v - .5) * h;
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
      function line(text: string, row: number, font: number, color: string, opacity: number, bold = false) {
        ctx.globalAlpha = opacity;
        ctx.fillStyle = color;
        ctx.font = (bold ? 'bold ' : '') + font + 'px Arial, sans-serif';
        ctx.fillText(text, 0, row, 660);
      }
      line(Array.from(props.name.toUpperCase()).join(' '), 73, 17, '#9cc5dd', .9, true);
      if (ocean) line(msg.transitions.origins.rain, 792, 27, '#c7deea', ease(t * 3) * (1 - ease((t - 1.6) / .6)));
      line(title, 729, 53, '#f1f9ff', pullback, true);
      const reveal = ease((t - delay - .9) / .8);
      line(first, 789, 27, '#bacbdc', reveal);
      line(second, 827, 27, '#bacbdc', reveal);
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
      const ratio = Math.min(2, window.devicePixelRatio);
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
  return <canvas ref={canvas} aria-hidden="true" style={{ width: '100vw', height: '100dvh' }} />;
}
