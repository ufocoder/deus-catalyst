import { onCleanup, onMount } from 'solid-js';
import type { Game } from '../game/createGame';
import { captions, finale, type Ending } from '../render/finale';

export default function Finale({
  game,
  scene,
  stage,
  onReady,
}: {
  game: Game;
  scene: Ending;
  stage?: number;
  onReady?: (canvas: HTMLCanvasElement) => void;
}) {
  let canvas!: HTMLCanvasElement;
  const compact = scene === 'teaching' || scene === 'village';
  onMount(() => {
    const draw = finale(
      canvas.getContext('2d')!,
      scene,
      game.planet(),
      game.decisions(),
      game.biology(),
      game.stats(),
      !game.survived(),
      stage,
    );
    draw(0);
    onReady?.(canvas);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      if (!document.hidden) draw((performance.now() - start) / 1000);
    }, 100);
    onCleanup(() => clearInterval(id));
  });
  return (
    <canvas
      class="finale"
      ref={canvas}
      width={compact ? 260 : 400}
      height="180"
      role="img"
      aria-label={captions[scene]}
    />
  );
}
