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
const senseIcons = {
  light: 'M1 7h2V5h2V3h8v2h2v2h2v4h-2v2h-2v2H5v-2H3v-2H1zm2 1v2h2v2h2v1h4v-1h2v-2h2V8h-2V6h-2V5H7v1H5v2zm4-1h4v4H7z',
  chemical: 'M2 5h2V3h3v2H5v2h2v2H5v2H3V9h2V7H2zm7-3h3v2h-2v2h2v3h-2v2H8V8h2V7H8V4h1zm5 3h2v3h-2zm-1 5h2v2h-2zM3 13h12v2H3z',
  wave: 'M1 8h2v2H1zm3-3h2v8H4zm4-3h2v14H8zm4 3h2v8h-2zm3 3h2v2h-2z',
};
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
    else {
      setFeedback(spikes ? membrane.toxic : membrane.hungry);
      playEffect('retry');
    }
  }

  function sample(el: HTMLCanvasElement, item: Target) {
    const specimen = game.appearanceFrame().specimen;
    createEffect(() => senseSample(el, specimen, item, mode()));
  }

  function guess(answer: Target) {
    setAnswer(answer);
    if (!revealed()) return playEffect('retry');
    if (index() === order.length - 1) solve(4);
    else playEffect('choice');
  }

  const description = () => {
    if (done()) return copy.success;
    if (kind === 'membrane') return feedback() ? (frame().spikes ? membrane.toxic : membrane.hungry) : membrane.hint;
    if (revealed()) return replies[target()];
    return answer() ? senses.wrong : hints[mode()];
  };
  const variations = kind === 'membrane'
    ? [membrane.hint, membrane.hungry, membrane.toxic, membrane.success]
    : [senses.wrong, ...Object.values(hints), ...Object.values(replies), senses.success];

  return <section class="legacy-screen first-cell discovery evolution-trial" classList={{ 'sense-trial': kind === 'senses' }}>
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
        <div class="sense-switch-label" id="sense-switch-label">{senses.switchSense}</div>
        <div class="trial-row trial-modes" role="group" aria-labelledby="sense-switch-label">
          <For each={modes}>{m =>
            <button data-custom-sound aria-pressed={mode() === m} disabled={revealed()} onClick={() => {
              if (mode() !== m) playEffect(m);
              setMode(m);
              setAnswer(undefined);
            }}>
              <svg aria-hidden="true" viewBox="0 0 18 18"><path fill-rule="evenodd" d={senseIcons[m]} /></svg>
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
            <button data-custom-sound disabled={revealed()} classList={{ correct: revealed() && answer() === item, incorrect: !revealed() && answer() === item }}
              onClick={() => guess(item)}>
              <canvas width="252" height="180" aria-hidden="true" ref={el => sample(el, item)} />
              <b>{senses[item]}</b>
              <small>{senses.samples[mode()][item]}</small>
              <Show when={answer() === item}><span aria-hidden="true">{revealed() ? '✓' : '×'}</span></Show>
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
          <button data-custom-sound class="primary-action" onClick={seal}>{membrane.seal}<ResultIcon name="next" /></button>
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
