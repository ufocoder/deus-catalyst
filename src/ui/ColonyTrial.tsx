import { createEffect, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import { boards, cells, link } from '../game/colony';
import { centres, drawColony } from '../render/colony';
import { formatText, msg } from '../locales/index.ts';
import { playEffect } from '../soundEffects';
import type { TrialProps } from './EvolutionTrial';
import ResultIcon from './ResultIcon';
import StableText from './StableText';
import './evolutionTrial.css';

const copy = msg.trials.colony;

export default function ColonyTrial(props: TrialProps) {
  const { game } = props;
  const { start, end } = boards[Math.floor(Math.random() * boards.length)];
  const [path, setPath] = createSignal([start]);
  const [early, setEarly] = createSignal(false);
  const [gain, setGain] = createSignal<number>();
  const done = () => gain() !== undefined;
  const blocked = () => !done() && !cells.some(i => ['advance', 'complete'].includes(link(path(), i, end)));
  let canvas!: HTMLCanvasElement;

  function move(i: number) {
    const result = link(path(), i, end);
    if (done() || result === 'invalid') return;
    setEarly(result === 'early');
    if (result === 'early') return playEffect('retry');
    setPath(previous => [...previous, i]);
    if (result === 'complete') {
      setGain(props.solve(3));
      playEffect('life');
    } else playEffect('choice');
  }

  onMount(() => {
    window.scrollTo(0, 0);
    const c = canvas.getContext('2d')!;
    let time = 0;
    const draw = () => drawColony(c, game.decisions(), path(), end, time);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return createEffect(draw);
    draw();
    const timer = window.setInterval(() => {
      if (document.hidden || game.panel() || canvas.closest('[inert]') || document.querySelector('dialog[open]')) return;
      time += 1 / 24;
      draw();
    }, 1000 / 24);
    onCleanup(() => clearInterval(timer));
  });

  return <section class="legacy-screen first-cell discovery evolution-trial journey-trial">
    <header class="cell-intro">
      <div class="eyebrow">{game.names().planet}</div>
      <h1>{copy.title}</h1>
      <p>{copy.task}</p>
    </header>
    <figure class="cell-portrait">
      <div class="journey-map colony-map" data-origin={path().at(-1)}>
        <canvas ref={canvas} width="360" height="240" role="img" aria-label={copy.title} />
        <Show when={!done()}>
          <For each={centres}>{({ x, y }, index) =>
            <button type="button" data-custom-sound style={{ left: x / 3.6 + '%', top: y / 2.4 + '%' }}
              aria-label={formatText(copy.cell, { row: Math.floor(index() / 3) + 1, col: index() % 3 + 1 }) +
                (index() === end ? ' · ' + copy.star : '')}
              data-link={link(path(), index(), end)} disabled={link(path(), index(), end) === 'invalid'} onClick={() => move(index())} />
          }</For>
        </Show>
      </div>
    </figure>
    <div class="cell-summary episode-actions">
      <div class="journey-steps" aria-label={copy.title}>
        <For each={cells}>{i => <span classList={{ reached: i < path().length }} />}</For>
        <b>{path().length} / {cells.length}</b>
      </div>
      <p role="status" classList={{ danger: blocked() || early() }}>
        <StableText variants={[copy.hint, copy.blocked, copy.early, copy.success]}>
          {done() ? copy.success : blocked() ? copy.blocked : early() ? copy.early : copy.hint}
        </StableText>
      </p>
      <Show when={!done()} fallback={<>
        <button class="primary-action" onClick={props.resume}>{msg.rare.continue}<ResultIcon name="next" /></button>
        <div class="trial-gain">{msg.indicators.stats.vitality.short} · {gain() ? '+' + gain() : msg.rare.limit}</div>
      </>}>
        <button class="trial-undo" disabled={path().length < 2}
          onClick={() => { setEarly(false); setPath(p => p.slice(0, -1)); }}>← {msg.trials.rescue.undo}</button>
        <button class="trial-skip" onClick={() => game.finishTrial(0)}>{msg.trials.skip} · {msg.trials.safe}</button>
      </Show>
    </div>
  </section>;
}
