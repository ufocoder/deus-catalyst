import { msg } from '../locales/index.ts';
import { onCleanup, onMount } from 'solid-js';
import { filmSeconds, type Film } from '../game/films';
import type { SpecimenState } from '../render/specimen';
import { W, H } from '../render/habitatFilm/landscape';
import { firstFlight } from '../render/habitatFilm/flight';
import { firstShore } from '../render/habitatFilm/shore';
import { evolutionFilm } from '../render/habitatFilm/evolution';
import { societyFilm } from '../render/habitatFilm/society';

export default function HabitatFilm(props: {
  scene: Film;
  specimen: SpecimenState;
  choices?: readonly number[];
  finish: () => void;
}) {
  let canvas!: HTMLCanvasElement;
  const scene = props.scene;
  const habitat = scene === 'first-shore' || scene === 'first-flight';
  const duration = filmSeconds[scene];
  onMount(() => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const paint =
      scene === 'first-shore'
        ? firstShore(ctx, props.specimen)
        : scene === 'first-flight'
          ? firstFlight(ctx, props.specimen)
          : scene === 'gathering' || scene === 'succession' || scene === 'settling'
            ? societyFilm(ctx, props.specimen, scene, props.choices!)
            : evolutionFilm(ctx, props.specimen, scene);
    const start = performance.now();
    let frame = -1;
    let request = 0;
    function tick(now: number) {
      const elapsed = Math.max(0, now - start) / 1000;
      if (elapsed >= duration) return props.finish();
      const next = Math.floor(elapsed * 30);
      if (next !== frame) {
        // Habitat films have ten seconds of keyframes, including the final fade.
        paint(habitat ? (elapsed * 10) / duration : elapsed);
        frame = next;
      }
      request = requestAnimationFrame(tick);
    }
    request = requestAnimationFrame(tick);
    onCleanup(() => cancelAnimationFrame(request));
  });
  return (
    <canvas
      ref={canvas}
      class="habitat-film"
      width={W}
      height={H}
      role="img"
      aria-label={msg.habitatFilm[scene]}
    />
  );
}
