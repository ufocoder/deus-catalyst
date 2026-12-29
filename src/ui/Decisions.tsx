import { ChoiceLabel, createStrategicWarning } from './StrategicWarning';
import { msg } from '../locales/index.ts';
import { decisive } from '../game/recovery';
import { novaGoal } from '../game/supernova';
import ChoiceEffects from './ChoiceEffects';
import { biologyTargets, chemistryTargets } from '../survival';
import type { Stat } from '../game/types';
import { strategicRisk, turnWarning } from '../game/warnings';
import { turnContext } from '../game/choiceContext';
import { specializationHint } from '../game/formTraits';
import { choiceEffect } from '../game/turn';
import GoalHint from './GoalHint';
import StatMeter from './StatMeter';
import type { Game } from '../game/createGame';
import { createMemo, Show, For } from 'solid-js';
import { biologyStatsAt, descriptions } from '../game/indicators';
import { symbols } from '../presentation';

export default function Decisions(props: { game: Game }) {
  const {
    episode,
    activeStats,
    current,
    path,
    choose,
    wait,
  } = props.game;

  const icons = () => activeStats().map(stat => symbols[stat.id]);
  const labels = () => activeStats().map(stat => stat.short);
  const highlighted = () => activeStats().findIndex(stat => stat.id === props.game.hint());
  const inherited = (i: number) => !props.game.isNova() && props.game.forecasts()[i]?.legacy;
  function formHint(i: number) {
    if (!props.game.showForecasts) return;
    const step = current();
    if (step.chapter === 3 && step.stage === 6 && step.phase === 1)
      return specializationHint(props.game.origin(), props.game.biology(), i);
    const next = props.game.forecasts()[i];
    return [next?.formNote, next?.ecologyNote].filter(Boolean).join(' · ');
  }
  function explanation(i: number) {
    const choice = current().choices[i];
    if (!choice) return;
    if (props.game.showForecasts) return choice.why;
    const effect = choiceEffect(current(), i, props.game.planet(), choice);
    return turnContext(episode(), choice.why, activeStats().map(s => effect[s.id] ?? 0), props.game.choiceDeltas(i));
  }
  const urgentWait = () => props.game.showForecasts &&
    ((episode() === 2 && current().era) || path().slice(-2).filter(i => i === -1).length === 2);
  const { risk, Warning, grouped } = createStrategicWarning(props.game.showForecasts, () => !props.game.isNova() ?
    strategicRisk(labels(), current().choices.map((_, i) => {
      const next = props.game.forecasts()[i];
      const timeout = !next || next.elapsed >= props.game.planet().remaining;
      return { lost: timeout || !!next.reason, early: !timeout && next.early,
        risks: activeStats().flatMap((stat, j) => next?.critical.includes(stat.id) ? [j] : []),
        deltas: props.game.choiceDeltas(i) };
    }), props.game.showForecasts) : undefined);
  function warning(i: number) {
    if (grouped(i)) return;
    const nova = props.game.novaWarnings()[i];
    const next = props.game.forecasts()[i];
    const risks = nova ?? next?.critical ?? [];
    const names = activeStats().filter(s => risks.includes(s.id)).map(s => s.short);
    return turnWarning(next, names, props.game.planet().remaining, props.game.showForecasts);
  }

  return (
    <aside class="control-panel">
      <Warning />
      <section class="decision-area" aria-labelledby="decision-prompt">
        <div class="choices" classList={{ "cell-stage": current().chapter === 2 }}>
          <For each={current().choices}>
            {(choice, i) => (
              <button class="choice" classList={{ selected: props.game.motion.pending()?.index === i(), hazardous: !!warning(i()) }} aria-keyshortcuts={String(i() + 1)} onClick={() => choose(choice)}>
                <span class="choice-index">{i() + 1}</span>
                <span class="choice-text">
                  <ChoiceLabel label={choice.label} warning={warning(i())} />
                  <small class="choice-why">
                    {explanation(i())}
                    <Show when={formHint(i())}>
                      {note => <span class="inherited">{note()}</span>}
                    </Show>
                    <Show when={inherited(i())}>
                      {note => <span class="inherited">{msg.past.heading} · {note()}</span>}
                    </Show>
                  </small>
                </span>
                <Show when={props.game.showForecasts}><ChoiceEffects icons={icons()} labels={labels()} highlighted={highlighted()} deltas={props.game.choiceDeltas(i())} hazardous={!!warning(i())} /></Show>
              </button>
            )}
          </For>
          <button class="choice choice--wait" classList={{ selected: props.game.motion.pending()?.index === current().choices.length, hazardous: !!warning(current().choices.length) }} aria-keyshortcuts={String(current().choices.length + 1)} onClick={wait}>
            <span class="choice-index">{current().choices.length + 1}</span>
            <span class="choice-text">
              <ChoiceLabel label={urgentWait() ? msg.decisions.wait : msg.actions.wait} warning={warning(current().choices.length)} />
            </span>
            <Show when={props.game.showForecasts}><ChoiceEffects icons={icons()} labels={labels()} deltas={[]} wait /></Show>
          </button>
        </div>
      </section>
      <WorldStats game={props.game} strategic={!!risk()} />
    </aside>
  );
}

