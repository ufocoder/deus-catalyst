import { Alert } from './Feedback';
import { Show, For, type JSX } from 'solid-js';

type Props = {
  threat?: string;
  prompts: readonly { story: string; question: string; warning?: string }[];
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
              <p class="stage-copy">{prompt.story}</p>
              {prompt.warning && <p class="world-risk">{prompt.warning}</p>}
              <div class="prompt-title">{prompt.question}</div>
            </div>
          )}
        </For>
      </div>
      <div class="active-prompt" aria-live="polite">
        <Show when={props.threat}>{text => <Alert threat={text()} />}</Show>
        <div>{props.children}</div>
        <h1 class="prompt-title" id="decision-prompt">{props.question}</h1>
      </div>
    </section>
  );
}
