import Aftermath from './Aftermath';
import type { Game } from '../game/createGame';
import Specimen from '../Specimen';
import Planet from '../Planet';
import { Show } from 'solid-js';

export default function Transitions(props: { game: Game }) {
  const { biology, decisions, origin, planet, stats, rupture, scene, finishRupture } = props.game;

  return (
    <>
      {' '}
      <Show when={rupture()}>
        {(state) => (
          <div class="rupture" role="status" aria-label="Протоклетка распадается">
            <Specimen
              home={origin()}
              kind="cell"
              title="Распад протоклетки"
              chemistry={state().cell}
              biology={[]}
              stage={0}
              phase={0}
              intellect={0}
              onRuptureEnd={finishRupture}
            />
          </div>
        )}
      </Show>
      <Show when={scene()}>
        {(kind) => (
          <div class={'cinema ' + kind()} role="status" aria-label="Изменения в мире">
            <Show
              when={kind() === 'ocean' || kind() === 'extinction'}
              fallback={
                <Specimen
                  home={origin()}
                  kind="cell"
                  title={kind() === 'organic' ? 'Сборка молекулы' : 'Эволюция'}
                  chemistry={decisions()}
                  biology={biology()}
                  stage={kind() === 'colony' ? 1 : 0}
                  phase={0}
                  intellect={0}
                  moment={kind()}
                />
              }
            >
              <Show when={kind() !== 'extinction'} fallback={<Aftermath game={props.game} />}>
                <Planet
                  world={planet()}
                  decisions={decisions()}
                  stats={stats()}
                  era="origins"
                  live
                  forming={kind() === 'ocean'}
                />
              </Show>
            </Show>
            <Show when={kind() === 'organic'}>
              <div class="molecule-caption">Образование органических молекул</div>
            </Show>
          </div>
        )}
      </Show>
    </>
  );
}
