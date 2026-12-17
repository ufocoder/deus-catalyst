import Neighbours from './Neighbours';
import { eventMode } from '../game/observation';
import { creatureText } from './sceneText';
import { SceneView, SceneDetails } from './SceneView';
import type { Game } from '../game/createGame';
import Specimen from '../Specimen';
import Planet from '../Planet';
import { createMemo, Show } from 'solid-js';
import { cellProfile, cellStage } from '../game/cellProfile';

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
    subject,
    lifeView,
    setObservation,
    view,
    planetEra,
  } = props.game;
  const cell = createMemo(() => {
    if (view() !== 'cell') return;
    return cellProfile(decisions(), episode() === 2 ? {
      choices: props.game.biologyChoices(),
      traits: props.game.unlocked(),
      legacy: !current().chapter,
    } : undefined);
  });
  const cellStory = [
    'Клетка поглощает питательные вещества через оболочку и делится, когда накопит достаточно энергии.',
    'Соседние клетки улавливают химические сигналы друг друга. Они могут обмениваться веществами или конкурировать за пищу.',
    'После деления клетки остаются вместе. Внутри колонии они защищены от внешней среды, но получают меньше пищи.',
    'Разные части колонии выполняют свою работу. Одни клетки защищают соседей, другие передают им питательные вещества.',
    'Слои клеток растут с разной скоростью. От направления роста зависит форма будущего организма.',
  ];
  const cellDescription = () => {
    if (current().chapter === 2) return cellStory[cellStage(props.game.stepIndex())];
    switch (decisions()[15]) {
      case 0: return 'Гибкая мембрана удерживает крупные молекулы внутри клетки. Здесь они чаще встречаются и вступают в реакции.';
      case 1: return 'Кристаллы образуют жёсткий каркас вокруг клетки. Через промежутки между ними внутрь проникают мелкие молекулы.';
      case 2: return 'Цепочки остаются в растворе. Без оболочки течение легко разносит их в разные стороны.';
      default: return 'Молекулы собираются на границе капли. Пока оболочка не замкнулась, часть продуктов реакций уходит наружу.';
    }
  };
  const stage = () => episode() === 1 ? 0 : (current().stage ?? 0);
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
      <SceneView game={props.game} planet={view() === 'planet'} stage={stage()} creature={view() === 'creature'} emergency={!!threat()} system={view() === 'star'}
        cell={cell()}>
        <Show
          when={view() === 'planet' || view() === 'star'}
          fallback={
            <Specimen
              home={origin()}
              kind={lifeView()}
              title={current().title}
              chemistry={decisions()}
              biology={biology()}
              intellect={stats().intellect}
              stage={stage()}
              cellTurn={current().chapter === 2 ? props.game.stepIndex() : undefined}
              phase={current().phase ?? 0}
            />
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
      <SceneDetails cell={cell()} world={planet()} planet={view() === 'planet'} system={view() === 'star'}
        news={news()} tidalEvent={tidal()} threat={threat()}
        eventTitle={current().title.replace(/^Событие: /, '')}
        turn={props.game.last()?.mode === view() ||
          (view() === 'creature' && props.game.last()?.mode === 'cell') ? props.game.last() : undefined}
        danger={view() === 'star' ? !tidal() && influence()?.danger : !!props.warning || (tidal() && influence()?.danger)}
        chemistry={decisions()}>
        <Show when={view() === 'cell'} fallback={creatureText(origin(), biology(), stage())}>
          {cellDescription()}
          {episode() === 2 && !current().chapter && ' После деления соседние клетки могут обмениваться веществами и делить работу.'}
        </Show>
      </SceneDetails>
      <Show when={episode() === 2 && props.game.last() && view() === 'creature' && biology().length >= 4}>
        <Neighbours game={props.game} stage={stage()} />
      </Show>
    </section>
  );
}
