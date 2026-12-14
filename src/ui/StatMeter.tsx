import { Show } from 'solid-js';

type Props = {
  label: string;
  color: string;
  value: number;
  icon?: string;
  goal?: number;
  delta?: number;
  critical: boolean;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
};

export default function StatMeter(props: Props) {
  return (
    <button
      class={`stat stat--${props.color}`}
      classList={{ critical: props.critical }}
      aria-expanded={props.open}
      aria-controls="stat-description"
      aria-label={`${props.label}, ${props.value} из 100${props.critical ? ', критический уровень' : ''}`}
      onClick={props.onToggle}
      onBlur={props.onClose}
    >
      <span class="stat-top">
        <Show when={props.icon}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d={props.icon} fill="currentColor" fill-rule="evenodd" />
          </svg>
        </Show>
        <span>{props.label}</span>
        <Show when={props.delta} keyed>
          {value => <small classList={{ negative: value < 0 }}>{value > 0 ? '+' : '−'}{Math.abs(value)}</small>}
        </Show>
        <Show when={props.critical}>
          <span aria-hidden="true">!</span>
        </Show>
      </span>
      <span class="meter">
        <span style={{ width: props.value + '%' }} />
        <Show when={props.goal}>
          <i class="launch-target" aria-hidden="true" style={{ left: props.goal + '%' }} />
        </Show>
      </span>
    </button>
  );
}
