import { msg, formatText } from '../locales/index.ts';
import { createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { decisive } from '../game/recovery';
import ChoiceEffects from './ChoiceEffects';
import StatMeter from './StatMeter';

type Forecast = {
  label: string;
  next: { scores: number[] };
  duration: number;
  risks: number[];
  failure?: string;
  warning?: string;
  support?: string;
};

export default function DecisionControls(props: {
  game: Game;
  options: Forecast[];
  scores: number[];
  labels: string[];
  descriptions: string[];
  icons: string[];
  target: number;
  apply: (choice: number) => void;
}) {
  const g = props.game;
  const [hint, setHint] = createSignal<number>();
  const timedOut = (i: number) => props.options[i].duration >= g.planet().remaining;
  const critical = (j: number) => props.scores[j] < props.target &&
    decisive(props.options, o => !!o.failure || o.duration >= g.planet().remaining, o => o.risks.includes(j));
  function deltas(i: number) {
    return props.scores.map((v, j) => timedOut(i) ? 0 : props.options[i].next.scores[j] - v);
  }
  function choose(i: number) {
    if (g.panel() || g.deathCause() || !props.options[i]) return;
    setHint(undefined);
    g.motion.play(i, deltas(i), () => props.apply(i));
  }
  onMount(() => {
    function key(e: KeyboardEvent) {
      if (!document.querySelector('.control-panel')?.getClientRects().length) return;
      if (!document.querySelector('dialog[open]') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing && /^[1-4]$/.test(e.key))
        choose(+e.key - 1);
    }
    window.addEventListener('keydown', key);
    onCleanup(() => window.removeEventListener('keydown', key));
  });
  return (
    <aside class="control-panel">
      <section class="decision-area choices">
        <For each={props.options}>{(o, i) =>
          <button class="choice" onClick={() => choose(i())} aria-keyshortcuts={String(i() + 1)}
            classList={{ selected: g.motion.pending()?.index === i(), 'choice--wait': i() === 3,
              hazardous: g.showForecasts && (!!o.failure || timedOut(i())) }}>
            <span class="choice-index">{i() + 1}</span>
            <span>
              {o.label}
              <Show when={g.showForecasts && (o.failure || o.support || timedOut(i()))}>
                <small class="choice-risk" classList={{ support: !!o.support && !o.failure && !timedOut(i()) }}>
                  {timedOut(i()) ? msg.decisionControls.timeout : o.warning || (o.failure
                    ? (o.risks.length ? formatText(msg.status.defeatRisks, { risks: o.risks.map(j => props.labels[j]).join(', ') }) : msg.status.defeat)
                    : o.support)}
                </small>
              </Show>
            </span>
            <Show when={g.showForecasts}>
              <ChoiceEffects icons={props.icons} labels={props.labels} deltas={deltas(i())} wait={i() === 3} />
            </Show>
          </button>
        }</For>
      </section>
      <div class="stats-row">
        <For each={props.labels}>{(name, i) =>
          <StatMeter critical={critical(i())} icon={props.icons[i()]} label={name} target={props.target} value={props.scores[i()]}
            motion={g.motion} index={i()} open={hint() === i()}
            onToggle={() => setHint(hint() === i() ? undefined : i())} onClose={() => setHint(undefined)} />
        }</For>
        <Show when={props.labels.some((_, j) => critical(j))}>
          <p class="stat-warning" role="status">{msg.statMeter.warning}</p>
        </Show>
        <div id="stat-description">
          <Show when={hint() !== undefined}>{props.descriptions[hint()!]}</Show>
        </div>
      </div>
    </aside>
  );
}
