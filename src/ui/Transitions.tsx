import { msg } from '../locales/index.ts';
import Aftermath from './Aftermath';
import type { Game } from '../game/createGame';
import { filmCaption, type FilmCaption } from '../game/filmCaptions';
import { cellEncounter } from '../render/paint';
import { isFilm } from '../game/films';
import type { AppearanceFrame } from '../render/visualChange';
import Specimen from '../Specimen';
import { motionCaption, motionTurn } from '../game/colonyMotion';
import OriginFilm from './OriginFilm';
import { isOriginFilm, originCaption } from '../game/originFilms';
import Planet from '../Planet';
import { createEffect, lazy, onCleanup, Show } from 'solid-js';

const HabitatFilm = lazy(() => import('./HabitatFilm'));

function ChangeLayer(props: { frame: AppearanceFrame; planet: boolean; previous?: boolean }) {
  const frame = props.frame;
  return (
    <div class="change-layer" classList={{ previous: props.previous }} aria-hidden="true">
      {props.planet
        ? <Planet world={frame.world} life={frame.life} decisions={frame.specimen.chemistry} stats={frame.stats}
            era={frame.era} live forming={!props.previous} />
        : <Specimen {...frame.specimen} fullscreen moment="change" />}
    </div>
  );
}

export default function Transitions(props: { game: Game }) {
  const { origin, rupture, scene, beforeScene, appearanceFrame, finishScene, finishRupture } = props.game;
  const skippable = () => !!scene() && scene() !== 'extinction';
  const choices = () => props.game.screen() === 'foundation'
    ? props.game.foundation()?.choices : props.game.community()?.choices;

  function story(kind: NonNullable<ReturnType<Game['scene']>>): FilmCaption | undefined {
    if (kind === 'colony-motion' || isOriginFilm(kind)) {
      const [title, first, second] = kind === 'colony-motion'
        ? motionCaption(props.game.biologyChoices()[motionTurn])
        : originCaption(kind, props.game.decisions());
      return { title, first, second };
    }
    if (isFilm(kind)) {
      return filmCaption(kind, appearanceFrame().specimen.biology, choices(), props.game.mind(), props.game.foundation()?.way);
    }
    if (kind === 'cell-encounter') return cellEncounter(props.game.encounterSpecimen())?.story;
    if (kind === 'organic' || kind === 'colony') return msg.filmText[kind];
    const impact = props.game.impact();
    if (kind === 'planet' && impact) return msg.filmText[impact];
  }

  createEffect(() => {
    if (!skippable()) return;
    function skip(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing ||
          !['Enter', 'Select', 'OK', ' ', 'Escape', 'BrowserBack', 'GoBack'].includes(event.key) && ![461, 10009].includes(event.keyCode)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) finishScene();
    }
    window.addEventListener('keydown', skip, true);
    onCleanup(() => window.removeEventListener('keydown', skip, true));
  });

  return (
    <>
      <Show when={rupture()}>
        {(state) => (
          <div class="rupture" role="status" aria-label={msg.transitions.rupture}>
            <Specimen home={origin()} kind="cell" title={msg.transitions.ruptureTitle}
              chemistry={state().cell} biology={[]} stage={0} phase={0} intellect={0}
              onRuptureEnd={finishRupture} />
          </div>
        )}
      </Show>
      <Show when={scene()} keyed>
        {kind => {
          const caption = story(kind);
          const originScene = isOriginFilm(kind) || kind === 'colony-motion';
          return (
            <div class={'cinema ' + kind} classList={{ narrated: !!caption }} role={skippable() ? 'button' : 'status'}
              tabIndex={skippable() ? 0 : undefined}
              aria-label={caption
                ? [originScene && props.game.names().planet, caption.title, caption.first, caption.second,
                  msg.transitions.skip].filter(Boolean).join(' · ')
                : skippable() ? msg.transitions.skip : msg.transitions.extinction}
              onClick={finishScene}>
              <Show when={kind !== 'extinction'} fallback={<Aftermath game={props.game} />}>
                <Show when={beforeScene()} keyed fallback={
                  kind === 'cell-encounter'
                    ? <Specimen {...props.game.encounterSpecimen()} fullscreen />
                    : isFilm(kind)
                    ? <HabitatFilm scene={kind} specimen={appearanceFrame().specimen} mind={props.game.mind()}
                        way={props.game.foundation()?.way}
                        choices={choices()}
                        finish={finishScene} />
                    : kind === 'planet'
                    ? <Planet world={props.game.planet()} life={props.game.surface()} decisions={props.game.decisions()}
                        stats={props.game.stats()} era={props.game.screen() === 'civilization' ? 'city' : appearanceFrame().era}
                        impact={props.game.impact()} live forming />
                    : kind === 'colony-motion'
                    ? <OriginFilm scene={kind} motion={props.game.biologyChoices()[motionTurn]} frame={appearanceFrame()} name={props.game.names().planet} />
                    : isOriginFilm(kind)
                    ? <OriginFilm scene={kind} frame={appearanceFrame()} name={props.game.names().planet} />
                    : <Specimen {...appearanceFrame().specimen} fullscreen={kind !== 'organic'}
                        moment={kind === 'cell' || kind === 'creature' ? 'change' : kind}
                        title={kind === 'organic' ? msg.transitions.assembly : msg.transitions.evolution} />
                }>
                  {before => <>
                    <ChangeLayer frame={appearanceFrame()} planet={kind === 'planet'} />
                    <ChangeLayer frame={before} planet={kind === 'planet'} previous />
                  </>}
                </Show>
                {caption && (
                  <div class="moment-copy" aria-hidden="true">
                    {kind === 'ocean' && <div class="rain-note">{msg.transitions.origins.rain}</div>}
                    <strong>{caption.title}</strong>
                    <span>{caption.first}</span>
                    <span>{caption.second}</span>
                  </div>
                )}
              </Show>
            </div>
          );
        }}
      </Show>
    </>
  );
}
