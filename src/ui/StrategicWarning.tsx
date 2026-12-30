import { createMemo, Show } from 'solid-js';
import type { strategicRisk } from '../game/warnings';

export function createStrategicWarning(read: () => ReturnType<typeof strategicRisk>) {
  const risk = createMemo(read);
  const Warning = () => <Show when={risk()}>{info =>
    <div class="strategic-warning" role="status">{info().message}</div>
  }</Show>;
  return { risk, Warning };
}

export function ChoiceLabel(props: { label: string; warning?: string }) {
  return <span title={props.warning}>
    <Show when={props.warning}>{warning =>
      <span class="choice-risk" role="img" aria-label={warning()}>⚠︎&nbsp;</span>
    }</Show>
    {props.label}
  </span>;
}
