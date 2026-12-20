import { msg, formatText } from '../locales/index.ts';
import { For, Show } from 'solid-js';

const strongChange = 20;

export function defeatWarning(labels: string[]) {
  return labels.length ? formatText(msg.status.defeatRisks, { risks: labels.join(', ') }) : msg.status.defeat;
}

type Props = {
  icons: readonly string[];
  labels: readonly string[];
  deltas: number[];
  wait?: boolean;
  highlighted?: number;
};

export const strongChangeLabel = formatText(msg.legend.strong, { amount: strongChange });

export default function ChoiceEffects(props: Props) {
  return (
    <span class="choice-effects" style={{ "--effect-count": props.labels.length }}>
      <Show when={!props.wait} fallback={
        <svg viewBox="0 0 16 16" role="img" aria-label={msg.legend.unknown}>
          <path fill="currentColor" d="M5 1h6v2h2v5h-2v2H9v2H6V8h3V6h1V4H6v2H3V3h2zM6 13h3v3H6z"/>
        </svg>
      }>
        <For each={props.deltas.flatMap((d, i) => d ? [i] : [])} fallback={<span role="img" aria-label={msg.choiceEffects.unchanged}>→</span>}>
          {i => {
            const up = () => props.deltas[i] > 0;
            const strong = () => Math.abs(props.deltas[i]) >= strongChange;
            const label = () => {
              const copy = msg.choiceEffects;
              const change = up()
                ? (strong() ? copy.largeIncrease : copy.increased)
                : (strong() ? copy.largeDecrease : copy.decreased);
              return formatText(change, { stat: props.labels[i] });
            };
            return <span role="img" style={{ "grid-column": i + 1 }} title={label()} aria-label={label()}
              classList={{ increase: up(), decrease: !up(), highlighted: props.highlighted === i }}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d={props.icons[i]} fill="currentColor" fill-rule="evenodd" />
              </svg>
              <svg class="effect-arrow" classList={{ single: !strong() }}
                viewBox={strong() ? '0 0 16 16' : '0 0 8 16'} preserveAspectRatio="xMinYMid meet" aria-hidden="true">
                <path d="M1 7l3-4 3 4M4 3v10" />
                <Show when={strong()}><path d="M9 7l3-4 3 4M12 3v10" /></Show>
              </svg>
            </span>;
          }}
        </For>
      </Show>
    </span>
  );
}
