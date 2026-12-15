import { For, Show } from 'solid-js';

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
        <svg viewBox="0 0 16 16" role="img" aria-label="Ожидание">
          <path fill="currentColor" fill-rule="evenodd" d="M2 0h12v2h-1v3l-3 3 3 3v3h1v2H2v-2h1v-3l3-3-3-3V2H2zM5 2v2l3 3 3-3V2zm0 12h6v-2L8 9l-3 3z"/>
        </svg>
      }>
        <For each={props.deltas.flatMap((d, i) => d ? [i] : [])} fallback={<span role="img" aria-label="Без изменений">→</span>}>
          {i => {
            const up = () => props.deltas[i] > 0;
            const label = () => props.labels[i] + (up() ? ' увеличится' : ' уменьшится');
            return <span role="img" title={label()} aria-label={label()} classList={{ decrease: !up() }}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d={props.icons[i]} fill="currentColor" fill-rule="evenodd" />
              </svg>
              {up() ? '↑' : '↓'}
            </span>;
          }}
        </For>
      </Show>
    </span>
  );
}
