import GamePanels from './GamePanels';
import { createMemo, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { splitPrompt } from '../presentation';
import StoryPanel from './StoryPanel';
import Observation from './Observation';
import Decisions from './Decisions';

export default function Evolution(props: { game: Game }) {
  const { prompt } = props.game;
  const prompts = createMemo(() => props.game.activeSteps().map(step => ({ title: step.title, ...splitPrompt(step.text) })));

  return (
    <section class="play-screen">
      <GamePanels turn={props.game.last()}>
        <Observation game={props.game} />
        <StoryPanel title={props.game.event()?.title ?? props.game.current().title} prompts={prompts()} question={prompt().question}>
          <Show when={prompt().story}>
            <p class="stage-copy">{prompt().story}</p>
          </Show>
        </StoryPanel>
        <Decisions game={props.game} />
      </GamePanels>
    </section>
  );
}
