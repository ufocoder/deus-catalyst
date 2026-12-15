import { creatureText } from './sceneText';
import { creatureFacts, SceneView, SceneScores, SceneDetails } from './SceneView';
import type { Game } from '../game/createGame';
import Specimen from '../Specimen';
import Planet from '../Planet';
import { Show } from 'solid-js';

export default function Observation(props: { game: Game; warning?: string }) {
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
    lifeView,
    setObservation,
    view,
    planetEra,
  } = props.game;
  const world = () => <Planet world={planet()} decisions={decisions()} stats={stats()} era={planetEra()} />;
  const tidal = () => 'tidal' in (influence() ?? {});
  const eventView = () => current().era === 'radiation' ? 'star' : 'planet';
  const news = () => [
    view() === 'star' && planet().events.join(' '),
    view() === 'planet' && props.warning,
    view() === (tidal() ? 'planet' : 'star') && influence()?.hint,
  ].filter(Boolean).join(' ');
  const threat = () => {
    if (!current().era || view() !== eventView()) return;
    const risks = props.game.activeStats().filter(({id}) =>
      props.game.forecasts().some(f => f.stats[id] < stats()[id]));
    return risks.map(stat => stat.short.toLowerCase()).join(', ') || 'среда обитания';
  };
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
            onClick={() => setObservation('planet')}
          >
            Планета
          </button>
          <Show when={episode() === 2 || subject() === 'cell'}>
            <button aria-pressed={view() === lifeView()} onClick={() => setObservation(lifeView())}>
              {lifeView() === 'cell' ? 'Клетка' : 'Существо'}
            </button>
          </Show>
        </div>
      </div>
      <SceneView game={props.game} creature={view() === 'creature'} emergency={!!threat()} microscope={view() === 'cell'} system={view() === 'star'}>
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
            onHome={() => setObservation('planet')}
          />
        </Show>
      </SceneView>
      <SceneDetails world={planet()} age={shownAge()} planet={view() === 'planet'} system={view() === 'star'}
        facts={view() === 'cell'
          ? [decisions().length < 16 ? 'Оболочка формируется' : decisions()[15] === 1 ? 'Кристаллическая оболочка' : 'Мембрана',
            ...(episode() === 2 ? ['Живучесть: ' + stats().vitality] : [])]
          : creatureFacts(props.game)}
        news={news()} tidalEvent={tidal()} threat={threat()}
        eventTitle={current().title.replace(/^Событие: /, '')}
        turn={props.game.last()?.mode === view() ||
          (view() === 'creature' && props.game.last()?.mode === 'cell') ? props.game.last() : undefined}
        danger={view() === 'star' ? planet().events.length > 0 || influence()?.danger : !!props.warning || (tidal() && influence()?.danger)}
        chemistry={decisions()}>
        <Show when={view() === 'cell'} fallback={<>
          {creatureText(origin(), biology())}
          <SceneScores labels={['Адаптация', 'Обучение']} values={[stats().mutability, stats().intellect]} />
        </>}>
          {decisions().length < 16 ? 'Молекулы собираются на границе капли. Пока оболочка не замкнулась, часть продуктов реакций уходит наружу.' : decisions()[15] === 1
            ? 'Кристаллы образуют жёсткий каркас вокруг клетки. Через промежутки между ними внутрь проникают мелкие молекулы.' : 'Гибкая мембрана удерживает крупные молекулы внутри клетки. Здесь они чаще встречаются и вступают в реакции.'}
          {episode() === 2 && ' После деления соседние клетки могут обмениваться веществами и делить работу.'}
        </Show>
      </SceneDetails>
    </section>
  );
}
