import { msg } from '../locales/index.ts';
import { For, Show, type JSX } from 'solid-js';

type Props = {
  title?: string;
  legacy?: string;
  prompts: readonly {
    title?: string;
    story: string;
    question: string;
    legacy?: string | { note: string };
    protection?: { note: string };
  }[];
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
              <div class="prompt-title decision-heading">{prompt.title || msg.storyPanel.decide}</div>
              {prompt.story && <p class="stage-copy">{prompt.story}</p>}
              <Show when={typeof prompt.legacy === 'string' ? prompt.legacy : prompt.legacy?.note}>{legacy =>
                <p class="past-effect"><b>{msg.past.heading}</b> · {legacy()}</p>
              }</Show>
              <Show when={prompt.protection}>{help => <p class="world-risk">{help().note}</p>}</Show>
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
