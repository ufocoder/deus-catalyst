import type { SpecimenState } from './render/specimen';
import { paint } from './render/paint';
import { rupture } from './render/rupture';
import { createEffect, onCleanup } from 'solid-js';
export default function Specimen(props: SpecimenState) {
  let canvas!: HTMLCanvasElement;
  createEffect(() => {
    const ctx = canvas.getContext('2d', { willReadFrequently: props.kind === 'creature' })!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = { ...props };
    if (state.onRuptureEnd) {
      onCleanup(rupture(ctx, state, state.onRuptureEnd));
      return;
    }
    if (state.moment === 'organic') {
      let id = 0;
      const start = performance.now();
      function animate(now: number) {
        paint(ctx, state, (now - start) / 1150);
        id = requestAnimationFrame(animate);
      }
      animate(start);
      onCleanup(() => cancelAnimationFrame(id));
      return;
    }
    let frame = 0;
    const render = () => {
      if (!document.hidden || !frame) paint(ctx, state, frame++ * (state.moment === 'change' ? 0.05 : state.moment ? 0.028 : 1 / 6));
    };
    render();
    if (!reduced) {
      const timer = window.setInterval(render, state.moment ? 50 : 160);
      onCleanup(() => clearInterval(timer));
    }
  });
  return (
    <div class="landscape specimen">
      <canvas ref={canvas} width="180" height="180" role="img" aria-label={props.title} />
    </div>
  );
}
