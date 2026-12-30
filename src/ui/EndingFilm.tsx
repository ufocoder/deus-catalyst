import { createSignal, onCleanup, onMount, Show } from 'solid-js';
import { formatText, msg } from '../locales/index.ts';
import { rememberedTurns, memoryNotes } from '../game/retrospective';
import { systemAt, startingConditions } from '../world';
import { draw } from '../render/planet';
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

function memories(g: Game, short = false): Clip[] {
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
  if (short) {
    const initial = systemAt(home,0);
    const young = startingConditions(initial);
    const planet: Clip = {
      ...shared, label: text.beginning, caption: names.planet, size: [200,200],
      start: c => t => draw(c,200,200,[],young,'origins',initial,false,[],t*.16,1,true,true),
    };
    const colony = g.history().some(e => e.trial === 'colony' && e.trialWon);
    const saved = g.history().some(e => e.trial === 'rescue' && e.trialWon);
    const selected = rememberedTurns(frames).map(i => {
      const frame = frames[i], clip = ancestors[i];
      if (frame.heir) return { ...clip, caption: msg.pioneers.survivor };
      if (i === frames.length-1 && !frame.cell) return { ...clip, label: names.species, caption: saved ? msg.pioneers.guide : clip.caption };
      if (!frame.cell && colony) return { ...clip, caption: msg.pioneers.rescue };
      return clip;
    });
    const cities = history.eras.filter(item => item.scene === 'settlement' || item.scene === 'growth');
    const workshop = history.workshop;
    return [planet, ...selected, ...cities.map((item): Clip => ({
      ...shared, label: item.scene === 'growth' && workshop === 1 ? msg.pioneers.scout : item.title,
      caption: item.scene === 'growth' && workshop != null && workshop < 3
        ? [msg.pioneers.shared, item.caption, msg.pioneers.kept][workshop] : item.caption,
      start: c => civilPainter(c,g,history,item.scene),
    }))];
  }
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
  passenger?: boolean;
}) {
  const { game, reel } = props;
  const endingShots = props.short
    ? reel.shots.filter((shot, i) => shot === reel.ascent || i === reel.shots.length - 1)
    : reel.shots;
  const clips: Clip[] = [
    ...memories(game, props.short),
    ...endingShots.map(shot => ({
      label: shot.name || props.title, caption: props.passenger && shot === reel.shots.at(-1)
        ? formatText(msg.pioneers.traveller, game.names()) : shot.caption, duration: props.short && shot !== reel.ascent ? 4 : shot.duration, stillTime: shot.stillTime,
      start: (c: CanvasRenderingContext2D) => {
        const draw = reel.painter(c, shot);
        return props.short && shot !== reel.ascent ? (t: number) => draw(Math.min(shot.duration, t + Math.max(0, shot.stillTime - 2))) : draw;
      },
    })),
    ...(props.short ? [] : [{ label: text.beginning, caption: formatText(text.star, game.names()),
      duration: 11, stillTime: 8, start: (c: CanvasRenderingContext2D) => homecoming(c.canvas, game) }]),
  ];
  if (props.short) {
    // When joining an inhabited planet the missing portraits leave more time for each real scene.
    const historyClips = clips.slice(0, -endingShots.length);
    for (const clip of historyClips) clip.duration = 12.6 / historyClips.length;
  }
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
    if (reset) {
      elapsed = 0;
      const town = game.foundation();
      document.dispatchEvent(new CustomEvent('deus-memory', { detail:
        memoryNotes(town?.way ?? 'engineer', game.biology(), town?.choices ?? [], index()) }));
    }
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
    <div class="film-frame" ref={frame} classList={{ 'film-sky': last() && !props.short }}>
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
