import type { Game } from '../game/createGame';

export default function ReplayEpisode({ game }: { game: Game }) {
  return (
    <button type="button" class="replay-episode" onClick={game.retryEpisode}>
      Переиграть эпизод
    </button>
  );
}
