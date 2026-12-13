import Skyline from '../Skyline';
import type { Game } from '../game/createGame';
import Planet from '../Planet';
import { Show } from 'solid-js';

export default function VoyageResult(props: { game: Game }) {
  const { decisions, planet, stats, screen, history, restart, beginCivilization } = props.game;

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
            biology={props.game.biology()}
            world={planet()}
            incident={lost.incident}
            levels={lost.society.levels}
            path={lost.society.path}
          />
        )}
      </Show>
      <Show when={screen() === 'stranded'}>
        <button class="primary-action" onClick={beginCivilization}>
          Повторить третий эпизод
        </button>
      </Show>
      <button class={screen() === 'flight' ? 'primary-action' : 'reroll'} onClick={restart}>
        Начать новую историю
      </button>
    </section>
  );
}
