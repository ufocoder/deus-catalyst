import { For, Show, onMount } from 'solid-js';
import type { Game } from '../game/createGame';
import { evolutionHistory } from '../game/evolutionHistory';
import { msg } from '../locales/index.ts';
import { formatAge } from '../presentation';
import { paint } from '../render/paint';

export default function EvolutionTrail(props: { game: Game; compact?: boolean }) {
  const g = props.game;
  const frames = evolutionHistory(g.origin(), g.biologyRoute(), g.biologyChoices(), g.lineage(), props.compact);
  return <ol class="evolution-trail" aria-label={msg.actions.history}>
    <For each={frames}>{frame => {
      let canvas!: HTMLCanvasElement;
      onMount(() => paint(canvas.getContext('2d')!, {
        home: g.origin(), chemistry: g.decisions(), biology: frame.biology, title: frame.form,
        kind: frame.cell ? 'cell' : 'creature', cellTurn: frame.cellTurn,
        stage: frame.stage, phase: frame.phase, intellect: frame.intellect,
        portrait: true, solitary: true, moment: 'portrait',
      }, 1.2));
      return <li>
        <canvas ref={canvas} width="180" height="180" aria-hidden="true" />
        <div>
          <small>{formatAge(frame.age)}{frame.medium && ' · ' + frame.medium}</small>
          <strong>{frame.form}</strong>
          <span>{frame.event} · {frame.choice}</span>
          <Show when={frame.learning && !props.compact}>
            <small>{msg.lineageView.learning} {frame.intellect}/100</small>
          </Show>
        </div>
      </li>;
    }}</For>
  </ol>;
}
