import ResultActions from './ResultActions';
import type { Game } from '../game/createGame';
import { novaOutcome } from '../game/supernova';
import Aftermath from './Aftermath';
import { EpisodeTime, SummaryLayout } from './EpisodeSummary';

export default function NovaResult({ game }: { game: Game }) {
  const { bonus, message } = novaOutcome(game.stats());
  if (bonus) {
    return (
      <SummaryLayout label="Миссия завершена" title="Наследие сверхновой" description={message}
        artwork={<Aftermath game={game} />}>
        <EpisodeTime game={game} />
        <div class="inherited-effects">
          <h2>Что унаследуют планеты новой системы</h2>
          <p class="trait-effect"><b>+{bonus}</b><span>к запасу органики на каждой планете</span></p>
        </div>
        <ResultActions game={game} />
      </SummaryLayout>
    );
  }
  return (
    <section class="failure-screen">
      <h1>Последняя вспышка<span>.</span></h1>
      <p>{message} До вспышки доведи сложность хотя бы до 60, устойчивость до 40 и органику до 35.</p>
      <Aftermath game={game} />
      <ResultActions game={game} />
    </section>
  );
}
