import { createSignal, onCleanup, onMount, Show } from 'solid-js';
import { formatText, msg } from '../locales/index.ts';
import { evolutionHistory } from '../game/evolutionHistory';
import { pose } from './AncestralPortrait';
import { playedHistory } from '../game/civilHistory';
import { civilPainter } from '../render/civilPainter';
import type { Game } from '../game/createGame';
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
  const names = g.names(), history = playedHistory(g,'','');
  const frames = evolutionHistory(home, g.biologyRoute(), g.biologyChoices(), g.lineage(), true);
  const shared = { duration: 2.8, stillTime: 1.8 };
  const ancestors: Clip[] = frames.map(frame => ({
    ...shared, label: frame.lost ? msg.ancestry.lost : frame.heir ? msg.ancestry.heir : frame.cell ? text.cell : text.body,
    caption: frame.form + ' · ' + frame.choice, size: [180,180],
    start: c => {
      const specimen = pose(g, frame);
      return t => paint(c, specimen, t);
    },
  }));
  return [
    ...ancestors,
    { ...shared, label: text.mind, caption: names.species, size: [260, 180],
      start: c => finale(c, 'teaching', g.planet(), chemistry, biology, stats, false) },
    ...history.eras.filter(item => item.scene !== 'ending').map((item): Clip => ({
      ...shared, label:item.title, caption:item.caption,
      start: c => civilPainter(c,g,history,item.scene),
    })),
  ];
}

export default function EndingFilm(props: {
  game: Game;
  reel: ReturnType<typeof finaleReel>;
  title: string;
  finish: () => void;
  short?: boolean;
}) {
  const { game, reel } = props;
  const clips: Clip[] = [
    ...memories(game).map(clip => props.short ? { ...clip, duration: 2 } : clip),
    ...(props.short ? reel.shots.slice(-1) : reel.shots).map(shot => ({
      label: props.title, caption: shot.caption, duration: props.short ? 4 : shot.duration, stillTime: shot.stillTime,
      start: (c: CanvasRenderingContext2D) => {
        const draw = reel.painter(c, shot);
        return props.short ? (t: number) => draw(Math.min(shot.duration, t + Math.max(0, shot.stillTime - 2))) : draw;
      },
    })),
    { label: text.beginning, caption: formatText(text.star, game.names()),
      duration: props.short ? 5 : 11, stillTime: 8, start: c => {
        const pullback = homecoming(c.canvas, game);
        return props.short ? t => pullback(Math.min(10, t * 2)) : pullback;
      } },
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
