import { victoryGlow } from '../render/victory';
import { sceneMedium } from '../game/settlements';
import type { Future } from '../game/heritage';
import { finaleCast, heritagePainter } from '../render/heritage';
import { renderPixels } from '../render/pixelScene';
import { sunsetLaunch } from '../render/sunsetLaunch';
import sunsetURL from '../render/launchSunset.webp';
import { familyMemory } from '../game/tradition';
import { natureFinale } from '../render/natureFinale';
import type { Destiny } from '../game/civilizations';
import { msg } from '../locales/index.ts';
import { createEffect, createSignal, on, onCleanup, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { captions, finale, type Ending } from '../render/finale';
import { futureShots, natureShots, shotsFor, type Shot } from '../render/finaleShots';
import { wandererScene } from '../render/wanderers';
import { stellarAscent, ascentDuration } from '../render/stellarAscent';
import { digitalScene } from '../render/digital';

type FinaleProps = {
  game: Game;
  scene: Ending;
  legacy?: boolean;
  destiny?: Destiny;
  future?: Future;
  stage?: number;
  onReady?: (canvas: HTMLCanvasElement) => void;
};

export function finaleReel({ game, scene, legacy, destiny, future, stage }: FinaleProps) {
  const medium = sceneMedium(game.origin(), game.biology());
  const shots = future ? futureShots(future, medium) : destiny ? natureShots(destiny, medium) : shotsFor(scene, game.planet(), legacy, game.biology(), finaleCast(game));
  let ascent: Shot | undefined;
  if (scene === 'wanderers' && !destiny && !future) {
    const specimen = { home: game.origin(), biology: game.biology(), chemistry: game.decisions(),
      stage: 10, phase: 0, intellect: game.stats().intellect, kind: 'creature' as const, title: '' };
    const duration = ascentDuration(specimen);
    ascent = { ...msg.finaleScenes.ascent, duration, stillTime: duration - 5.6,
      smooth: true, paint: stellarAscent(specimen) };
    shots.splice(legacy ? 0 : 1, 0, ascent);
  }
  // Load during the memories. Keep the procedural launch if the backdrop is unavailable.
  const sunset = scene === 'flight' && medium === 'land' && !destiny && !future ? new Image() : undefined;
  if (sunset) {
    sunset.src = sunsetURL;
    shots[0].stillTime = 5.5;
    shots[0].smooth = true;
  }
  function basePainter(context: CanvasRenderingContext2D, shot?: Shot) {
    if (sunset?.complete && sunset.naturalWidth && shot === shots[0])
      return renderPixels(context, sunsetLaunch(sunset, game.planet())(finaleCast(game)));
    if (shot?.perform) {
      const rhythm = future === 'dawn' ? familyMemory(game.history()).rhythm : undefined;
      return renderPixels(context, shot.perform(finaleCast(game), rhythm, medium));
    }
    if (shot?.heritage) return heritagePainter(context, game, shot.heritage);
    if (destiny && !future && !shot?.paint) return natureFinale(context, game, destiny);
    return finale(context, scene, game.planet(), game.decisions(), game.biology(), game.stats(),
      !game.survived(), stage, shot);
  }
  function painter(context: CanvasRenderingContext2D, shot?: Shot) {
    const draw = basePainter(context, shot);
    return game.screen() === 'flight' ? victoryGlow(context, draw) : draw;
  }
  return { shots, painter, ascent };
}

export default function Finale(props: FinaleProps) {
  const { game, scene, onReady } = props;
  const { shots, painter } = finaleReel(props);
  let canvas!: HTMLCanvasElement;
  const compact = scene === 'teaching' || scene === 'village';
  const gallery = shots.length > 1 && game.screen() === 'flight';
  const family = scene === 'digital' && digitalScene(game.planet(), game.biology()) === 'dialogue';
  const sails = scene === 'wanderers' && wandererScene(game.planet(), game.biology()) === 'octopus';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const [reduced, setReduced] = createSignal(motion.matches);
  const updateMotion = () => setReduced(motion.matches);
  motion.addEventListener('change', updateMotion);
  onCleanup(() => motion.removeEventListener('change', updateMotion));
  // After the film, leave the last frame in the gallery until the player selects another.
  const [shotIndex, setShotIndex] = createSignal(gallery ? shots.length - 1 : scene === 'wanderers' && !props.future && !props.destiny ? shots.length - 1 : 0);
  const changeShot = (by: number) => setShotIndex((i) => (i + by + shots.length) % shots.length);
  const caption = () => shots[shotIndex()]?.caption ?? captions[scene];
  createEffect(
    on([shotIndex, reduced], ([index, still]) => {
      const context = canvas.getContext('2d')!;
      const draw = painter(context, shots[index]);
      const stillTime = shots[index]?.stillTime ?? (family || scene === 'garden' || scene === 'wanderers' ? 6 : scene === 'single' ? 9.5 : 0);
      draw(still || gallery ? stillTime : 0);
      onReady?.(canvas);
      if (still || gallery) return;
      let elapsed = 0;
      let last = performance.now();
      const smooth = family || sails || scene === 'engineers' || scene === 'garden' || shots[index]?.smooth;
      const id = window.setInterval(() => {
        const now = performance.now();
        // Never skip the rest of a scene after a background tab resumes.
        const delta = Math.min(now - last, 250);
        last = now;
        if (document.hidden) return;
        elapsed += delta;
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
        </div>
      </Show>
    </>
  );
}
