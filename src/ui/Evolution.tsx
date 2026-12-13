import type { Game } from '../game/createGame';
import { Show } from 'solid-js';
import Observation from './Observation';
import Decisions from './Decisions';
export default function Evolution(props: { game: Game }) {
  const { episode, stepIndex, planet, air, prompt } = props.game;

  return (
    <section class="play-screen">
      <div class="game-panels">
        <section class="story-panel" aria-live="polite">
          <h1 id="decision-prompt">{prompt().question}</h1>
          <Show when={prompt().story}>
            <p class="stage-copy">{prompt().story}</p>
          </Show>
          <Show
            when={planet().kind === 'rocky' && episode() === 1 && stepIndex() === 1 && planet().gravity < 6}
          >
            <p class="world-risk">При слабом притяжении планете трудно удержать газы после ударов.</p>
          </Show>
          <Show
            when={
              planet().kind === 'rocky' &&
              episode() === 1 &&
              stepIndex() === 1 &&
              planet().volcanism === 2 &&
              planet().sunlight === 2
            }
          >
            <p class="world-risk">
              Звезда яркая, вулканы активны. Новые выбросы могут задержать слишком много тепла.
            </p>
          </Show>
          <Show
            when={
              planet().kind === 'rocky' &&
              episode() === 1 &&
              stepIndex() === 4 &&
              planet().flares === 2 &&
              air().pressure < 1
            }
          >
            <p class="world-risk">
              Разреженная атмосфера плохо защищает от частых вспышек. На глубине безопаснее.
            </p>
          </Show>
          <Show
            when={
              planet().kind === 'rocky' &&
              episode() === 1 &&
              stepIndex() === 2 &&
              planet().water === 0 &&
              planet().sunlight === 2
            }
          >
            <p class="world-risk">Воды мало. Под ярким светом отдельные озёра быстро высохнут.</p>
          </Show>
        </section>
        <Observation game={props.game} />
        <Decisions game={props.game} />{' '}
      </div>
    </section>
  );
}
