import ResultActions from './ResultActions';
import Skyline from '../Skyline';
import type { Game } from '../game/createGame';
import Finale from './Finale';
import { Show } from 'solid-js';

export default function VoyageResult(props: { game: Game }) {
  const { planet, screen, history } = props.game;

  return (
    <section class="failure-screen voyage">
      <div class="eyebrow">{screen() === 'flight' ? 'Четвёртый эпизод завершён' : 'Четвёртый эпизод'}</div>
      <h1>
        {screen() === 'flight' ? 'За пределами планеты' : 'Полёт отменён'}
        <span>.</span>
      </h1>
      <p>{history().at(-1)}</p>
      <Show when={props.game.lostCity()} keyed fallback={<Finale game={props.game} scene="flight" />}>
        {(lost) => (
          <Skyline
            final
            biology={props.game.biology()}
            world={planet()}
            incident={lost.incident}
            levels={lost.society.levels}
            path={lost.society.path}
          />
        )}
      </Show>
      <ResultActions game={props.game} />
    </section>
  );
}
