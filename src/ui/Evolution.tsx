import GamePanels from './GamePanels';
import { createMemo, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { splitPrompt } from '../presentation';
import StoryPanel from './StoryPanel';
import Observation from './Observation';
import Decisions from './Decisions';

export default function Evolution(props: { game: Game }) {
  const { prompt, planetWarning, current } = props.game;
  const prompts = createMemo(() => props.game.activeSteps().map(step => ({ ...splitPrompt(step.text), title: step.title })));

  return (
    <section class="play-screen">
      <GamePanels turn={props.game.last()}>
        <Observation game={props.game} warning={planetWarning() || undefined} />
        <StoryPanel heading={current().chapter ? current().title : undefined} prompts={prompts()} question={prompt().question}>
          <Show when={current().period}>
            <div class="mind-stage">{current().period}</div>
          </Show>
          <Show when={prompt().story}>
            <p class="stage-copy">{prompt().story}</p>
          </Show>
        </StoryPanel>
        <Decisions game={props.game} />
      </GamePanels>
    </section>
  );
}
