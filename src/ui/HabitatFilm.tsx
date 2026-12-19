import { msg } from '../locales/index.ts';
import { onCleanup, onMount } from 'solid-js';
import type { HabitatScene } from '../morphology';
import type { SpecimenState } from '../render/specimen';
import { W, H } from '../render/habitatFilm/landscape';
import { firstFlight } from '../render/habitatFilm/flight';
import { firstShore } from '../render/habitatFilm/shore';

export default function HabitatFilm(props: {
  scene: HabitatScene;
  specimen: SpecimenState;
  finish: () => void;
}) {
  let canvas!: HTMLCanvasElement;
  const shore = props.scene === 'first-shore';
  onMount(() => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const paint = (shore ? firstShore : firstFlight)(ctx, props.specimen);
    const start = performance.now();
    let frame = -1;
    let request = 0;
    function tick(now: number) {
      const elapsed = Math.max(0, now - start) / 1000;
      if (elapsed >= 10) return props.finish();
      const next = Math.floor(elapsed * 30);
      if (next !== frame) {
        paint(elapsed);
        frame = next;
      }
      request = requestAnimationFrame(tick);
    }
    request = requestAnimationFrame(tick);
    onCleanup(() => cancelAnimationFrame(request));
  });
  return <canvas ref={canvas} class="habitat-film" width={W} height={H} role="img"
    aria-label={shore ? msg.habitatFilm.shore : msg.habitatFilm.flight} />;
}
