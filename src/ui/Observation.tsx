import type { Game } from '../game/createGame';
import Specimen from '../Specimen';
import Planet from '../Planet';
import { Show } from 'solid-js';
import { formatAge } from '../presentation';

export default function Observation(props: { game: Game }) {
  const {
    biology,
    decisions,
    episode,
    origin,
    planet,
    stats,
    orbitNumber,
    current,
    countKind,
    neighbors,
    influence,
    shownAge,
    subject,
    setObservation,
    view,
    planetEra,
    spaceNews,
  } = props.game;
  const world = () => <Planet world={planet()} decisions={decisions()} stats={stats()} era={planetEra()} />;
  const headings = {
    star: 'Звёздная система',
    planet: 'Планета',
    cell: 'Клетка под микроскопом',
    creature: 'Наблюдение за видом',
  };

  return (
    <section class="world-panel" aria-label={headings[view()]}>
      <div class="world-head">
        <div class="view-switch" role="group" aria-label="Объект наблюдения">
          <button aria-pressed={view() === 'star'} onClick={() => setObservation('star')}>
            Звезда
          </button>
          <button
            aria-pressed={view() === 'planet'}
            onClick={() => setObservation(subject() === 'planet' ? 'auto' : 'planet')}
          >
            Планета
          </button>
          <Show when={subject() !== 'planet'}>
            <button aria-pressed={view() === subject()} onClick={() => setObservation('auto')}>
              {subject() === 'cell' ? 'Клетка' : 'Существо'}
            </button>
          </Show>
        </div>
      </div>
      <div class="viewport" classList={{ microscope: view() === 'cell', system: view() === 'star' }}>
        <Show
          when={view() === 'planet' || view() === 'star'}
          fallback={
            <>
              <Show when={view() === 'cell'}>
                <div class="zoom-origin" aria-hidden="true">
                  {world()}
                </div>
              </Show>
              <Specimen
                home={origin()}
                kind={view() === 'cell' ? 'cell' : 'creature'}
                title={current().title}
                chemistry={decisions()}
                biology={biology()}
                intellect={stats().intellect}
                stage={episode() === 1 ? 0 : (current().stage ?? 0)}
                phase={current().phase ?? 0}
              />
              <Show when={view() === 'cell'}>
                <button
                  class="orbit-preview"
                  aria-label="Развернуть планету"
                  onClick={() => setObservation('planet')}
                >
                  {world()}
                </button>
              </Show>
            </>
          }
        >
          <Planet
            world={planet()}
            decisions={decisions()}
            stats={stats()}
            era={planetEra()}
            live
            star={view() === 'star'}
          />
        </Show>
      </div>
      <div class="age">
        Возраст планеты <b>{formatAge(shownAge())}</b>
      </div>
      <Show when={spaceNews()} keyed>
        {(news) => (
          <details class="space-news">
            <summary>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M1 10h2V8h4v2h2v4H7v2H3v-2H1zM4 6l6-6h3L7 6zM9 7l7-7v4l-5 5zM11 11l5-5v3l-5 5z"
                />
              </svg>
              <span>
                <b>
                  {influence()?.title ??
                    (news.includes('ярче')
                      ? 'Рост яркости звезды'
                      : news.includes('слились')
                        ? 'Столкновение планет'
                        : news.includes('покинула')
                          ? 'Потеря соседа'
                          : 'Новая планета')}
                </b>
                <Show when={influence()?.summary}>{(summary) => <> · {summary()}</>}</Show>
              </span>
            </summary>
            <p>{news}</p>
          </details>
        )}
      </Show>
      <Show when={view() === 'star'}>
        <div class="system-key">
          <p>
            <b>Наша планета</b>
            <span>Орбита {orbitNumber()}</span>
          </p>
          <p class="rocky">
            <b>{countKind('rocky') === 1 ? 'Каменистая' : 'Каменистые × ' + countKind('rocky')}</b>
            <span>{neighbors().rocky}</span>
          </p>
          <Show when={planet().kind !== 'giant'}>
            <p class="giant">
              <b>Газовый гигант</b>
              <span>{neighbors().giant}</span>
            </p>
          </Show>
          <Show when={countKind('icy')}>
            <p class="icy">
              <b>{countKind('icy') === 1 ? 'Ледяная' : 'Ледяные × 2'}</b>
              <span>{neighbors().icy}</span>
            </p>
          </Show>
        </div>
      </Show>
    </section>
  );
}
