import type { ChoiceMotion } from '../game/choiceMotion';
import { Show } from 'solid-js';

type Props = {
  label: string;
  color: string;
  value: number;
  risks?: number[];
  icon?: string;
  goal?: number;
  motion: ChoiceMotion;
  index: number;
  critical: boolean;
  hot?: boolean;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
};

export default function StatMeter(props: Props) {
  const delta = () => props.motion.pending()?.deltas[props.index] ?? 0;
  const value = () => props.value + Math.round(delta() * props.motion.progress());
  const warning = () => props.risks?.length ? 'Риск · ' + props.risks.join(', ') :
    props.critical ? 'Критично' : props.hot ? 'Перегрев' : props.value < 40 ? 'Мало' :
    props.goal && props.value >= props.goal ? 'Цель достигнута' : props.value >= (props.goal ?? 65) ? 'Хорошо' : 'В норме';
  return (
    <button
      class={`stat stat--${props.color}`}
      classList={{ changing: !!delta(), decreasing: delta() < 0, critical: props.critical, caution: !props.critical && (props.hot || props.value < 40), good: !props.critical && !props.hot && props.value >= (props.goal ?? 65) }}
      data-numbered={props.risks?.length ? 'true' : undefined}
      data-low={!props.critical && !props.hot && props.value < 40 ? 'true' : undefined}
      aria-expanded={props.open}
      aria-controls="stat-description"
      aria-label={`${props.label}, ${props.value} из 100, ${warning()}`}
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
        <b class="stat-value">{value()}</b>
        <Show when={delta()} keyed>
          {value => <small classList={{ negative: value < 0 }}>{value > 0 ? '+' : '−'}{Math.abs(value)}</small>}
        </Show>
      </span>
      <span class="meter">
        <span style={{ width: value() + '%' }} />
        <Show when={props.goal}>
          <i class="launch-target" aria-hidden="true" style={{ left: props.goal + '%' }} />
        </Show>
      </span>
      <span class="stat-warning">{(props.critical || props.hot || props.value < 40) && warning()}</span>
    </button>
  );
}
