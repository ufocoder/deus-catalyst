import { specialization } from '../morphology';
import type { Game } from '../game/createGame';
import Specimen from '../Specimen';
import { Show, For } from 'solid-js';
import { biologyStats, biologyMeaning, traitEffects } from '../game/indicators';
import { symbols, formatAge } from '../presentation';

export default function EpisodeSummary(props: { game: Game }) {
  const {
    biology,
    decisions,
    origin,
    stats,
    screen,
    unlocked,
    age,
    nextStats,
    beginEpisodeTwo,
    beginCivilization,
  } = props.game;

  return (
    <section class="legacy-screen first-cell">
      <Show
        when={screen() === 'legacy'}
        fallback={
          <>
            {' '}
            <header class="cell-intro">
              <div class="eyebrow">
                Второй эпизод завершён
                <Show when={specialization(origin(), biology())}>{(name) => <span> · {name()}</span>}</Show>
              </div>
              <h1>
                Опыт <span>поколений</span>
              </h1>
              <p>
                Потомки первых клеток приспособились к жизни на планете. Теперь взрослые учат детёнышей тому,
                что узнали сами. На сигналы твоих существ ответили два других разумных вида.
              </p>
            </header>
            <figure class="cell-portrait">
              <Specimen
                home={origin()}
                kind="creature"
                chemistry={decisions()}
                biology={biology()}
                stage={10}
                phase={4}
                intellect={stats().intellect}
                title="Ваш вид"
              />
              <figcaption class="age">
                Возраст планеты <b>{formatAge(age())}</b>
              </figcaption>
            </figure>
            <div class="cell-summary">
              <div class="inheritance">
                <For each={biologyStats}>
                  {(stat) => (
                    <div class={'stat stat--' + stat.color}>
                      <div class="stat-top">
                        <span>{stat.label}</span>
                        <strong>{stats()[stat.id]}</strong>
                      </div>
                      <span class="meter">
                        <span style={{ width: stats()[stat.id] + '%' }} />
                      </span>
                    </div>
                  )}
                </For>
              </div>
              <div class="inherited-effects">
                <h2>За пределы планеты</h2>
                <p>
                  Договорись с соседями, построй города и объедини их в сеть. Вместе вы сможете
                  отправить первую экспедицию в космос.
                </p>
              </div>
              <button class="primary-action" onClick={beginCivilization}>
                К третьему эпизоду <span>→</span>
              </button>
            </div>
          </>
        }
      >
        <header class="cell-intro">
          <div class="eyebrow">Первый эпизод завершён</div>
          <h1>
            Клеточная <span>жизнь</span>
          </h1>
          <p>Первые клетки растут, делятся и передают свои признаки потомкам.</p>
        </header>
        <figure class="cell-portrait">
          <Specimen
            home={origin()}
            kind="cell"
            title="Первые клетки"
            chemistry={decisions()}
            biology={biology()}
            stage={0}
            phase={0}
            intellect={0}
          />
          <figcaption class="age">
            Возраст планеты <b>{formatAge(age())}</b>
          </figcaption>
        </figure>
        <div class="cell-summary">
          <h2>Показатели в начале второго эпизода</h2>
          <div class="inheritance">
            <For each={biologyStats}>
              {(stat) => (
                <div class={`stat stat--${stat.color}`}>
                  <div class="stat-top">
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d={symbols[stat.id]} fill="currentColor" fill-rule="evenodd" />
                    </svg>
                    <span>{stat.label}</span>
                    <strong>{nextStats()[stat.id]}</strong>
                  </div>
                  <span class="meter" aria-hidden="true">
                    <span style={{ width: nextStats()[stat.id] + '%' }} />
                  </span>
                  <small>{biologyMeaning[stat.id]}</small>
                </div>
              )}
            </For>
          </div>
          <Show when={unlocked().length}>
            <div class="inherited-effects">
              <h2>Что унаследуют потомки</h2>
              <For each={unlocked()}>{(trait) => <p>{traitEffects[trait]}</p>}</For>
            </div>
          </Show>
          <button class="primary-action" onClick={beginEpisodeTwo}>
            Ко второму эпизоду <span>→</span>
          </button>
        </div>
      </Show>
    </section>
  );
}