function WorldStats(props: { game: Game; strategic: boolean }) {
  const { hint, setHint, stats, activeStats } = props.game;
  const targets = createMemo<Partial<Record<Stat, number>>>(() => {
    if (props.game.isNova()) return novaGoal;
    if (props.game.episode() === 1) return chemistryTargets(props.game.stepIndex());
    return biologyTargets(props.game.activeSteps(), props.game.stepIndex());
  });
  const critical = (id: Stat) => {
    if (stats()[id] >= (targets()[id] ?? 0)) return false;
    if (props.game.isNova())
      return decisive(props.game.novaWarnings(), risks => risks.length > 0, risks => risks.includes(id));
    return decisive(props.game.forecasts(), next => !!next.reason || next.elapsed >= props.game.planet().remaining,
      next => next.critical.includes(id));
  };
  const remaining = createMemo(() => {
    const upcoming = props.game.activeSteps().slice(props.game.stepIndex());
    const nextChapter = upcoming.findIndex(step => step.chapter !== upcoming[0].chapter);
    return nextChapter < 0 ? upcoming.length : nextChapter;
  });
  const membrane = () => props.game.episode() === 1 && props.game.stepIndex() >= 15 && props.game.stepIndex() <= 17;
  const previousStats = createMemo(() => props.game.episode() === 2 && props.game.stepIndex() > 0
    ? biologyStatsAt(props.game.activeSteps(), props.game.stepIndex() - 1)
    : activeStats());

  return (
    <div class="stats-row" aria-label={msg.decisions.indicators}>
      <For each={activeStats()}>
        {(stat, i) => (
          <StatMeter
            critical={critical(stat.id)}
            hot={stat.id === 'energy' && !props.game.isNova() && stats().energy >= 80 && stats().stability < 48}
            label={stat.short}
            fullLabel={stat.label} description={descriptions[stat.id]}
            change={props.game.last()?.deltas?.[i()]}
            unlocked={!previousStats().some(previous => previous.id === stat.id)}
            target={targets()[stat.id]}
            icon={symbols[stat.id]}
            motion={props.game.motion} index={i()}
            value={stats()[stat.id]}
            open={hint() === stat.id}
            onToggle={() => setHint(hint() === stat.id ? undefined : stat.id)}
            onClose={() => setHint(undefined)}
          />
        )}
      </For>
      <Show when={props.game.showForecasts && !props.strategic && !props.game.isNova() &&
        (membrane() || remaining() > 0 && remaining() <= 4) &&
        !activeStats().some(({ id }) => critical(id))}>
        <GoalHint labels={activeStats().map(s => s.short)} values={activeStats().map(s => stats()[s.id])}
          targets={activeStats().map(s => targets()[s.id])} remaining={remaining()} />
      </Show>
      <Show when={!props.strategic && activeStats().some(({ id }) => critical(id))}>
        <p class="stat-warning" role="status">{msg.statMeter.warning}</p>
      </Show>
    </div>
  );
}
