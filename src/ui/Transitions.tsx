import { msg } from '../locales/index.ts';
import Aftermath from './Aftermath';
import type { Game } from '../game/createGame';
import { isFilm } from '../game/films';
import type { AppearanceFrame } from '../render/visualChange';
import Specimen from '../Specimen';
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
        {kind => (
          <div class={'cinema ' + kind} role={skippable() ? 'button' : 'status'}
            tabIndex={skippable() ? 0 : undefined}
            aria-label={skippable() ? msg.transitions.skip : msg.transitions.extinction}
            onClick={finishScene}>
            <Show when={kind !== 'extinction'} fallback={<Aftermath game={props.game} />}>
              <Show when={beforeScene()} keyed fallback={
                kind === 'cell-encounter'
                  ? <Specimen {...props.game.encounterSpecimen()} fullscreen />
                  : isFilm(kind)
                  ? <HabitatFilm scene={kind} specimen={appearanceFrame().specimen}
                      choices={props.game.screen() === 'foundation' ? props.game.foundation()?.choices : props.game.community()?.choices}
                      finish={finishScene} />
                  : kind === 'planet'
                  ? <Planet world={props.game.planet()} life={props.game.surface()} decisions={props.game.decisions()}
                      stats={props.game.stats()} era={props.game.screen() === 'civilization' ? 'city' : appearanceFrame().era}
                      impact={props.game.impact()} live forming />
                  : kind === 'ocean'
                  ? <ChangeLayer frame={appearanceFrame()} planet />
                  : <Specimen {...appearanceFrame().specimen} fullscreen={kind !== 'organic'}
                      moment={kind === 'cell' || kind === 'creature' ? 'change' : kind}
                      title={kind === 'organic' ? msg.transitions.assembly : msg.transitions.evolution} />
              }>
                {before => <>
                  <ChangeLayer frame={appearanceFrame()} planet={kind === 'planet'} />
                  <ChangeLayer frame={before} planet={kind === 'planet'} previous />
                </>}
              </Show>
              <Show when={kind === 'organic'}>
                <div class="molecule-caption">{msg.transitions.organism}</div>
              </Show>
            </Show>
          </div>
        )}
      </Show>
    </>
  );
}
