import ResultActions from './ResultActions';
import Skyline from '../Skyline';
import type { Game } from '../game/createGame';
import Planet from '../Planet';
import { Show } from 'solid-js';

export default function VoyageResult(props: { game: Game }) {
  const { decisions, planet, stats, screen, history } = props.game;

  return (
    <section class="failure-screen voyage">
      <div class="eyebrow">{screen() === 'flight' ? 'Третий эпизод завершён' : 'Третий эпизод'}</div>
      <h1>
        {screen() === 'flight' ? 'За пределами планеты' : 'Полёт отменён'}
        <span>.</span>
      </h1>
      <p>
        {screen() === 'flight'
          ? 'На борту представители трёх видов. Впервые они видят родную планету из космоса. Снизу приходит сообщение на общем языке. «Мы вас слышим».'
          : history().at(-1)}
      </p>
      <Show
        when={props.game.lostCity()}
        keyed
        fallback={<Planet world={planet()} decisions={decisions()} stats={stats()} era="city" live />}
      >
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
