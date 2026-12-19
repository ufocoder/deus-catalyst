import { msg } from '../locales/index.ts';
import { decisive } from '../game/recovery';
import { novaGoal } from '../game/supernova';
import ChoiceEffects from './ChoiceEffects';
import { biologyTargets, inheritanceGoal, metabolismGoal } from '../survival';
import type { Stat } from '../game/types';
import type { AftermathScene } from '../game/aftermath';
import StatMeter from './StatMeter';
import type { Game } from '../game/createGame';
import { createMemo, Show, For } from 'solid-js';
import { biologyStatsAt, descriptions } from '../game/indicators';
import { symbols } from '../presentation';
import { bodyForm, movementOptions, speciesName } from '../morphology';

const hazards: Partial<Record<AftermathScene, string>> = {
  heat: msg.decisions.heat, dilute: msg.decisions.dilute, fragments: msg.decisions.fragments,
  energy: msg.decisions.energy, vapor: msg.decisions.vapor, frost: msg.decisions.frost,
  drought: msg.decisions.drought, ice: msg.decisions.ice, greenhouse: msg.decisions.greenhouse,
  escape: msg.decisions.escape, empty: msg.decisions.empty,
  leak: msg.decisions.leak, division: msg.decisions.division, mutation: msg.decisions.mutation,
  starvation: msg.decisions.starvation, rupture: msg.decisions.rupture,
  uniform: msg.decisions.uniform, impact: msg.decisions.impact, radiation: msg.decisions.radiation,
};

export default function Decisions(props: { game: Game }) {
  const {
    biology,
    episode,
    origin,
    activeStats,
    current,
    path,
    choose,
    wait,
  } = props.game;

  const icons = () => activeStats().map(stat => symbols[stat.id]);
  const labels = () => activeStats().map(stat => stat.short);
  const urgentWait = () => props.game.showForecasts &&
    ((episode() === 2 && current().era) || path().slice(-2).filter(i => i === -1).length === 2);
  function warning(i: number) {
    if (!props.game.showForecasts) return;
    const nova = props.game.novaWarnings()[i];
    if (nova?.length) return [msg.decisions.risk, ...activeStats().filter(s => nova.includes(s.id)).map(s => s.short)].join(' · ');
    const next = props.game.forecasts()[i];
    if (!next) return;
    if (next.elapsed >= props.game.planet().remaining) return msg.decisions.timeout;
    if (next.critical.length) {
      const risks = activeStats().filter(stat => next.critical.includes(stat.id));
      return [msg.decisions.risk, ...risks.map(stat => stat.short)].join(' · ');
    }
    if (!next.reason || episode() === 2) return;
    if (next.art === 'dilute' && next.chemistry.slice(-3).every(value => value === -1))
      return msg.decisions.waitTooLong;
    return (next.art && hazards[next.art]) || msg.decisions.interrupted;
  }

  return (
    <aside class="control-panel">
      <section class="decision-area" aria-labelledby="decision-prompt">
        <div class="choices">
          <For each={current().choices}>
            {(choice, i) => (
              <button class="choice" classList={{ selected: props.game.motion.pending()?.index === i(), hazardous: !!warning(i()) }} aria-keyshortcuts={String(i() + 1)} onClick={() => choose(choice)}>
                <span class="choice-index">{i() + 1}</span>
                <span class="choice-text">
                  {choice.label}
                  <Show when={warning(i())}>{risk => <small class="choice-risk">{risk()}</small>}</Show>
                  <Show when={episode() === 2 && current().stage === 1 && current().phase === 3}>
                    <small class="form-name">{speciesName(bodyForm(origin(), biology(), i()))}</small>
                  </Show>
                  <Show
                    when={
                      episode() === 2 &&
                      current().stage === 6 &&
                      current().phase === 1 &&
                      movementOptions(origin(), biology())[i()]
                    }
                  >
                    {(name) => <small class="form-name">{name()}</small>}
                  </Show>
                </span>
                <Show when={props.game.showForecasts}><ChoiceEffects icons={icons()} labels={labels()} deltas={props.game.choiceDeltas(i())} /></Show>
              </button>
            )}
          </For>
          <button class="choice choice--wait" classList={{ selected: props.game.motion.pending()?.index === current().choices.length, hazardous: !!warning(current().choices.length) }} aria-keyshortcuts={String(current().choices.length + 1)} onClick={wait}>
            <span class="choice-index">{current().choices.length + 1}</span>
            <span class="choice-text">
              {urgentWait() ? msg.decisions.wait : msg.actions.wait}
              <Show when={warning(current().choices.length)}>{risk => <small class="choice-risk">{risk()}</small>}</Show>
            </span>
            <Show when={props.game.showForecasts}><ChoiceEffects icons={icons()} labels={labels()} deltas={[]} wait /></Show>
          </button>
        </div>
      </section>
      <WorldStats game={props.game} />
    </aside>
  );
}

function WorldStats(props: { game: Game }) {
  const { hint, setHint, stats, scene, activeStats, change } = props.game;
  const targets = createMemo<Partial<Record<Stat, number>>>(() => {
    if (props.game.isNova()) return novaGoal;
    if (props.game.episode() === 1) return { ...metabolismGoal, ...inheritanceGoal };
    return biologyTargets(props.game.activeSteps(), props.game.stepIndex());
  });
  const critical = (id: Stat) => {
    if (stats()[id] >= (targets()[id] ?? 0)) return false;
    if (props.game.isNova())
      return decisive(props.game.novaWarnings(), risks => risks.length > 0, risks => risks.includes(id));
    return decisive(props.game.forecasts(), next => !!next.reason || next.elapsed >= props.game.planet().remaining,
      next => next.critical.includes(id));
  };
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
      <Show when={activeStats().some(({ id }) => critical(id))}>
        <p class="stat-warning" role="status">{msg.statMeter.warning}</p>
      </Show>
      <div id="stat-description" aria-live="polite">
        <Show when={hint()}>
          {(id) => (
            <>
              <strong>
                {activeStats().find((stat) => stat.id === id())?.label} · {stats()[id()]}
              </strong>
              <Show when={!scene() && change(id())} keyed>
                {(delta) => (
                  <span>
                    {' '}
                    ({delta > 0 ? '+' : ''}
                    {delta})
                  </span>
                )}
              </Show>
              <div>{descriptions[id()]}</div>
            </>
          )}
        </Show>
      </div>
    </div>
  );
}
