import { ScienceText } from './Glossary';
import GamePanels from './GamePanels';
import { createMemo, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { turnScene } from '../game/turnScene';
import { steps as chemistrySteps } from '../scenarios/chemistry';
import { systemAt } from '../world';
import { splitPrompt } from '../presentation';
import StoryPanel from './StoryPanel';
import Observation from './Observation';
import Decisions from './Decisions';

export default function Evolution(props: { game: Game }) {
  const { prompt, activeSteps, origin, episode, isNova } = props.game;
  // Measure environmental variants before their turn so the answers stay put
  // when a hazard replaces a shorter scripted question.
  const prompts = createMemo(() => activeSteps().flatMap((step, index) => {
    const base = { title: step.title, ...splitPrompt(step.text) };
    if (isNova()) return [base];
    const world = systemAt(origin(), (episode() === 2 ? chemistrySteps.length : 0) + index);
    const event = turnScene(step, world, episode(), index, []);
    return event ? [base, { title: event.title, ...splitPrompt(event.step.text) }] : [base];
  }));
  const title = () => props.game.event()?.title ?? props.game.current().title;

  return (
    <section class="play-screen" data-chapter={props.game.current().chapter ?? episode()}>
      <GamePanels turn={props.game.last()}>
        <Observation game={props.game} />
        <StoryPanel title={title()} prompts={prompts()} question={prompt().question}>
          <Show when={prompt().story}>
            <p class="stage-copy"><ScienceText text={prompt().story} /></p>
          </Show>
        </StoryPanel>
        <Decisions game={props.game} />
      </GamePanels>
    </section>
  );
}
