import { msg } from '../locales/index.ts';
import { For, Show, type JSX } from 'solid-js';

type Props = {
  title?: string;
  legacy?: string;
  prompts: readonly { story: string; question: string }[];
  question: string;
  children: JSX.Element;
};

// Size the grid from complete prompts so a long intro and a long question
// on different turns don't each contribute their maximum height.
export default function StoryPanel(props: Props) {
  return (
    <section class="story-panel" tabIndex={-1} aria-labelledby="decision-prompt">
      <div class="prompt-sizes" aria-hidden="true">
        <For each={props.prompts}>
          {prompt => (
            <div>
              <div class="prompt-title decision-heading">{msg.storyPanel.decide}</div>
              {prompt.story && <p class="stage-copy">{prompt.story}</p>}
              <div class="decision-question">{prompt.question}</div>
            </div>
          )}
        </For>
      </div>
      <div class="active-prompt" aria-live="polite">
        <h1 class="prompt-title decision-heading">{props.title || msg.storyPanel.decide}</h1>
        <div>{props.children}
          <Show when={props.legacy}>{text => <p class="past-effect"><b>{msg.past.heading}</b> · {text()}</p>}</Show>
        </div>
        <p class="decision-question" id="decision-prompt">{props.question}</p>
      </div>
    </section>
  );
}
