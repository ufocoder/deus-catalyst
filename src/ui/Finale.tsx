import { msg } from '../locales/index.ts';
import { createEffect, createSignal, on, onCleanup, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { captions, finale, shotsFor, type Ending } from '../render/finale';
import { wandererCaptions, wandererScene } from '../render/wanderers';
import { digitalCaptions, digitalScene } from '../render/digital';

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
  const shots = shotsFor(scene, game.planet());
  const [shotIndex, setShotIndex] = createSignal(0);
  const changeShot = (by: number) => setShotIndex((i) => (i + by + shots.length) % shots.length);
  const caption = () => {
    if (shots.length) return shots[shotIndex()].caption;
    if (scene === 'wanderers') {
      const variant = wandererScene(game.planet(), game.biology());
      return variant === 'wanderers' ? captions.wanderers : wandererCaptions[variant];
    }
    if (scene !== 'digital') return captions[scene];
    return digitalCaptions[digitalScene(game.planet(), game.biology())];
  };
  createEffect(
    on(shotIndex, (index) => {
      const draw = finale(
        canvas.getContext('2d')!,
        scene,
        game.planet(),
        game.decisions(),
        game.biology(),
        game.stats(),
        !game.survived(),
        stage,
        index,
      );
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const stillTime = shots[index]?.stillTime ?? (scene === 'wanderers' ? 6 : scene === 'single' ? 9.5 : 0);
      draw(reduced ? stillTime : 0);
      onReady?.(canvas);
      if (reduced) return;
      const start = performance.now();
      const id = window.setInterval(() => {
        if (!document.hidden) draw((performance.now() - start) / 1000);
      }, scene === 'single' ? 1000 / 24 : 100);
      onCleanup(() => clearInterval(id));
    }),
  );
  return (
    <>
      <canvas
        class="finale"
        ref={canvas}
        width={compact ? 260 : 400}
        height="180"
        role="img"
        aria-label={caption()}
      />
      <Show when={shots.length > 1 && game.screen() === 'flight'}>
        <div class="finale-views">
          <button type="button" aria-label={msg.finale.previous} onClick={() => changeShot(-1)}>
            ‹
          </button>
          <span aria-live="polite">
            {shots[shotIndex()].name} · {shotIndex() + 1}/{shots.length}
          </span>
          <button type="button" aria-label={msg.finale.next} onClick={() => changeShot(1)}>
            ›
          </button>
        </div>
      </Show>
    </>
  );
}
