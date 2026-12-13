import type { Game } from '../game/createGame';
import Planet from '../Planet';

export default function EvolutionFailure(props: { game: Game }) {
  const { decisions, episode, planet, stats, deathCause, restart, planetEra } = props.game;

  return (
    <section class="failure-screen">
      <h1>
        {episode() === 1 ? 'Жизнь так и не зародилась' : 'Эта ветвь не развилась дальше'}
        <span>.</span>
      </h1>
      <p>{deathCause()}</p>
      <Planet world={planet()} decisions={decisions()} stats={stats()} era={planetEra()} />
      <button class="primary-action" onClick={restart}>
        Начать заново
      </button>
    </section>
  );
}
