import ResultActions from './ResultActions';
import { Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { novaOutcome } from '../game/supernova';
import Aftermath from './Aftermath';

export default function NovaResult({ game }: { game: Game }) {
  const { bonus, message } = novaOutcome(game.stats());
  return (
    <section class="failure-screen">
      <h1>{bonus ? 'Наследие сверхновой' : 'Последняя вспышка'}<span>.</span></h1>
      <p>{message}{!bonus && ' До вспышки доведи сложность хотя бы до 60, устойчивость до 40 и органику до 35.'}</p>
      <Aftermath game={game} />
      <Show when={bonus}>
        <p class="life-chance">На каждой планете следующей системы · Органика +{bonus}</p>
      </Show>
      <ResultActions game={game} />
    </section>
  );
}
