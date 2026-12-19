import Neighbours from './Neighbours';
import { ObservationTabs } from './Feedback';
import { eventSource, evolutionFocus, observationEra, observationHazard } from '../game/observation';
import { creatureText } from './sceneText';
import { SceneView, SceneDetails } from './SceneView';
import type { Game } from '../game/createGame';
import Specimen from '../Specimen';
import Planet from '../Planet';
import { createMemo, Show } from 'solid-js';
import { cellProfile, cellStage } from '../game/cellProfile';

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
    subject,
    lifeView,
    setObservation,
    view,
    planetEra,
    planetWarning,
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
    undefined,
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
  const cometStart = createMemo(() => planetEra() === 'comet' ? performance.now() / 1000 : undefined);
  const tidal = () => 'tidal' in (influence() ?? {});
  const hazard = createMemo(() => observationHazard(current(), influence(), planetWarning()));
  const freezeStart = createMemo(() => hazard()?.effect === 'freeze' ? performance.now() / 1000 : undefined);
  const activeEffect = () => hazard()?.tab === view() ? hazard()?.effect : undefined;
  const orbitalEffect = () => {
    const effect = activeEffect();
    if (effect === 'debris' || effect === 'escape') return effect;
  };
  const specimenHazard = () => {
    const effect = activeEffect();
    if (effect === 'impurities' || effect === 'tear' || effect === 'epidemic') return effect;
  };
  const source = () => hazard()?.tab ??
    eventSource(planetWarning()?.flare ? 'radiation' : current().era, influence(), !!planetWarning());
  const cellDanger = () => hazard()?.effect === 'competition' || hazard()?.effect === 'predator';
  const eventTitle = () => {
    if (!source()) return;
    if (cellDanger()) return 'Опасное событие';
    if (hazard()) return hazard()?.title;
    if (current().era === 'radiation') return 'Вспышка звезды';
    if (current().era) return current().title.replace(/^Событие: (.)/, (_, first: string) => first.toUpperCase());
    if (influence()?.danger) return influence()?.title;
    return planetWarning()?.title;
  };
  const advisory = () => {
    const event = influence();
    if (event && !event.danger) return tidal() ? 'planet' : 'star';
  };
  const focus = (target?: ReturnType<typeof view>) => evolutionFocus(episode(), props.game.activeSteps(), props.game.stepIndex(),
    target, advisory() ?? (planet().events.length ? 'star' : undefined));
  const news = () => [
    view() === 'star' && planet().events.join(' '),
    view() === advisory() && influence()?.hint,
  ].filter(Boolean).join(' ');
  const threat = () => {
    if (cellDanger()) return hazard()?.title;
    if (!current().era && !current().hazard) {
      if (hazard()?.effect === 'freeze' || hazard()?.effect === 'escape') return;
      return influence()?.danger ? influence()?.summary : undefined;
    }
    const risks = props.game.activeStats().filter(({id}) =>
      props.game.forecasts().some(f => f.stats[id] < stats()[id]));
    return 'Под угрозой ' + (risks.map(stat => stat.short.toLowerCase()).join(', ') || 'среда обитания');
  };
  const headings = {
    star: 'Звёздная система',
    planet: 'Планета',
    cell: 'Клетка под микроскопом',
    creature: 'Наблюдение за видом',
  };

  return (
    <section class="world-panel" aria-label={headings[view()]}>
      <ObservationTabs
        tabs={episode() === 2 || subject() === 'cell' ? ['star', 'planet', lifeView()] : ['star', 'planet']}
        selected={view()} select={setObservation}
        labels={{star: 'Система', planet: 'Планета', cell: 'Клетка', creature: 'Существо'}}
        source={source()} focus={focus} turn={props.game.last()}
      />
      <SceneView game={props.game} planet={view() === 'planet'} stage={stage()} creature={view() === 'creature'} system={view() === 'star'}
        news={news()}
        threat={view() === source() ? eventTitle() : undefined} detail={threat()}
        cell={cell()}>
        <Show
          when={view() === 'planet' || view() === 'star'}
          fallback={
            <Specimen
              home={origin()}
              kind={lifeView()}
              hazard={specimenHazard()}
              title={current().era ? 'Представитель вида' : current().title}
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
            effect={orbitalEffect()}
            freezeStart={freezeStart()}
            decisions={decisions()}
            stats={stats()}
            era={planetWarning()?.flare && view() === 'star' ? 'radiation' : observationEra(planetEra(), view())}
            cometStart={view() === 'planet' ? cometStart() : undefined}
            impact={view() === 'planet' && !props.game.scene() ? props.game.impact() : undefined}
            live
            star={view() === 'star'}
            onHome={() => setObservation('planet')}
          />
        </Show>
      </SceneView>
      <SceneDetails cell={cell()} world={planet()} planet={view() === 'planet'} system={view() === 'star'}
        tidalEvent={tidal()} mode={view()} turn={props.game.last()}
        chemistry={decisions()}>
        <Show when={view() === 'cell'} fallback={creatureText(origin(), biology(), stage())}>
          {cellDescription()}
          {episode() === 2 && !current().chapter && ' После деления соседние клетки могут обмениваться веществами и делить работу.'}
        </Show>
      </SceneDetails>
      <Show when={episode() === 2 && view() === 'creature' &&
        (current().chapter ? props.game.neighbours().known.size > 0 : biology().length >= 4)}>
        <Neighbours game={props.game} stage={stage()} />
      </Show>
    </section>
  );
}
