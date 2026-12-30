import { msg } from '../locales/index.ts';
import ReplayEpisode from './ReplayEpisode';
import ResultIcon from './ResultIcon';
import { createSignal, Show, type JSX } from 'solid-js';
import type { Game } from '../game/createGame';
import DifficultyButtons from './DifficultyButtons';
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

export default function ResultActions(props: { game: Game; hideNote?: boolean; share?: JSX.Element; children?: JSX.Element }) {
  const nova = () => props.game.screen() === 'nova';
  const won = () => props.game.screen() === 'flight';
  const retryIsPrimary = () => !nova() && !won();
  const [choosing, setChoosing] = createSignal(false);
  let heading!: HTMLHeadingElement;
  let newGame!: HTMLButtonElement;

  function showDifficulty(open: boolean) {
    setChoosing(open);
    queueMicrotask(() => (open ? heading : newGame).focus());
  }

  return (
    <Show when={!choosing()} fallback={
      <div class="result-actions result-difficulty" role="group" aria-labelledby="new-difficulty-title"
        onKeyDown={e => { if (e.key === 'Escape') showDifficulty(false); }}>
        <div>
          <h2 id="new-difficulty-title" ref={heading} tabIndex={-1}>{msg.prologue.difficulty}</h2>
          <p>{msg.resultActions.keepDiscoveries}</p>
        </div>
        <DifficultyButtons text={msg.prologue} onChoose={props.game.restart} />
        <button type="button" class="back-to-result" onClick={() => showDifficulty(false)}>
          {msg.resultActions.backToResult} <ResultIcon name="back" />
        </button>
      </div>
    }>
      <Show when={!props.hideNote}><ResultNote game={props.game} /></Show>
      <div class="result-actions">
        <Show when={!won()}>
          <ReplayEpisode
            game={props.game}
            primary={retryIsPrimary()}
            label={nova() ? msg.resultActions.retryMission : msg.resultActions.retryEpisode}
          />
        </Show>
        <Show when={canChangePlanet(props.game)}>
          <button type="button" class="reroll" onClick={props.game.changePlanet}>{msg.resultActions.changePlanet} <ResultIcon name="planet" />
          </button>
        </Show>
        {props.share}
        <button
          ref={newGame}
          type="button"
          class={retryIsPrimary() ? 'reroll' : 'primary-action'}
          onClick={() => showDifficulty(true)}
        >
          {nova() ? msg.resultActions.newSystem : won() ? msg.resultActions.newLife : msg.resultActions.newWorld}
          <ResultIcon name={won() ? 'sprout' : 'next'} />
        </button>
        {props.children}
      </div>
    </Show>
  );
}
