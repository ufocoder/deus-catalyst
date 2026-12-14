import Journal from './Journal';
import type { Game } from '../game/createGame';
import Aftermath from './Aftermath';
import Specimen from '../Specimen';
import { Show } from 'solid-js';

export default function EvolutionFailure(props: { game: Game }) {
  const { decisions, episode, origin, stats, deathCause, restart, survived, biology, current } = props.game;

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
      </Show>
      <button class="primary-action" onClick={props.game.retryEpisode}>
        Повторить эпизод
      </button>
      <div class="result-links">
        <Journal game={props.game} />
        <button class="reroll" onClick={restart}>
          Начать новую историю
        </button>
      </div>
    </section>
  );
}
