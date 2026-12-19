import { msg } from '../locales/index.ts';
import ResultActions from './ResultActions';
import type { Game } from '../game/createGame';
import { novaOutcome } from '../game/supernova';
import Aftermath from './Aftermath';
import { EpisodeTime, SummaryLayout } from './EpisodeSummary';

export default function NovaResult({ game }: { game: Game }) {
  const { bonus, message } = novaOutcome(game.stats());
  if (bonus) {
    return (
      <SummaryLayout label={msg.novaResult.complete} title={msg.novaResult.title} description={message}
        artwork={<Aftermath game={game} />}>
        <EpisodeTime game={game} />
        <div class="inherited-effects">
          <h2>{msg.novaResult.inheritance}</h2>
          <p class="trait-effect"><b>+{bonus}</b><span>{msg.novaResult.organic}</span></p>
        </div>
        <ResultActions game={game} />
      </SummaryLayout>
    );
  }
  return (
    <section class="failure-screen">
      <h1>{msg.novaResult.flash}<span>.</span></h1>
      <p>{message} {msg.novaResult.time}</p>
      <Aftermath game={game} />
      <ResultActions game={game} />
    </section>
  );
}
