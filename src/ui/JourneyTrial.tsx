import { createEffect, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import { crossingLength, crossingMove, lessonPath } from '../game/journeys';
import { trialStat } from '../game/evolutionTrials';
import { formatText, msg } from '../locales/index.ts';
import { crossingPoint, journeyRenderer, landmarks } from '../render/journeys';
import { playEffect } from '../soundEffects';
import type { TrialProps } from './EvolutionTrial';
import ResultIcon from './ResultIcon';
import StableText from './StableText';
import './evolutionTrial.css';

const { lesson, rescue } = msg.trials;
const directions = [rescue.up, rescue.straight, rescue.down];
const rows = [0, 1, 2];
const place = ({ x, y }: { x: number; y: number }) => ({ left: x / 4.8 + '%', top: y / 3.2 + '%' });

export default function JourneyTrial(props: TrialProps) {
  const { game, kind } = props;
  const teaching = kind === 'lesson';
  const copy = teaching ? lesson : rescue;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const path = lessonPath(), mirror = Math.random() < .5;
  const [route, setRoute] = createSignal([1]);
  const [phase, setPhase] = createSignal<'intro' | 'watch' | 'follow'>('intro');
  const [position, setPosition] = createSignal(0);
  const [wrong, setWrong] = createSignal(-1);
  const [warning, setWarning] = createSignal('');
  const [gain, setGain] = createSignal<number>();
  const done = () => gain() !== undefined;
  const turn = () => route().length - 1;
  const lane = () => route()[turn()];
  const progress = () => teaching ? Math.min(path.length, Math.floor(position())) : turn();
  const variants = teaching ? [lesson.watch, lesson.follow, lesson.mistake, lesson.success]
    : [rescue.hint, rescue.blocked, rescue.danger, rescue.success];
  const hint = () => !teaching ? rescue.hint : phase() === 'follow' ? lesson.follow : lesson.watch;
  let canvas!: HTMLCanvasElement;
  let elapsed = 0, moved = -1, childPosition = 0;

  function follow() {
    childPosition = 0;
    setPosition(0);
    setPhase('follow');
  }

  function showPath() {
    setWarning('');
    setWrong(-1);
    if (reduced && phase() === 'watch' && position() === path.length) return follow();
    setPosition(reduced ? (phase() === 'watch' ? position() + 1 : 1) : 0);
    setPhase('watch');
  }

  function solve() {
    setGain(props.solve(4));
    playEffect('life');
  }

  function choose(i: number) {
    if (phase() !== 'follow' || done()) return;
    if (path[position()] !== i) {
      setWrong(i);
      setWarning(lesson.mistake);
      return;
    }
    setWrong(-1);
    setWarning('');
    setPosition(n => n + 1);
    moved = elapsed;
    if (position() === path.length) solve();
    else playEffect('choice');
  }

  function move(to: number) {
    if (done() || warning() === rescue.blocked) return;
    const result = crossingMove(route(), to, mirror);
    if (result === 'danger') return setWarning(rescue.danger);
    moved = elapsed;
    setRoute(previous => [...previous, to]);
    setWarning(result === 'blocked' ? rescue.blocked : '');
    if (result === 'safe') solve();
    else playEffect('choice');
  }

  function undo() {
    setWarning('');
    moved = -1;
    setRoute(previous => previous.slice(0, -1));
  }

  onMount(() => {
    window.scrollTo(0, 0);
    const renderer = journeyRenderer(canvas.getContext('2d')!, game.appearanceFrame().specimen);
    function draw() {
      const t = reduced ? 1 : elapsed;
      const travel = reduced ? 1 : Math.min(1, (elapsed - moved) / .48);
      if (teaching) {
        const demo = phase() !== 'follow';
        const step = position() + (done() ? 1 : 0);
        renderer.lesson(t, path, demo || reduced ? step : childPosition, demo, wrong());
      } else renderer.rescue(t, route(), mirror, travel);
    }
    if (reduced) return createEffect(draw);
    let last = performance.now();
    draw();
    const timer = window.setInterval(() => {
      const now = performance.now(), dt = Math.min(.1, (now - last) / 1000);
      last = now;
      if (document.hidden || game.panel() || canvas.closest('[inert]') || document.querySelector('dialog[open]')) return;
      elapsed += dt;
      if (phase() === 'watch') {
        setPosition(n => n + dt * 1.15);
        if (position() >= path.length + 1) follow();
      } else if (phase() === 'follow') {
        childPosition = Math.min(position() + (done() ? 1 : 0), childPosition + dt * 3);
      }
      draw();
    }, 1000 / 24);
    onCleanup(() => clearInterval(timer));
  });

  function showLabel() {
    if (phase() === 'intro') return lesson.show;
    if (reduced && phase() === 'watch') return position() === path.length ? lesson.start : lesson.step;
    return lesson.again;
  }

  return <section class="legacy-screen first-cell discovery evolution-trial journey-trial">
    <header class="cell-intro">
      <div class="eyebrow">{game.names().species}</div>
      <h1>{copy.title}</h1>
      <p>{copy.task}</p>
    </header>
    <figure class="cell-portrait">
      <div class="journey-map">
        <canvas ref={canvas} width="480" height="320" role="img" aria-label={copy.title} />
        <Show when={teaching && !done()}>
          <For each={landmarks}>{(p, i) =>
            <button type="button" class="landmark" style={place(p)} disabled={phase() !== 'follow'}
              aria-label={formatText(lesson.point, { number: i() + 1 })} onClick={() => choose(i())} />}
          </For>
        </Show>
        <Show when={!teaching && !done()}>
          <For each={rows}>{row =>
            <button type="button" class="passage" style={place(crossingPoint(turn() + 1, row))}
              aria-hidden="true" tabIndex={-1} disabled={Math.abs(row - lane()) > 1 || warning() === rescue.blocked}
              onClick={() => move(row)} />}
          </For>
        </Show>
      </div>
    </figure>
    <div class="cell-summary episode-actions">
      <div class="journey-steps" aria-label={copy.title}>
        <For each={teaching ? path : Array.from({ length: crossingLength })}>{(_, i) =>
          <span classList={{ reached: i() < progress() }} />}
        </For>
        <b>{progress()} / {teaching ? path.length : crossingLength}</b>
      </div>
      <p role="status" classList={{ danger: !!warning() }}>
        <StableText variants={variants}>{done() ? copy.success : warning() || hint()}</StableText>
      </p>
      <Show when={!done()} fallback={<>
        <button class="primary-action" onClick={props.resume}>{msg.rare.continue}<ResultIcon name="next" /></button>
        <div class="trial-gain">{msg.indicators.stats[trialStat[kind]].short} · {gain() ? '+' + gain() : msg.rare.limit}</div>
      </>}>
        <Show when={teaching} fallback={<>
          <div class="trial-row">
            <For each={directions}>{(name, i) =>
              <button disabled={warning() === rescue.blocked || !rows.includes(lane() + i() - 1)}
                onClick={() => move(lane() + i() - 1)}>{name}</button>}
            </For>
          </div>
          <button class="trial-undo" disabled={!turn()} onClick={undo}>← {rescue.undo}</button>
        </>}>
          <button class="primary-action" onClick={showPath}>{showLabel()}<ResultIcon name="next" /></button>
        </Show>
        <button class="trial-skip" onClick={() => game.finishTrial(0)}>{msg.trials.skip} · {msg.trials.safe}</button>
      </Show>
    </div>
  </section>;
}
