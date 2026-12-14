import ResultActions from './ResultActions';
import type { Game } from '../game/createGame';
import Aftermath from './Aftermath';
import Specimen from '../Specimen';
import { scenery } from '../render/scenery';
import { Show, onMount } from 'solid-js';

export default function EvolutionFailure(props: { game: Game }) {
  const { decisions, episode, origin, stats, deathCause, survived, biology, current } = props.game;

  return (
    <section class="failure-screen">
      <h1>
        {!props.game.planet().remaining ? 'Последний свет' : episode() === 1
          ? 'Жизнь так и не зародилась'
          : survived()
            ? 'Эта ветвь не развилась дальше'
            : 'Вид вымер'}
        <span>.</span>
      </h1>
      <p>{deathCause()}</p>
      <Show when={survived()} fallback={<Aftermath game={props.game} />}>
        <div class="survivor-art">
          <canvas
            width="400"
            height="180"
            aria-hidden="true"
            ref={(el) => onMount(() => scenery(el.getContext('2d')!, origin().terrainSeed).sky('sea'))}
          />
          <Specimen
            home={origin()}
            kind={biology().length === 1 ? 'cell' : 'creature'}
            title="Сохранившаяся линия"
            chemistry={decisions()}
            biology={biology()}
            stage={biology().length === 1 ? 0 : (current().stage ?? 0)}
            phase={current().phase ?? 0}
            intellect={stats().intellect}
          />
        </div>
      </Show>
      <ResultActions game={props.game} />
    </section>
  );
}
