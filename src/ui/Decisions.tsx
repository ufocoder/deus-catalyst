import StatMeter from './StatMeter';
import type { Game } from '../game/createGame';
import { Show, For } from 'solid-js';
import { descriptions } from '../game/indicators';
import { symbols } from '../presentation';
import { bodyForm, movementOptions } from '../morphology';

export default function Decisions(props: { game: Game }) {
  const {
    biology,
    episode,
    hint,
    setHint,
    origin,
    stats,
    scene,
    activeStats,
    current,
    path,
    change,
    choose,
    wait,
  } = props.game;

  return (
    <aside class="control-panel">
      <section class="decision-area" aria-labelledby="decision-prompt">
        <Show when={props.game.isNova()}>
          <p class="intro">К взрыву нужны сложность 60, устойчивость 40 и органика 35 или выше.</p>
        </Show>
        <div class="choices">
          <For each={current().choices}>
            {(choice, i) => (
              <button class="choice" aria-keyshortcuts={String(i() + 1)} onClick={() => choose(choice)}>
                <span class="choice-index">{i() + 1}</span>
                <span class="choice-text">
                  {choice.label}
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
              </button>
            )}
          </For>
          <button class="choice choice--wait" aria-keyshortcuts="4" onClick={wait}>
            <span class="choice-index">4</span>
            <span class="choice-text">
              {(episode() === 2 && current().era) ||
              path()
                .slice(-2)
                .filter((i) => i === -1).length === 2
                ? 'Не вмешиваться — времени почти нет'
                : 'Не вмешиваться'}
            </span>
          </button>
        </div>
      </section>
      <div class="stats-row" aria-label="Состояние планеты и вида">
        <For each={activeStats()}>
          {(stat) => (
            <StatMeter
              label={stat.short}
              icon={symbols[stat.id]}
              delta={scene() ? 0 : change(stat.id)}
              value={stats()[stat.id]}
              color={stat.color}
              critical={stats()[stat.id] <= 20}
              open={hint() === stat.id}
              onToggle={() => setHint(hint() === stat.id ? undefined : stat.id)}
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
                <b>
                  {stats()[id()] <= 20
                    ? 'Критический уровень. '
                    : stats()[id()] < 40
                      ? 'Низкий уровень. '
                      : stats()[id()] < 70
                        ? 'Средний уровень. '
                        : 'Высокий уровень. '}
                  {!props.game.isNova() && 'При нуле история закончится.'}
                </b>
              </>
            )}
          </Show>
        </div>
      </div>
      <Show
        when={!props.game.isNova() && activeStats()
          .filter((stat) => stats()[stat.id] <= 20)
          .map((stat) => stat.short.toLowerCase())
          .join(', ')}
      >
        {(labels) => (
          <p class="world-risk" role="status">
            Критический уровень — {labels()}. При падении до нуля история закончится.
          </p>
        )}
      </Show>
    </aside>
  );
}
