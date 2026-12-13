import type { Game } from '../game/createGame';
import { Show, For } from 'solid-js';
import { descriptions } from '../game/indicators';
import { symbols } from '../presentation';
import { bodyForm } from '../morphology';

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
    intro,
    choose,
    wait,
  } = props.game;

  return (
    <aside class="control-panel">
      <div class="stats-row" aria-label="Состояние планеты и вида">
        <For each={activeStats()}>
          {(stat) => (
            <button
              class={`stat stat--${stat.color}`}
              classList={{ critical: stats()[stat.id] <= 20 }}
              aria-expanded={hint() === stat.id}
              aria-controls="stat-description"
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setHint(stat.id);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') setHint(undefined);
              }}
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) setHint(stat.id);
              }}
              onBlur={() => setHint(undefined)}
              onClick={() => setHint(stat.id)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setHint(undefined);
              }}
            >
              <span class="stat-top">
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d={symbols[stat.id]} fill="currentColor" fill-rule="evenodd" />
                </svg>
                <span>{stat.label}</span>
                <strong>
                  <Show when={!scene() && change(stat.id)} keyed>
                    {(n) => (
                      <small classList={{ negative: n < 0 }}>
                        {n > 0 ? '+' : '−'}
                        {Math.abs(n)}
                      </small>
                    )}
                  </Show>
                  {stats()[stat.id]}
                </strong>
              </span>
              <span class="meter">
                <span style={{ width: `${stats()[stat.id]}%` }} />
              </span>
            </button>
          )}
        </For>
        <div id="stat-description" aria-live="polite">
          <Show when={hint()}>
            {(id) => (
              <>
                {descriptions[id()]}{' '}
                <b>
                  {stats()[id()]} из 100.{' '}
                  {stats()[id()] <= 20
                    ? 'Критический уровень. '
                    : stats()[id()] < 40
                      ? 'Низкий уровень. '
                      : stats()[id()] < 70
                        ? 'Средний уровень. '
                        : 'Высокий уровень. '}
                  При нуле история закончится.
                </b>
              </>
            )}
          </Show>
        </div>
      </div>
      <section class="decision-area" aria-labelledby="decision-prompt">
        <Show when={intro()}>
          <p class="intro">Ты можешь направить судьбу этого мира или довериться природе.</p>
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
                </span>
                <span class="direction" aria-hidden="true">
                  →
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
                ? 'Подождать — времени почти нет'
                : 'Предоставить природе выбор'}
            </span>
            <span class="direction" aria-hidden="true">
              ◷
            </span>
          </button>
        </div>
      </section>
    </aside>
  );
}
