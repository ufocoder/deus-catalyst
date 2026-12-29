import { ScienceText } from './Glossary';
import { msg } from '../locales/index.ts';
import { Show, type JSX } from 'solid-js';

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

export default function StoryPanel(props: Props) {
  return (
    <section class="story-panel" tabIndex={-1} aria-labelledby="decision-prompt">
      <div class="active-prompt" aria-live="polite">
        <p class="prompt-title decision-heading">{props.title || msg.storyPanel.decide}</p>
        <h1 class="decision-question" id="decision-prompt"><ScienceText text={props.question} /></h1>
        <div>{props.children}
          <Show when={props.legacy}>{text => <p class="past-effect"><b>{msg.past.heading}</b> · {text()}</p>}</Show>
        </div>
      </div>
    </section>
  );
}
