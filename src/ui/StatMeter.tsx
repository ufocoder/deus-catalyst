import { msg, formatText } from '../locales/index.ts';
import { createEffect, onCleanup, Show } from 'solid-js';
import type { ChoiceMotion } from '../game/choiceMotion';
import { useReading } from './audioMood';
import { statStatus } from '../game/indicators';

type Reading = {
  label: string;
  value: number;
  icon?: string;
  target?: number;
};

type Props = Reading & {
  description: string;
  fullLabel?: string;
  change?: number;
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
  // React to the committed result, not intermediate values during a choice animation.
  useReading(() => statStatus(props.value, props.target, props.hot, props.critical));
  const delta = () => props.motion.pending()?.deltas[props.index] ?? 0;
  const value = () => props.value + Math.round(delta() * props.motion.progress());
  const status = () => statStatus(value(), props.target, props.hot, props.critical);
  let description: HTMLDivElement | undefined;
  function showDescription(element: HTMLDivElement) {
    description = element;
    // On phones the description follows the meters in normal document flow.
    queueMicrotask(() => {
      if (element.isConnected) element.scrollIntoView({ block: 'nearest' });
    });
  }
  createEffect(() => {
    if (!props.open) return;
    function dismiss(event: Event) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      // Let the next meter replace the hint without collapsing the layout mid-tap.
      if (target.closest('.stat') || (event.type === 'focusin' && !target.matches(':focus-visible'))) return;
      if (!description?.contains(target)) props.onClose();
    }
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') props.onClose();
    }
    // Collapsing the row on pointerdown can move the tapped button before click.
    document.addEventListener('click', dismiss, true);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', key);
    onCleanup(() => {
      document.removeEventListener('click', dismiss, true);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', key);
    });
  });
  return (
    <>
      <button
        class="stat"
        data-stat={props.index + 1}
        data-status={status()}
        data-unlocked={props.unlocked || undefined}
        aria-expanded={props.open}
        aria-describedby={props.open ? 'stat-description' : undefined}
        aria-controls={props.open ? 'stat-description' : undefined}
        aria-label={formatText(msg.statMeter.status, { label: props.label, value: value(), status: statusLabels[status()], minimum: props.target === undefined ? '' : formatText(msg.statMeter.minimum, { target: props.target }) })}
        onClick={props.onToggle}
      >
        <ReadingContent label={props.label} icon={props.icon} value={value()} target={props.target} />
      </button>
      <Show when={props.open}>
        <div id="stat-description" ref={showDescription} role="status">
          <strong>
            {props.fullLabel ?? props.label} · {value()}
            <Show when={props.change} keyed>{d => ` (${d > 0 ? '+' : ''}${d})`}</Show>
          </strong>
          <Show when={props.target !== undefined}>
            <span>{formatText(msg.statMeter.target, { target: props.target! })} · {value() === props.target
              ? msg.statMeter.reached
              : formatText(value() < props.target! ? msg.statMeter.shortfall : msg.statMeter.surplus,
                { count: Math.abs(value() - props.target!) })}</span>
          </Show>
          <div>{props.description}</div>
        </div>
      </Show>
    </>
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
