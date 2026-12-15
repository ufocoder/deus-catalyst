import { creatureText } from './sceneText';
import { creatureFacts, SceneView, SceneScores, SceneDetails } from './SceneView';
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
            Система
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
      <SceneView game={props.game} creature={view() === 'creature'} emergency={!!current().era} microscope={view() === 'cell'} system={view() === 'star'}>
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
            onHome={() => setObservation(subject() === 'planet' ? 'auto' : 'planet')}
            preview={props.game.preview()}
            chemistry={episode() === 1 && !props.game.isNova()}
            heatChange={current().choices[props.game.preview() ?? -1]?.effect.energy}
          />
        </Show>
      </SceneView>
      <SceneDetails world={planet()} age={shownAge()} planet={view() === 'planet'} system={view() === 'star'}
        facts={view() === 'cell'
          ? [decisions().length < 16 ? 'Оболочка формируется' : decisions()[15] === 1 ? 'Кристаллическая оболочка' : 'Мембрана',
            episode() === 1 ? 'Сложность: ' + stats().complexity : 'Живучесть: ' + stats().vitality]
          : creatureFacts(props.game)}
        news={spaceNews()} tidalEvent={'tidal' in (influence() ?? {})}
        danger={influence()?.danger || planet().events.length > 0}
        chemistry={decisions()}>
        <Show when={view() === 'cell'} fallback={<>
          {creatureText(origin(), biology())}
          <SceneScores labels={['Адаптация', 'Обучение']} values={[stats().mutability, stats().intellect]} />
        </>}>
          {decisions().length < 16 ? 'Молекулы собираются на границе капли. Пока оболочка не замкнулась, часть продуктов реакций уходит наружу.' : decisions()[15] === 1
            ? 'Кристаллы образуют жёсткий каркас вокруг клетки. Через промежутки между ними внутрь проникают мелкие молекулы.' : 'Гибкая мембрана удерживает крупные молекулы внутри клетки. Здесь они чаще встречаются и вступают в реакции.'}
          {episode() === 2 ? ' После деления соседние клетки могут обмениваться веществами и делить работу.' : ' Устойчивость молекул — ' + stats().stability + ' из 100.'}
        </Show>
      </SceneDetails>
    </section>
  );
}
