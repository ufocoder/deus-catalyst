import { msg } from '../locales/index.ts';
import { retryAdvice } from '../game/retryAdvice';
import ResultActions from './ResultActions';
import type { Game } from '../game/createGame';
import Aftermath from './Aftermath';
import Finale from './Finale';
import { Show } from 'solid-js';

export default function EvolutionFailure(props: { game: Game }) {
  const { episode, deathCause, survived, biology, current, mindEnding } = props.game;
  const single = () => props.game.screen() === 'game' && survived() && biology().length === 1;

  const early = () => props.game.last()?.early;
  const earlyScene = () => {
    if (['community', 'foundation'].includes(props.game.screen())) return 'split';
    if (props.game.screen() === 'mind') return mindEnding() ?? 'memory';
    return current().chapter === 2 ? 'single' : 'lineage';
  };
  const abandoned = () => props.game.screen() === 'foundation' &&
    props.game.planet().remaining && props.game.foundation()?.scores.some(score => score === 0);
  const advice = () => props.game.last()?.advice ??
    retryAdvice(props.game.failureArt(), episode(), props.game.stepIndex());

  return (
    <section class="failure-screen evolution-failure">
      <h1>
        {early() ? msg.statMeter.failed
          : !props.game.planet().remaining
          ? msg.evolutionFailure.lastLight
          : episode() === 1
            ? msg.evolutionFailure.noLife
            : props.game.screen() === 'community' ? msg.evolutionFailure.society
            : props.game.screen() === 'foundation'
              ? msg.evolutionFailure.settlements
              : props.game.screen() === 'mind' && survived()
                ? msg.evolutionFailure.group
                : single() ? msg.evolutionFailure.single
                : survived()
                  ? msg.evolutionFailure.branch
                  : msg.evolutionFailure.extinction}
        <span>.</span>
      </h1>
      <p>{deathCause()} {advice()}</p>
      <Show when={props.game.last()}>{turn =>
        <p class="failure-choice"><strong>{msg.statMeter.lastChoice}</strong> · {[turn().event, turn().label].filter(Boolean).join(' — ')}
          <Show when={turn().changes.length}><br />{turn().changes.join(' · ')}</Show>
        </p>}
      </Show>
      <Show when={!early()} fallback={
        <>
          <div class="goal-illustration">
            <Show when={episode() === 1 && props.game.screen() === 'game'}
              fallback={<Finale game={props.game} scene={earlyScene()} />}>
              <Aftermath game={props.game} />
            </Show>
          </div>
        </>
      }>
        <Show
          when={props.game.planet().remaining && !abandoned() && survived()}
          fallback={<Aftermath game={props.game} scene={abandoned() ? 'ruins' : undefined} />}
        >
          <Finale
            game={props.game}
            scene={
              ['community', 'foundation'].includes(props.game.screen()) ? 'split' :
                mindEnding() ?? (single() ? 'single' : current().stage === 3 ? 'reflex' : 'lineage')
            }
          />
        </Show>
      </Show>
      <ResultActions game={props.game} />
    </section>
  );
}
