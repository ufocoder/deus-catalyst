import Journal from './Journal';
import { Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { novaOutcome } from '../game/supernova';
import Aftermath from './Aftermath';

export default function NovaResult({ game }: { game: Game }) {
  const { bonus, message } = novaOutcome(game.stats());
  return (
    <section class="failure-screen">
      <h1>{bonus ? 'Наследие сверхновой' : 'Последняя вспышка'}<span>.</span></h1>
      <p>{message}</p>
      <Aftermath game={game} />
      <Show when={bonus}>
        <p class="life-chance">На каждой планете следующей системы · Органика +{bonus}</p>
      </Show>
      <button class="primary-action" onClick={game.followDust}>К новой системе →</button>
      <div class="result-links">
        <Journal game={game} />
        <button class="reroll" onClick={game.retryEpisode}>Повторить миссию</button>
      </div>
    </section>
  );
}
