import { Show } from 'solid-js';
import type { Game } from '../game/createGame';
import Journal from './Journal';

export default function ResultActions(props: { game: Game }) {
  const nova = () => props.game.screen() === 'nova';
  const won = () => props.game.screen() === 'flight';
  function proceed() {
    if (nova()) props.game.followDust();
    else if (won()) props.game.restart();
    else props.game.retryEpisode();
  }
  return (
    <div class="result-actions">
      <button class="primary-action" onClick={proceed}>
        {nova() ? 'К новой системе →' : won() ? 'Посеять жизнь' : 'Повторить эпизод'}
      </button>
      <Journal game={props.game} />
      <Show when={!won()}>
        <button class="reroll" onClick={() => nova() ? props.game.retryEpisode() : props.game.restart()}>
          {nova() ? 'Повторить миссию' : props.game.screen() === 'stranded' ? 'Посеять жизнь' : 'Начать новую историю'}
        </button>
      </Show>
    </div>
  );
}
