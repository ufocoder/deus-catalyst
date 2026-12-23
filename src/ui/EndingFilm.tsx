import { createSignal, onCleanup, onMount, Show } from 'solid-js';
import { formatText, msg } from '../locales/index.ts';
import { bodyForm, speciesName } from '../morphology';
import { civicStyle } from '../game/civicStyle';
import type { Game } from '../game/createGame';
import { cityscape } from '../render/city';
import { communityLandscape } from '../render/livingWorld';
import { finale } from '../render/finale';
import { paint } from '../render/paint';
import { homecoming } from '../render/homecoming';
import { ease } from '../render/hazardLight';
import type { finaleReel } from './Finale';
import './endingFilm.css';

const text = msg.cinema;
type Clip = {
  label: string;
  caption: string;
  duration: number;
  stillTime: number;
  size?: [number, number];
  start: (c: CanvasRenderingContext2D) => (time: number) => void;
};

function memories(g: Game): Clip[] {
  const home = g.origin(), chemistry = g.decisions(), biology = g.biology(), stats = g.stats();
  const names = g.names(), society = g.city()?.society, fate = g.fate();
  const body = biology.slice(0, 4);
  const first = { home, title: '', chemistry, intellect: 0, phase: 0, solitary: true };
  const shared = { duration: 3.6, stillTime: 1.8 };
  return [
    { ...shared, label: text.cell, caption: names.planet, size: [180, 180],
      start: c => t => paint(c, { ...first, kind: 'cell', biology: [], stage: 0 }, t) },
    { ...shared, label: text.body, caption: speciesName(bodyForm(home, body)), size: [180, 180],
      start: c => t => paint(c, { ...first, kind: 'creature', biology: body, stage: 1 }, t) },
    { ...shared, label: text.mind, caption: names.species, size: [260, 180],
      start: c => finale(c, 'teaching', g.planet(), chemistry, biology, stats, false) },
    { ...shared, label: text.village, caption: names.settlement, size: [260, 180],
      start: c => finale(c, 'village', g.planet(), chemistry, biology, stats, false, 5) },
    { ...shared, label: text.cities, caption: names.civilization, size: society && !fate ? [320, 260] : [260, 180],
      start: c => {
        if (society && !fate) return cityscape(c, g.planet(), society.path, society.levels, biology,
          undefined, true, 0, civicStyle(g.foundation()?.charter?.kind));
        const village = finale(c, 'village', g.planet(), chemistry, biology, stats, false);
        return t => {
          village(t);
          if (fate) communityLandscape(c, t, fate.path, fate.choices.length + 16);
        };
      } },
  ];
}

export default function EndingFilm(props: {
  game: Game;
  reel: ReturnType<typeof finaleReel>;
  title: string;
  finish: () => void;
}) {
  const { game, reel } = props;
  const clips: Clip[] = [
    ...memories(game),
    ...reel.shots.map(shot => ({
      label: props.title, caption: shot.caption, duration: shot.duration, stillTime: shot.stillTime,
      start: (c: CanvasRenderingContext2D) => reel.painter(c, shot),
    })),
    { label: text.beginning, caption: formatText(text.star, game.names()),
      duration: 11, stillTime: 8, start: c => homecoming(c.canvas, game) },
  ];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const [still, setStill] = createSignal(motion.matches);
  const [paused, setPaused] = createSignal(false);
  const [index, setIndex] = createSignal(0);
  const last = () => index() === clips.length - 1;
  let dialog!: HTMLDialogElement, canvas!: HTMLCanvasElement, frame!: HTMLDivElement;
  let elapsed = 0, previous = 0;
  let paintFrame: (seconds: number) => void;

  function render() {
    const clip = clips[index()];
    paintFrame(still() ? clip.stillTime : elapsed);
    frame.style.opacity = String(still() ? 1 : ease(Math.min(elapsed, clip.duration - elapsed) / .55));
  }

  function start(reset = true) {
    if (reset) elapsed = 0;
    previous = performance.now();
    const clip = clips[index()];
    [canvas.width, canvas.height] = clip.size ?? [400, 180];
    paintFrame = clip.start(canvas.getContext('2d')!);
    render();
  }

  function next() {
    if (last()) return props.finish();
    setIndex(i => i + 1);
    setPaused(false);
    start();
  }

  onMount(() => {
    dialog.showModal();
    start();
    function motionChanged() {
      setStill(motion.matches);
      setPaused(false);
      start();
    }
    function resize() {
      if (last()) start(false);
    }
    function visibility() { previous = performance.now(); }
    let animation: number;
    function tick() {
      animation = requestAnimationFrame(tick);
      const now = performance.now();
      if (paused() || still() || document.hidden) { previous = now; return; }
      // Match the display refresh during the pullback. Keep the pixel scenes at 24 fps.
      if (!last() && now - previous < 1000 / 24 - 1) return;
      const delta = Math.min(now - previous, 250);
      previous = now;
      elapsed += delta / 1000;
      if (elapsed >= clips[index()].duration) next();
      else render();
    }
    animation = requestAnimationFrame(tick);
    motion.addEventListener('change', motionChanged);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', visibility);
    onCleanup(() => {
      cancelAnimationFrame(animation);
      motion.removeEventListener('change', motionChanged);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', visibility);
      dialog.close();
    });
  });

  return <dialog ref={dialog} class="ending-film" aria-label={text.title}
    onCancel={e => { e.preventDefault(); props.finish(); }}
    onKeyDown={e => {
      if (e.key === 'ArrowRight' && !e.repeat) { e.preventDefault(); next(); }
    }}>
    <div class="film-frame" ref={frame} classList={{ 'film-sky': last() }}>
      <canvas ref={canvas} aria-hidden="true" />
      <div class="film-caption" aria-live="polite">
        <div>{clips[index()].label}</div>
        <p>{clips[index()].caption}</p>
      </div>
    </div>
    <div class="film-controls">
      <Show when={!still()}>
        <button onClick={() => setPaused(v => !v)}>{paused() ? text.resume : text.pause}</button>
      </Show>
      <Show when={!last()}>
        <button onClick={next}>{text.next} ›</button>
      </Show>
      <button onClick={props.finish}>{text.skip} →</button>
    </div>
  </dialog>;
}
