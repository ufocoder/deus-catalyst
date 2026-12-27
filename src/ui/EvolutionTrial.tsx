import { createEffect, createMemo, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { inheritedSense } from '../game/culture';
import { membraneFrame, senseOrder, targets, trialStat, type Target, type Trial } from '../game/evolutionTrials';
import { msg } from '../locales/index.ts';
import { drawMembrane, senseRenderer, senseSample } from '../render/evolutionTrials';
import { playEffect } from '../soundEffects';
import ResultIcon from './ResultIcon';
import StableText from './StableText';
import './evolutionTrial.css';

const { membrane, senses } = msg.trials;
const modes = ['light', 'chemical', 'wave'] as const;
const hints = { light: senses.lightHint, chemical: senses.chemicalHint, wave: senses.waveHint };
const replies = { food: senses.foodReply, predator: senses.predatorReply, kin: senses.kinReply };

export type TrialProps = {
  game: Game;
  kind: Trial;
  solve: (points: number) => number | undefined;
  resume: () => void;
};

export default function EvolutionTrial(props: TrialProps) {
  const { game, kind } = props;
  const copy = msg.trials[kind];
  const stat = trialStat[kind];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [gain, setGain] = createSignal<number>();
  const [feedback, setFeedback] = createSignal('');
  const [paused, setPaused] = createSignal(reduced);
  const [phase, setPhase] = createSignal(0);
  const frame = createMemo(() => membraneFrame(phase()));
  const [mode, setMode] = createSignal(inheritedSense(game.biology()) ?? 'light');
  const order = senseOrder();
  const [index, setIndex] = createSignal(0);
  const [answer, setAnswer] = createSignal<Target>();
  const target = () => order[index()];
  const revealed = () => answer() === target();
  const done = () => gain() !== undefined;
  let canvas!: HTMLCanvasElement;
  let elapsed = 0, closedAt = 0;

  onMount(() => {
    window.scrollTo(0, 0);
    const c = canvas.getContext('2d')!;
    const drawSense = kind === 'senses' && senseRenderer(c, game.appearanceFrame().specimen);
    function draw() {
      if (drawSense) drawSense(reduced ? 1 : elapsed, target(), mode(), index(), revealed());
      else drawMembrane(c, frame(), phase(), done() ? reduced ? 1 : elapsed - closedAt : 0);
    }
    // Still frames update on keyboard/touch input even with animation disabled.
    createEffect(draw);
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now(), dt = Math.min(.1, (now - last) / 1000);
      last = now;
      if (document.hidden || game.panel() || canvas.closest('[inert]') || document.querySelector('dialog[open]')) return;
      elapsed += dt;
      if (kind === 'membrane' && !paused() && !done()) {
        setPhase(t => t + dt);
        if (feedback() && frame().reward) setFeedback('');
      }
      else if (!reduced && (drawSense || (done() && elapsed - closedAt < 1))) draw();
    }, 1000 / 24);
    onCleanup(() => clearInterval(timer));
  });

  function solve(points: number) {
    closedAt = elapsed;
    setGain(props.solve(points));
    playEffect(kind === 'membrane' ? 'life' : 'contact');
  }

  function seal() {
    const { reward, spikes } = frame();
    if (reward) solve(reward);
    else setFeedback(spikes ? membrane.toxic : membrane.hungry);
  }

  function sample(el: HTMLCanvasElement, item: Target) {
    const specimen = game.appearanceFrame().specimen;
    createEffect(() => senseSample(el, specimen, item, mode()));
  }

  function guess(answer: Target) {
    setAnswer(answer);
    if (!revealed()) return;
    if (index() === order.length - 1) solve(4);
    else playEffect('choice');
  }

  const description = () => {
    if (done()) return copy.success;
    if (kind === 'membrane') return feedback() ? (frame().spikes ? membrane.toxic : membrane.hungry) : membrane.hint;
    if (revealed()) return replies[target()];
    return answer() ? senses.wrong + ' ' + hints[mode()] : hints[mode()];
  };
  const variations = kind === 'membrane'
    ? [membrane.hint, membrane.hungry, membrane.toxic, membrane.success]
    : [...Object.values(hints).map(text => senses.wrong + ' ' + text), ...Object.values(replies), senses.success];

  return <section class="legacy-screen first-cell discovery evolution-trial">
    <header class="cell-intro">
      <div class="eyebrow">{kind === 'membrane' ? game.names().planet : game.names().species}</div>
      <h1>{copy.title}</h1>
      <p>{copy.task}</p>
    </header>
    <figure class="cell-portrait" classList={{ 'membrane-map': kind === 'membrane' }}>
      <canvas ref={canvas} width="320" height={kind === 'membrane' ? 300 : 240} role="img" aria-label={copy.title} />
    </figure>
    <div class="cell-summary episode-actions">
      <Show when={kind === 'membrane'} fallback={<>
        <div class="trial-row trial-modes">
          <For each={modes}>{m =>
            <button aria-pressed={mode() === m} disabled={revealed()} onClick={() => { setMode(m); setAnswer(undefined); }}>
              {senses[m]}
            </button>}
          </For>
        </div>
      </>}>
        <div class="trial-counts">
          <span>{membrane.food} <b>{frame().food} / 5</b></span>
          <span>{membrane.spikes} <b classList={{ danger: !!frame().spikes }}>{frame().spikes}</b></span>
        </div>
        <div class="trial-row">
          <button disabled={done()} onClick={() => { setPaused(p => !p); setFeedback(''); }}>
            {paused() ? membrane.resume : membrane.pause}
          </button>
          <button disabled={done()} onClick={() => { setPaused(true); setPhase(t => t + .38); setFeedback(''); }}>
            {membrane.step}
          </button>
        </div>
      </Show>
      <p role="status" classList={{ danger: !done() && (!!feedback() || (!!answer() && !revealed())) }}>
        <StableText variants={variations}>{description()}</StableText>
      </p>
      <Show when={kind === 'senses'}>
        <div class="trial-row trial-answers">
          <For each={targets}>{item =>
            <button disabled={revealed()} classList={{ correct: revealed() && answer() === item, incorrect: !revealed() && answer() === item }}
              onClick={() => guess(item)}>
              <Show when={answer() !== item}>
                <canvas width="252" height="180" aria-hidden="true" ref={el => sample(el, item)} />
              </Show>
              <span aria-hidden="true">{answer() === item ? revealed() ? '✓' : '×' : ''}</span>
              {senses[item]}
            </button>}
          </For>
        </div>
      </Show>
      <Show when={done()} fallback={
        <Show when={kind === 'membrane'} fallback={
          <Show when={revealed()} fallback={
            <div class="journey-steps sense-progress">
              <For each={order}>{(_, i) => <span classList={{ reached: i() < index(), current: i() === index() }} />}</For>
              <b>{index() + 1} / {order.length}</b>
            </div>
          }>
            <button class="primary-action" onClick={() => { setAnswer(undefined); setIndex(i => i + 1); }}>
              {senses.next}<span>{index() + 1} / {order.length}</span>
            </button>
          </Show>
        }>
          <button class="primary-action" onClick={seal}>{membrane.seal}<ResultIcon name="next" /></button>
        </Show>
      }>
        <button class="primary-action" onClick={props.resume}>{msg.rare.continue}<ResultIcon name="next" /></button>
      </Show>
      <Show when={!done()} fallback={
        <div class="trial-gain">{msg.indicators.stats[stat].short} · {gain() ? '+' + gain() : msg.rare.limit}</div>
      }>
        <button class="trial-skip" onClick={() => game.finishTrial(0)}>{msg.trials.skip} · {msg.trials.safe}</button>
      </Show>
    </div>
  </section>;
}
