import ReplayEpisode from './ReplayEpisode';
import ResultIcon from './ResultIcon';
import { Show, type JSX } from 'solid-js';
import type { Game } from '../game/createGame';
import Journal from './Journal';

export function ResultNote(props: { game: Game }) {
  const nova = () => props.game.screen() === 'nova';
  const won = () => props.game.screen() === 'flight';
  return (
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
  );
}

export default function ResultActions(props: { game: Game; hideNote?: boolean; children?: JSX.Element }) {
  const nova = () => props.game.screen() === 'nova';
  const won = () => props.game.screen() === 'flight';
  const retryIsPrimary = () => !nova() && !won();
  return (
    <>
      <Show when={!props.hideNote}><ResultNote game={props.game} /></Show>
      <div class="result-actions">
        <ReplayEpisode
          game={props.game}
          primary={retryIsPrimary()}
          label={nova() ? 'Повторить миссию' : retryIsPrimary() ? 'Повторить эпизод' : undefined}
        />
        <button
          class={retryIsPrimary() ? 'reroll' : 'primary-action'}
          onClick={() => (nova() ? props.game.followDust() : props.game.restart())}
        >
          {nova() ? 'К новой системе' : won() ? 'Посеять жизнь заново' : 'Найти новый мир'}
          <ResultIcon name={won() ? 'sprout' : 'next'} />
        </button>
        {props.children}
      </div>
    </>
  );
}
