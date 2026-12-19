import { msg } from '../locales/index.ts';
import ReplayEpisode from './ReplayEpisode';
import ResultIcon from './ResultIcon';
import { Show, type JSX } from 'solid-js';
import type { Game } from '../game/createGame';
import Journal from './Journal';

function canChangePlanet(game: Game) {
  return game.screen() !== 'nova' && game.screen() !== 'flight' && game.candidates().length > 1;
}

export function ResultNote(props: { game: Game }) {
  return (
    <div class="result-note">{msg.resultActions.journal} <Journal game={props.game} />.
      <Show when={props.game.screen() !== 'flight' && !canChangePlanet(props.game)}>
        <div>{msg.resultActions.anotherSystem}</div>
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
          label={nova() ? msg.resultActions.retryMission : retryIsPrimary() ? msg.resultActions.retryEpisode : undefined}
        />
        <Show when={canChangePlanet(props.game)}>
          <button type="button" class="reroll" onClick={props.game.changePlanet}>{msg.resultActions.changePlanet} <ResultIcon name="planet" />
          </button>
        </Show>
        <button
          class={retryIsPrimary() ? 'reroll' : 'primary-action'}
          onClick={() => (nova() ? props.game.followDust() : props.game.restart())}
        >
          {nova() ? msg.resultActions.newSystem : won() ? msg.resultActions.newLife : msg.resultActions.newWorld}
          <ResultIcon name={won() ? 'sprout' : 'next'} />
        </button>
        {props.children}
      </div>
    </>
  );
}
