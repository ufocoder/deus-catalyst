import { Show } from 'solid-js';
import { goalGap } from '../game/goalGap';
import { formatText, msg } from '../locales/index.ts';

export default function GoalHint(props: {
  labels: string[];
  values: number[];
  targets: (number | undefined)[];
  remaining?: number;
}) {
  const gap = () => goalGap(props.values, props.targets);
  return <Show when={gap()}>{item =>
    <p class="goal-hint" role="status">
      <strong>{props.labels[item().index]} {props.values[item().index]}/{item().target}</strong>
      {' · '}{formatText(msg.statMeter.shortfall, { count: item().missing })}
      <Show when={props.remaining !== undefined}>
        {' · '}{formatText(msg.statMeter.turnsLeft, { count: props.remaining! })}
      </Show>
    </p>
  }</Show>;
}
