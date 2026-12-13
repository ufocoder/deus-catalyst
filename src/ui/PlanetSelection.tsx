import type { Game } from '../game/createGame';
import Planet from '../Planet';
import { createMemo, For } from 'solid-js';
import { startingConditions, systemAt } from '../world';
import { planetNames } from '../game/indicators';

export default function PlanetSelection(props: { game: Game }) {
  const { origin, planet, stats, candidates, selectOrbit, beginChemistry, restart } = props.game;

  return (
    <section class="game-panels selection">
      <div class="story-panel">
        <h1 class="stage-copy">Где начнётся история жизни?</h1>
      </div>
      <section class="world-panel" aria-label="Карта системы">
        <Planet world={planet()} decisions={[]} stats={stats()} star onOrbit={selectOrbit} />
      </section>
      <div class="control-panel">
        <div class="orbit-list" role="group" aria-label="Планеты системы">
          <For each={candidates()}>
            {(body, index) => {
              const preview = createMemo(() => systemAt({ ...origin(), ...body }, 0));
              return (
                <button
                  class="orbit-option"
                  aria-pressed={origin().slot === body.slot}
                  onClick={() => selectOrbit(body.slot)}
                >
                  <span class="thumbnail" aria-hidden="true">
                    <Planet world={preview()} decisions={[]} stats={startingConditions(preview())} />
                  </span>
                  <span>
                    {planetNames[body.kind]}
                    <small>Орбита {index() + 1}</small>
                  </span>
                  <span class="pick-indicator" aria-hidden="true" />
                </button>
              );
            }}
          </For>
        </div>
        <button class="primary-action" onClick={beginChemistry}>
          Начать на этой планете <span>→</span>
        </button>
        <button class="reroll" onClick={restart}>
          Другая система
        </button>
      </div>
    </section>
  );
}
