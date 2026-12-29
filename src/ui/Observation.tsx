import { observedHabitat } from '../game/observedHabitat';
import { formatText, msg } from '../locales/index.ts';
import Neighbours from './Neighbours';
import { neighbourSighting } from '../game/neighbours';
import { ObservationTabs } from './Feedback';
import { observationEra } from '../game/observation';
import { creatureText } from './sceneText';
import { SceneView, SceneDetails } from './SceneView';
import type { Game } from '../game/createGame';
import Specimen from '../Specimen';
import PlanetMerger from './PlanetMerger';
import Planet, { createWeather } from '../Planet';
import { createMemo, Show } from 'solid-js';
import { cellProfile, cellStage } from '../game/cellProfile';
import { cellEncounter } from '../render/paint';

export default function Observation(props: { game: Game }) {
  const {
    biology,
    decisions,
    episode,
    origin,
    planet,
    stats,
    current,
    event,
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
    msg.observationView.absorption,
    msg.observationView.group,
    msg.observationView.colony,
    msg.observationView.specialization,
    msg.observationView.layers,
  ];
  const animation = createMemo(() => view() === 'cell' && current().chapter === 2
    ? cellEncounter(props.game.encounterSpecimen()) : undefined);
  const cellDescription = () => {
    if (current().chapter === 2) {
      const turn = props.game.stepIndex();
      const c = msg.colonyLife;
      if (turn === 13) return c.competitionView;
      if (turn === 15) return c.cheatView;
      if (turn === 16) return [c.directView, c.switchView, c.selfView][biology()[1]] ?? msg.observationView.specialization;
      return cellStory[cellStage(turn)];
    }
    switch (decisions()[15]) {
      case 0: return msg.observationView.lipid;
      case 1: return msg.observationView.pore;
      case 2: return msg.observationView.unprotected;
      default: return msg.observationView.assembly;
    }
  };
  const sighting = () => neighbourSighting(props.game.sighting(), origin(), biology());
  const story = () => !event() && !props.game.isNova() && view() === subject() && !animation()
    ? props.game.prompt().story : undefined;
  const stage = () => episode() === 1 ? 0 : (current().stage ?? 0);
  const cometStart = createMemo(() => planetEra() === 'comet' ? performance.now() / 1000 : undefined);
  const visibleEvent = () => event()?.tab === view() ? event() : undefined;
  const weather = createWeather(() => {
    if (event()?.effect === 'freeze') return props.game.scene() ? 'clear' : 'freeze';
    const era = planetEra();
    return era === 'ice' || era === 'eruption' ? era : 'clear';
  });
  const orbitalEffect = () => {
    const effect = visibleEvent()?.effect;
    if (effect === 'debris' || effect === 'escape') return effect;
    if (visibleEvent()?.tidal) return 'tides';
  };
  const specimenHazard = () => {
    const effect = visibleEvent()?.effect;
    if (effect === 'impurities' || effect === 'tear' || effect === 'epidemic') return effect;
  };
  const headings = {
    star: msg.observationView.star,
    planet: msg.tabs.planet,
    cell: msg.observationView.cell,
    creature: msg.observationView.creature,
  };

  return (
    <section class="world-panel" aria-label={headings[view()]}>
      <ObservationTabs
        tabs={episode() === 2 || subject() === 'cell' ? ['star', 'planet', lifeView()] : ['star', 'planet']}
        selected={view()} select={setObservation}
        labels={{star: msg.tabs.system, planet: msg.tabs.planet, cell: msg.tabs.cell, creature: msg.tabs.creature}}
        sound={event()?.flare || current().era === 'radiation' ? 'flare' : current().era === 'eruption' && origin().kind === 'rocky' ? 'eruption' : undefined}
        obscured={!!props.game.scene()} source={event()?.danger ? event()?.tab : undefined} subject={props.game.isNova() ? 'star' : event()?.tab ?? subject()} turn={props.game.last()}
      />
      <SceneView game={props.game} planet={view() === 'planet'} stage={stage()} creature={view() === 'creature'} system={view() === 'star'}
        cell={cell()}>
        <Show
          when={view() === 'planet' || view() === 'star'}
          fallback={
            <Specimen
              home={origin()}
              kind={lifeView()}
              hazard={specimenHazard()}
              wildlife={current().chapter === 3 ? observedHabitat(props.game, stage(), current().era ?? current().hazard) : undefined}
              title={current().era ? msg.observationView.species : current().title}
              chemistry={decisions()}
              biology={biology()}
              intellect={stats().intellect}
              stage={stage()}
              reinforced={props.game.reinforced()}
              cellTurn={current().chapter === 2 ? props.game.stepIndex() : undefined}
              phase={current().phase ?? 0}
            />
          }
        >
          <Planet
            world={planet()} life={props.game.surface()}
            effect={orbitalEffect()}
            weather={weather()}
            decisions={decisions()}
            stats={stats()}
            era={visibleEvent()?.flare ? 'radiation' : observationEra(planetEra(), view())}
            cometStart={view() === 'planet' ? cometStart() : undefined}
            live
            star={view() === 'star'}
            onHome={() => setObservation('planet')}
          />
        </Show>
      </SceneView>
      <Show when={planet().planetLoss}>{loss =>
        <div class="scene-event threat planet-loss">
          <div role="status">
            <strong>⚠ {formatText(msg.sceneView.planetCount, { count: loss().before + ' → ' + loss().after })}</strong>
            <br />{loss().text}
          </div>
          <Show when={planet().merger} keyed>{merger =>
            <PlanetMerger merger={merger} paused={!!(props.game.scene() || props.game.panel() || props.game.rare())} />
          }</Show>
        </div>
      }</Show>
      <SceneDetails life={props.game.surface()} cell={cell()} world={planet()} planet={view() === 'planet'} system={view() === 'star'}
        event={visibleEvent()} tidalEvent={event()?.tidal} mode={view()} turn={props.game.last()}
        chemistry={decisions()} sceneStory={story()}
        cellInfo={cell() && (animation() || story() || visibleEvent()) ? cellDescription() : undefined}>
        <Show when={view() === 'cell'} fallback={creatureText(origin(), biology(), stage())}>
          {animation()?.caption ?? cellDescription()}
          {episode() === 2 && !current().chapter && msg.observationView.division}
        </Show>
      </SceneDetails>
      <Show when={sighting()}>{text => <p class="scene-description">{text()}</p>}</Show>
      <Show when={episode() === 2 && !props.game.successor() && view() === 'creature' &&
        (current().chapter ? props.game.neighbours().known.size > 0 : biology().length >= 4)}>
        <Neighbours game={props.game} stage={stage()} />
      </Show>
    </section>
  );
}
