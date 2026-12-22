import type { Future } from '../game/heritage';
import { finaleCast, heritagePainter } from '../render/heritage';
import { renderPixels } from '../render/pixelScene';
import { familyMemory } from '../game/tradition';
import { natureFinale } from '../render/natureFinale';
import type { Destiny } from '../game/civilizations';
import { msg } from '../locales/index.ts';
import { createEffect, createSignal, on, onCleanup, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { captions, finale, type Ending } from '../render/finale';
import { futureShots, natureShots, shotsFor, type Shot } from '../render/finaleShots';
import { wandererScene } from '../render/wanderers';
import { digitalScene } from '../render/digital';

export default function Finale({
  game,
  scene,
  legacy,
  destiny,
  future,
  stage,
  onReady,
}: {
  game: Game;
  scene: Ending;
  legacy?: boolean;
  destiny?: Destiny;
  future?: Future;
  stage?: number;
  onReady?: (canvas: HTMLCanvasElement) => void;
}) {
  let canvas!: HTMLCanvasElement;
  const compact = scene === 'teaching' || scene === 'village';
  const shots = future ? futureShots(future) : destiny ? natureShots(destiny) : shotsFor(scene, game.planet(), legacy, game.biology());
  const gallery = shots.length > 1 && game.screen() === 'flight';
  const family = scene === 'digital' && digitalScene(game.planet(), game.biology()) === 'dialogue';
  const sails = scene === 'wanderers' && wandererScene(game.planet(), game.biology()) === 'octopus';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const [reduced, setReduced] = createSignal(motion.matches);
  const updateMotion = () => setReduced(motion.matches);
  motion.addEventListener('change', updateMotion);
  onCleanup(() => motion.removeEventListener('change', updateMotion));
  // Only the victory gallery includes the prologue about the ancestors’ ship.
  const [shotIndex, setShotIndex] = createSignal(!gallery && scene === 'wanderers' ? 1 : 0);
  let fill: HTMLDivElement | undefined;
  const [hidden, setHidden] = createSignal(document.hidden);
  if (gallery) {
    const visibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', visibility);
    onCleanup(() => document.removeEventListener('visibilitychange', visibility));
  }
  const changeShot = (by: number) => setShotIndex((i) => (i + by + shots.length) % shots.length);
  const caption = () => shots[shotIndex()]?.caption ?? captions[scene];
  function painter(context: CanvasRenderingContext2D, shot?: Shot) {
    if (shot?.perform) {
      const rhythm = future === 'dawn' ? familyMemory(game.history()).rhythm : undefined;
      return renderPixels(context, shot.perform(finaleCast(game), rhythm));
    }
    if (shot?.heritage) return heritagePainter(context, game, shot.heritage);
    if (destiny && !future && !shot?.paint) return natureFinale(context, game, destiny);
    return finale(context, scene, game.planet(), game.decisions(), game.biology(), game.stats(),
      !game.survived(), stage, shot);
  }
  createEffect(
    on([shotIndex, reduced], ([index, still]) => {
      const context = canvas.getContext('2d')!;
      const draw = painter(context, shots[index]);
      const stillTime = shots[index]?.stillTime ?? (family || scene === 'garden' || scene === 'wanderers' ? 6 : scene === 'single' ? 9.5 : 0);
      draw(still ? stillTime : 0);
      onReady?.(canvas);
      if (still) return;
      // Use the CSS timeline for both the canvas and the switch to the next shot.
      const timer = fill?.getAnimations()[0];
      let elapsed = 0;
      let last = performance.now();
      const smooth = family || sails || scene === 'engineers' || scene === 'garden' || shots[index]?.smooth;
      const id = window.setInterval(() => {
        const now = performance.now();
        // Never skip the rest of a scene after a background tab resumes.
        const delta = Math.min(now - last, 250);
        last = now;
        if (document.hidden || (gallery && document.querySelector('dialog[open]'))) return;
        elapsed = typeof timer?.currentTime === 'number' ? timer.currentTime : elapsed + delta;
        if (gallery && elapsed >= shots[index].duration * 1000) return changeShot(1);
        draw(elapsed / 1000);
      }, scene === 'single' ? 1000 / 24 : smooth ? 50 : 100);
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
      <Show when={gallery}>
        <div class="finale-views">
          <button type="button" aria-label={msg.finale.previous} onClick={() => changeShot(-1)}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M11 2 5 8l6 6" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </button>
          <span aria-live={reduced() ? 'polite' : 'off'}>
            {shots[shotIndex()].name}
          </span>
          <button type="button" aria-label={msg.finale.next} onClick={() => changeShot(1)}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M5 2l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </button>
          <Show when={!reduced() && shots[shotIndex()]} keyed>
            {(shot) => (
              <div class="finale-timer" aria-hidden="true" classList={{ paused: hidden() }}>
                <div ref={fill} style={{ 'animation-duration': `${shot.duration}s` }} />
              </div>
            )}
          </Show>
        </div>
      </Show>
    </>
  );
}
