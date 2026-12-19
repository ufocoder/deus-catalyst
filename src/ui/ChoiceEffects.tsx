import { msg } from '../locales/index.ts';
import { For, Show } from 'solid-js';

const strongChange = 20;

type Props = {
  icons: readonly string[];
  labels: readonly string[];
  deltas: number[];
  wait?: boolean;
};

export default function ChoiceEffects(props: Props) {
  return (
    <span class="choice-effects">
      <Show when={!props.wait} fallback={
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path fill="currentColor" d="M5 1h6v2h2v5h-2v2H9v2H6V8h3V6h1V4H6v2H3V3h2zM6 13h3v3H6z"/>
        </svg>
      }>
        <For each={props.deltas.flatMap((d, i) => d ? [i] : [])} fallback={<span role="img" aria-label={msg.choiceEffects.unchanged}>→</span>}>
          {i => {
            const up = () => props.deltas[i] > 0;
            const strong = () => Math.abs(props.deltas[i]) >= strongChange;
            const label = () => props.labels[i] + (strong() ? msg.choiceEffects.strong : '') + (up() ? msg.choiceEffects.increased : msg.choiceEffects.decreased);
            return <span role="img" title={label()} aria-label={label()} classList={{ increase: up(), decrease: !up() }}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d={props.icons[i]} fill="currentColor" fill-rule="evenodd" />
              </svg>
              {(up() ? '↑' : '↓').repeat(strong() ? 2 : 1)}
            </span>;
          }}
        </For>
      </Show>
    </span>
  );
}
