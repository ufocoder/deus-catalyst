import ReplayEpisode from './ReplayEpisode';
import { Show, type JSX } from 'solid-js';
import type { Game } from '../game/createGame';
import Journal from './Journal';

export default function ResultActions(props: { game: Game; children?: JSX.Element }) {
  const nova = () => props.game.screen() === 'nova';
  const won = () => props.game.screen() === 'flight';
  function proceed() {
    if (nova()) props.game.followDust();
    else if (won()) props.game.restart();
    else props.game.retryEpisode();
  }
  return (
    <>
      <div class="result-note">
        Все решения сохранились в <Journal game={props.game} />.
        <Show when={!won()}>
          <div>
            <Show
              when={!nova() && props.game.candidates().length > 1}
              fallback="В новой системе можно выбрать другую планету."
            >
              Можно{' '}
              <button type="button" onClick={props.game.changePlanet}>
                сменить планету
              </button>{' '}
              в этой системе или найти новый мир.
            </Show>
          </div>
        </Show>
      </div>
      <div class="result-actions">
        <Show when={won()}>
          <ReplayEpisode game={props.game} />
        </Show>
        <button class="primary-action" onClick={proceed}>
          {nova() ? 'К новой системе →' : won() ? 'Посеять жизнь заново' : 'Повторить эпизод'}
        </button>
        <Show when={!won()}>
          <button class="reroll" onClick={() => (nova() ? props.game.retryEpisode() : props.game.restart())}>
            {nova() ? 'Повторить миссию' : 'Найти новый мир'}
          </button>
        </Show>
        {props.children}
      </div>
    </>
  );
}
