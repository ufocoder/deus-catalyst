import Journal from './Journal';
import Skyline from '../Skyline';
import type { Game } from '../game/createGame';
import Planet from '../Planet';
import { Show } from 'solid-js';

export default function VoyageResult(props: { game: Game }) {
  const { decisions, planet, stats, screen, history, restart, retryEpisode } = props.game;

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
        <button class="primary-action" onClick={retryEpisode}>
          Повторить эпизод
        </button>
      </Show>
      <Show when={screen() === 'flight'}>
        <button class="primary-action" onClick={restart}>Начать новую историю</button>
      </Show>
      <div class="result-links">
        <Journal game={props.game} />
        <Show when={screen() === 'stranded'}>
          <button class="reroll" onClick={restart}>Начать новую историю</button>
        </Show>
      </div>
    </section>
  );
}
