import { onCleanup, onMount } from 'solid-js';
import { msg } from '../locales/index.ts';
import { drawMerger, mergerDuration, type Merger } from '../render/planetMerger';

export default function PlanetMerger(props: { merger: Merger; paused: boolean }) {
  let canvas!: HTMLCanvasElement;
  let replay: () => void;
  onMount(() => {
    const draw = drawMerger(canvas.getContext('2d')!, props.merger);
    let elapsed = 0, last = 0, frame = 0;
    function tick(now: number) {
      if (props.paused || document.hidden || !canvas.getClientRects().length || document.querySelector('dialog[open]')) {
        last = now;
      } else if (now - last >= 1000 / 30) {
        elapsed = Math.min(mergerDuration, elapsed + Math.min(now - last, 80) / 1000);
        last = now;
        draw(elapsed);
      }
      if (elapsed < mergerDuration) frame = requestAnimationFrame(tick);
    }
    replay = () => {
      cancelAnimationFrame(frame);
      draw(0);
      elapsed = 0;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) draw(mergerDuration);
    else replay();
    onCleanup(() => cancelAnimationFrame(frame));
  });
  return (
    <button class="planet-merger" type="button" onClick={() => replay()}
      title={msg.sceneView.replayCollision} aria-label={msg.sceneView.replayCollision}>
      <canvas ref={canvas} width="400" height="180" aria-hidden="true" />
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <path d="M3 3v6h6M3 9a7 7 0 1 1 1 5" />
      </svg>
    </button>
  );
}
