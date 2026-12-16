import Neighbours from './Neighbours';
import { learningTarget } from '../survival';
import { eventMode } from '../game/observation';
import { creatureText } from './sceneText';
import { creatureFacts, SceneView, SceneDetails } from './SceneView';
import type { Game } from '../game/createGame';
import Specimen from '../Specimen';
import Planet from '../Planet';
import { createMemo, on, Show } from 'solid-js';

function BiologyGoal(props: { game: Game }) {
  const step = props.game.current;
  const task = () => {
    if (step().era) return 'Помоги виду пережить катастрофу. Не оставляй угрозу без ответа.';
    switch (step().stage) {
      case 1: return 'Помоги клеткам образовать общее тело и распределить питание.';
      case 2: return 'Сохрани кормовые участки, чтобы популяции хватало пищи.';
      case 3: return 'Выбери, как передавать нервные импульсы и где объединять сигналы.';
      case 4: return 'Помоги особям учиться друг у друга и действовать вместе.';
      case 5: return 'Найди убежище, где вид сможет питаться и размножаться.';
      case 6: return 'Помоги виду освоить новую среду обитания.';
      case 7: return 'Найди способ выжить рядом с новыми конкурентами.';
      case 8: return 'Помоги виду приспособиться к переменам климата.';
      case 9: return 'Сохрани связи с другими видами, от которых зависит питание.';
      default: return 'Помоги взрослым передать молодым полезный навык.';
    }
  };
  return (
    <details class="biology-goal">
      <summary>Цель эпизода · Научи вид передавать опыт</summary>
      <p><strong>Сейчас</strong> · {task()}</p>
      <p>Доведи вид до конца эпизода с «Обучением» не ниже {learningTarget}.
        В финале развивай память, научи детёнышей распознавать опасность и передавать навык дальше.</p>
    </details>
  );
}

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
  const zoomFromPlanet = createMemo(on(view, (next, previous) =>
    previous === 'planet' && next === 'cell'
  ));
  const stage = () => episode() === 1 ? 0 : (current().stage ?? 0);
  const world = () => <Planet world={planet()} decisions={decisions()} stats={stats()} era={planetEra()} />;
  const tidal = () => 'tidal' in (influence() ?? {});
  const news = () => [
    view() === 'star' && planet().events.join(' '),
    view() === 'planet' && props.warning,
    view() === (tidal() ? 'planet' : 'star') && influence()?.hint,
  ].filter(Boolean).join(' ');
  const threat = () => {
    if (!current().era || view() !== eventMode(current().era)) return;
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
              <Show when={zoomFromPlanet()}>
                <div class="zoom-origin" aria-hidden="true">
                  {world()}
                </div>
              </Show>
              <Specimen
                home={origin()}
                kind={lifeView()}
                title={current().title}
                chemistry={decisions()}
                biology={biology()}
                intellect={stats().intellect}
                stage={stage()}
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
          ? [decisions().length < 16 ? 'Оболочка формируется' : decisions()[15] === 1 ? 'Кристаллическая оболочка' : 'Мембрана']
          : creatureFacts(props.game, stage())}
        news={news()} tidalEvent={tidal()} threat={threat()}
        eventTitle={current().title.replace(/^Событие: /, '')}
        turn={props.game.last()?.mode === view() ||
          (view() === 'creature' && props.game.last()?.mode === 'cell') ? props.game.last() : undefined}
        danger={view() === 'star' ? !tidal() && influence()?.danger : !!props.warning || (tidal() && influence()?.danger)}
        chemistry={decisions()}>
        <Show when={view() === 'cell'} fallback={creatureText(origin(), biology(), stage())}>
          {decisions().length < 16 ? 'Молекулы собираются на границе капли. Пока оболочка не замкнулась, часть продуктов реакций уходит наружу.' : decisions()[15] === 1
            ? 'Кристаллы образуют жёсткий каркас вокруг клетки. Через промежутки между ними внутрь проникают мелкие молекулы.' : 'Гибкая мембрана удерживает крупные молекулы внутри клетки. Здесь они чаще встречаются и вступают в реакции.'}
          {episode() === 2 && ' После деления соседние клетки могут обмениваться веществами и делить работу.'}
        </Show>
      </SceneDetails>
      <Show when={episode() === 2 && props.game.last()}>
        <Show when={view() === 'creature' && biology().length >= 4}>
          <Neighbours game={props.game} stage={stage()} />
        </Show>
        <BiologyGoal game={props.game} />
      </Show>
    </section>
  );
}
