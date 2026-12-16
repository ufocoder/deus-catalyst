import { novaGoal } from '../game/supernova';
import ChoiceEffects from './ChoiceEffects';
import { biologyTargets, inheritanceGoal, metabolismGoal } from '../survival';
import type { Stat } from '../game/types';
import type { AftermathScene } from '../game/aftermath';
import StatMeter from './StatMeter';
import type { Game } from '../game/createGame';
import { createMemo, createSignal, onMount, Show, For } from 'solid-js';
import { descriptions } from '../game/indicators';
import { symbols } from '../presentation';
import { bodyForm, movementOptions } from '../morphology';

const hazards: Partial<Record<AftermathScene, string>> = {
  heat: 'Перегрев', dilute: 'Потеря органики', fragments: 'Распад цепочек',
  energy: 'Нехватка энергии', vapor: 'Испарение капель', frost: 'Замерзание капель',
  drought: 'Пересыхание', ice: 'Замерзание воды', greenhouse: 'Парниковый эффект',
  escape: 'Потеря атмосферы', empty: 'Потеря наследственного материала',
  leak: 'Утечка через оболочку', division: 'Сбой деления', mutation: 'Ошибки копирования',
  starvation: 'Нехватка питания', rupture: 'Разрушение оболочки',
  uniform: 'Потеря разнообразия', impact: 'Разрушительный удар', radiation: 'Излучение',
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
  function warning(i: number) {
    const next = props.game.forecasts()[i];
    if (!next) return;
    if (next.elapsed >= props.game.planet().remaining) return 'Не хватит времени';
    if (next.critical.length) return;
    if (!next.reason || episode() === 2) return;
    if (next.art === 'dilute' && next.chemistry.slice(-3).every(value => value === -1))
      return 'Слишком долгое ожидание';
    return (next.art && hazards[next.art]) || 'Развитие прервётся';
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
                    <small class="form-name">{bodyForm(origin(), biology(), i())}</small>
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
                <ChoiceEffects icons={icons()} labels={labels()} deltas={props.game.choiceDeltas(i())} />
              </button>
            )}
          </For>
          <button class="choice choice--wait" classList={{ selected: props.game.motion.pending()?.index === current().choices.length, hazardous: !!warning(current().choices.length) }} aria-keyshortcuts={String(current().choices.length + 1)} onClick={wait}>
            <span class="choice-index">{current().choices.length + 1}</span>
            <span class="choice-text">
              {(episode() === 2 && current().era) ||
              path()
                .slice(-2)
                .filter((i) => i === -1).length === 2
                ? 'Не вмешиваться — времени почти нет'
                : 'Не вмешиваться'}
              <Show when={warning(current().choices.length)}>{risk => <small class="choice-risk">{risk()}</small>}</Show>
            </span>
            <ChoiceEffects icons={icons()} labels={labels()} deltas={[]} wait />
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
  const [seen, setSeen] = createSignal(hasSeenHelp());
  const firstTurn = () => props.game.episode() === 1 && props.game.stepIndex() === 0;
  onMount(() => {
    if (firstTurn() && !seen()) rememberHelp();
  });
  function toggle(id: Stat) {
    setHint(hint() === id ? undefined : id);
    setSeen(true);
    rememberHelp();
  }
  const atRisk = (id: Stat) => props.game.forecasts().some(next =>
    next.elapsed < props.game.planet().remaining && next.critical.includes(id),
  );

  return <>
      <div class="stats-row" aria-label="Показатели эпизода">
        <For each={activeStats()}>
          {(stat, i) => (
            <StatMeter
              hot={stat.id === 'energy' && !props.game.isNova() && stats().energy >= 80 && stats().stability < 48}
              label={stat.short}
              minimum={targets()[stat.id]}
              icon={symbols[stat.id]}
              motion={props.game.motion} index={i()}
              atRisk={atRisk(stat.id)}
              value={stats()[stat.id]}
              color={stat.color}
              critical={stats()[stat.id] <= 20}
              open={hint() === stat.id}
              onToggle={() => toggle(stat.id)}
              onClose={() => setHint(undefined)}
            />
          )}
        </For>
        <div id="stat-description" aria-live="polite">
          <Show when={hint()}>
            {(id) => (
              <>
                <strong>
                  {activeStats().find((stat) => stat.id === id())?.label} · {stats()[id()]} из 100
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
                <Show when={id() === 'energy' && !props.game.isNova() && stats().energy >= 70}>
                  При энергии от 90 нужно хотя бы 48 устойчивости. Сейчас — {stats().stability}.
                </Show>
              </>
            )}
          </Show>
        </div>
      </div>
      <p class="risk-guide" role="status">
        {!props.game.isNova() && activeStats().some(stat => stats()[stat.id] <= 20)
            ? 'Критически низкий запас. Если шкала опустится до нуля, история закончится.'
            : seen() || !firstTurn() ? '' : 'Нажми на шкалу, чтобы узнать, на что она влияет.'}
      </p>
  </>;
}

function rememberHelp() {
  try { localStorage.setItem('deus.meterHelp', '1'); } catch {}
}

function hasSeenHelp() {
  try { return localStorage.getItem('deus.meterHelp') === '1'; } catch { return false; }
}
