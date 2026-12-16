import type { Game } from '../game/createGame';
import ResultIcon from './ResultIcon';

export default function ReplayEpisode(props: { game: Game; label?: string; primary?: boolean }) {
  return (
    <button
      type="button"
      class={props.primary ? 'primary-action' : 'replay-episode'}
      onClick={props.game.retryEpisode}
    >
      {props.label ?? 'Переиграть эпизод'}
      <ResultIcon name="replay" />
    </button>
  );
}
