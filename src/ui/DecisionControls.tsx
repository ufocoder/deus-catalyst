import { ChoiceLabel, createStrategicWarning } from './StrategicWarning';
import { msg } from '../locales/index.ts';
import { createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { decisive } from '../game/recovery';
import ChoiceEffects from './ChoiceEffects';
import { defeatWarning, strategicRisk } from '../game/warnings';
import { turnContext } from '../game/choiceContext';
import GoalHint from './GoalHint';
import StatMeter from './StatMeter';

type Forecast = {
  label: string;
  next: { scores: number[] };
  duration: number;
  risks: number[];
  failure?: string;
  early?: boolean;
  warning?: string;
  tactic?: string;
  formNote?: string;
};

export default function DecisionControls(props: {
  game: Game;
  remaining: number;
  episode: 4 | 5 | 6;
  options: Forecast[];
  step: { why?: string[]; options: [string, number[], ...unknown[]][] };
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
  const { risk, Warning, grouped } = createStrategicWarning(g.showForecasts, () => strategicRisk(props.labels,
    props.options.slice(0, props.step.options.length).map((o, i) => ({
      lost: !!o.failure || timedOut(i), early: o.early && !timedOut(i), risks: o.risks, deltas: deltas(i),
    })), g.showForecasts));
  const warned = (i: number) => timedOut(i) || (!!props.options[i].failure && !grouped(i));
  function explanation(i: number) {
    if (props.options[i].warning) return props.options[i].warning;
    const option = props.step.options[i];
    if (!option) return; // Waiting has no forecast.
    const why = props.step.why?.[i];
    return turnContext(props.episode, why, option[1], deltas(i)) ?? msg.choiceContext.unchanged;
  }
  function choose(i: number) {
    if (g.panel() || g.deathCause() || !props.options[i]) return;
    setHint(undefined);
    g.motion.play(i, deltas(i), () => props.apply(i));
  }
  onMount(() => {
    function key(e: KeyboardEvent) {
      if (!document.querySelector('.control-panel')?.getClientRects().length) return;
      if (!document.querySelector('dialog[open]') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing && /^[1-9]$/.test(e.key))
        choose(+e.key - 1);
    }
    window.addEventListener('keydown', key);
    onCleanup(() => window.removeEventListener('keydown', key));
  });
  return (
    <aside class="control-panel">
      <Warning />
      <section class="decision-area choices" aria-labelledby="decision-prompt">
        <For each={props.options}>{(o, i) =>
          <button class="choice" onClick={() => choose(i())} aria-keyshortcuts={String(i() + 1)}
            classList={{ selected: g.motion.pending()?.index === i(), 'choice--wait': i() === props.step.options.length,
              hazardous: warned(i()) }}>
            <span class="choice-index">{i() + 1}</span>
            <span>
              <ChoiceLabel label={o.label} warning={warned(i())
                ? defeatWarning(g.showForecasts, o.risks.map(j => props.labels[j]), timedOut(i()) ? msg.decisions.timeout : o.warning)
                : undefined} />
              <Show when={explanation(i())}>
                {text => <small class="choice-why">
                  {text()}
                  <Show when={g.showForecasts && o.formNote}>{note => <span class="inherited">{note()}</span>}</Show>
                  <Show when={o.tactic}> <span class="inherited">{o.tactic}</span></Show>
                </small>}
              </Show>
            </span>
            <Show when={g.showForecasts}>
              <ChoiceEffects icons={props.icons} labels={props.labels} highlighted={hint()} deltas={deltas(i())} hazardous={warned(i())} wait={i() === props.step.options.length} />
            </Show>
          </button>
        }</For>
      </section>
      <div class="stats-row" aria-label={msg.decisions.indicators}>
        <For each={props.labels}>{(name, i) =>
          <StatMeter critical={critical(i())} icon={props.icons[i()]} label={name} target={props.target} value={props.scores[i()]}
            motion={g.motion} index={i()} open={hint() === i()}
            description={props.descriptions[i()]} change={g.last()?.deltas?.[i()]}
            onToggle={() => setHint(hint() === i() ? undefined : i())} onClose={() => setHint(undefined)} />
        }</For>
        <Show when={g.showForecasts && !risk() && props.remaining > 0 && props.remaining <= 4 && !props.labels.some((_, j) => critical(j))}>
          <GoalHint labels={props.labels} values={props.scores} targets={props.labels.map(() => props.target)} remaining={props.remaining} />
        </Show>
        <Show when={!risk() && props.labels.some((_, j) => critical(j))}>
          <p class="stat-warning" role="status">{msg.statMeter.warning}</p>
        </Show>
      </div>
    </aside>
  );
}
