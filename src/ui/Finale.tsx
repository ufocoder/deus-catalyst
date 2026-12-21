import { natureFinale } from '../render/natureFinale';
import type { Destiny } from '../game/civilizations';
import { msg } from '../locales/index.ts';
import { createEffect, createSignal, on, onCleanup, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { captions, finale, type Ending } from '../render/finale';
import { shotsFor } from '../render/finaleShots';
import { wandererCaptions, wandererScene } from '../render/wanderers';
import { digitalCaptions, digitalScene } from '../render/digital';

export function NatureFinale(props: { game: Game; destiny: Destiny; onReady: (canvas: HTMLCanvasElement) => void }) {
  let canvas!: HTMLCanvasElement;
  createEffect(() => {
    const draw = natureFinale(canvas.getContext('2d')!, props.game, props.destiny);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let elapsed = 0;
    let last = performance.now();
    draw(5);
    props.onReady(canvas);
    const timer = window.setInterval(() => {
      const now = performance.now();
      if (!motion.matches && !document.hidden && !document.querySelector('dialog[open]')) {
        elapsed += Math.min(160, now - last) / 1000;
        draw(5 + elapsed);
      }
      last = now;
    }, 75);
    onCleanup(() => clearInterval(timer));
  });
  return <canvas class="finale" ref={canvas} width="400" height="180" role="img"
    aria-label={msg.culture.destinies[props.destiny].caption} />;
}

export default function Finale({
  game,
  scene,
  legacy,
  stage,
  onReady,
}: {
  game: Game;
  scene: Ending;
  legacy?: boolean;
  stage?: number;
  onReady?: (canvas: HTMLCanvasElement) => void;
}) {
  let canvas!: HTMLCanvasElement;
  const compact = scene === 'teaching' || scene === 'village';
  const shots = shotsFor(scene, game.planet(), legacy, game.biology());
  const gallery = shots.length > 1 && game.screen() === 'flight';
  const family = scene === 'digital' && digitalScene(game.planet(), game.biology()) === 'dialogue';
  const sails = scene === 'wanderers' && wandererScene(game.planet(), game.biology()) === 'octopus';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const [reduced, setReduced] = createSignal(motion.matches);
  const updateMotion = () => setReduced(motion.matches);
  motion.addEventListener('change', updateMotion);
  onCleanup(() => motion.removeEventListener('change', updateMotion));
  const [shotIndex, setShotIndex] = createSignal(0);
  let fill: HTMLDivElement | undefined;
  const [hidden, setHidden] = createSignal(document.hidden);
  if (gallery) {
    const visibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', visibility);
    onCleanup(() => document.removeEventListener('visibilitychange', visibility));
  }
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
    on([shotIndex, reduced], ([index, still]) => {
      const draw = finale(
        canvas.getContext('2d')!,
        scene,
        game.planet(),
        game.decisions(),
        game.biology(),
        game.stats(),
        !game.survived(),
        stage,
        shots[index],
      );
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
            {shots[shotIndex()].name} · {shotIndex() + 1}/{shots.length}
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
