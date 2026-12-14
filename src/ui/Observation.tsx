import { SceneView, SceneDetails } from './SceneView';
import { orbitalClimate } from '../game/orbitalClimate';
import { moonSummary } from '../game/satellites';
import { bodyForm, specialization } from '../morphology';
import type { Game } from '../game/createGame';
import Specimen from '../Specimen';
import Planet from '../Planet';
import { Show } from 'solid-js';

export default function Observation(props: { game: Game }) {
  const {
    biology,
    decisions,
    episode,
    origin,
    planet,
    stats,
    current,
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
      <SceneView microscope={view() === 'cell'} system={view() === 'star'}>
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
      </SceneView>
      <SceneDetails world={planet()} age={shownAge()} system={view() === 'star'}
        news={spaceNews()} headline={influence()?.summary ?? planet().events[0]}
        danger={influence()?.danger || planet().events.length > 0}
        label={view() === 'planet' ? 'Климат и спутники' : view() === 'cell' ? 'Строение клетки' : 'Особенности вида'}>
        <p aria-hidden={view() !== 'planet'}>{orbitalClimate(planet(), decisions()).hint} {moonSummary(planet())}</p>
        <Show when={subject() === 'cell'}>
          <p aria-hidden={view() !== 'cell'}>{decisions().length < 16 ? 'Оболочка ещё формируется.' : decisions()[15] === 1
            ? 'Клетку защищает кристаллическая оболочка.' : 'Оболочка отделяет содержимое клетки от внешней среды.'}
            {episode() === 2 ? ' Клетки могут объединяться в колонии.' : ' Сложность молекул — ' + stats().complexity + ' из 100.'}</p>
        </Show>
        <Show when={subject() === 'creature'}>
          <p aria-hidden={view() !== 'creature'}>{specialization(origin(), biology()) ?? bodyForm(origin(), biology())} · {current().title}</p>
        </Show>
      </SceneDetails>
    </section>
  );
}
