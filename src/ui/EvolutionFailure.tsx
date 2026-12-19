import { retryAdvice } from '../game/retryAdvice';
import ResultActions from './ResultActions';
import type { Game } from '../game/createGame';
import Aftermath from './Aftermath';
import Finale from './Finale';
import { Show } from 'solid-js';

export default function EvolutionFailure(props: { game: Game }) {
  const { episode, deathCause, survived, biology, current, mindEnding } = props.game;

  const advice = () => props.game.last()?.advice ??
    retryAdvice(props.game.failureArt(), episode(), props.game.stepIndex());

  return (
    <section class="failure-screen evolution-failure">
      <h1>
        {!props.game.planet().remaining
          ? 'Последний свет'
          : episode() === 1
            ? 'Жизнь так и не зародилась'
            : props.game.screen() === 'foundation'
              ? 'Поселения разобщены'
              : props.game.screen() === 'mind' && survived()
                ? 'Поселение не возникло'
                : survived()
                  ? 'Эта ветвь не развилась дальше'
                  : 'Вид вымер'}
        <span>.</span>
      </h1>
      <p>{deathCause()} {advice()}</p>
      <Show
        when={props.game.planet().remaining && (mindEnding() || survived())}
        fallback={<Aftermath game={props.game} />}
      >
        <Finale
          game={props.game}
          scene={
            props.game.screen() === 'foundation' ? 'split' :
              mindEnding() ?? (biology().length === 1 ? 'single' : current().stage === 3 ? 'reflex' : 'lineage')
          }
        />
      </Show>
      <ResultActions game={props.game} />
    </section>
  );
}
