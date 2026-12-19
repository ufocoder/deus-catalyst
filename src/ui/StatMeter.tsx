import { msg, formatText } from '../locales/index.ts';
import { Show } from 'solid-js';
import type { ChoiceMotion } from '../game/choiceMotion';
import { statStatus } from '../game/indicators';

type Reading = {
  label: string;
  value: number;
  icon?: string;
  target?: number;
};

type Props = Reading & {
  critical?: boolean;
  unlocked?: boolean;
  motion: ChoiceMotion;
  index: number;
  hot?: boolean;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
};

const statusLabels = {
  critical: msg.statMeter.critical,
  neutral: msg.statMeter.neutral,
  below: msg.statMeter.below,
  reached: msg.statMeter.reached,
  hot: msg.statMeter.hot,
};

export default function StatMeter(props: Props) {
  const delta = () => props.motion.pending()?.deltas[props.index] ?? 0;
  const value = () => props.value + Math.round(delta() * props.motion.progress());
  const status = () => statStatus(value(), props.target, props.hot, props.critical);
  return (
    <button
      class="stat"
      data-status={status()}
      data-unlocked={props.unlocked || undefined}
      aria-expanded={props.open}
      aria-controls="stat-description"
      aria-label={formatText(msg.statMeter.status, { label: props.label, value: value(), status: statusLabels[status()], minimum: props.target === undefined ? '' : formatText(msg.statMeter.minimum, { target: props.target }) })}
      onClick={props.onToggle}
      onBlur={props.onClose}
    >
      <ReadingContent label={props.label} icon={props.icon} value={value()} target={props.target} />
    </button>
  );
}

function ReadingContent(props: Reading) {
  return (
    <>
      <span class="stat-top">
        <Show when={props.icon}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d={props.icon} fill="currentColor" fill-rule="evenodd" />
          </svg>
        </Show>
        <span>{props.label}</span>
        <b class="stat-value">{props.value}</b>
      </span>
      <span class="meter" aria-hidden="true">
        <i class="danger-zone" style={{ width: (props.target ?? 0) + '%' }} />
        <span style={{ width: props.value + '%' }} />
        <Show when={props.target !== undefined}>
          <i class="launch-target" style={{ left: props.target + '%' }} />
        </Show>
      </span>
    </>
  );
}
