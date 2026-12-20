import { msg } from '../locales/index.ts';
import type { Report } from '../game/progress';
import { turnFocus } from '../game/observation';
import { createEffect, For, on, Show } from 'solid-js';

export function ObservationTabs<T extends string>(props: {
  tabs: readonly T[];
  selected: T;
  select: (tab: T) => void;
  labels?: Record<T, string>;
  source?: T;
  focus?: (target?: T) => T | undefined;
  turn?: Report;
}) {
  const name = (tab: T) => props.labels?.[tab] ?? tab;
  // Restore the subject of the decision once, leaving manual navigation free.
  createEffect(on(() => props.turn, () => {
    const mode = turnFocus(props.tabs, props.source, props.turn?.mode);
    const target = props.focus?.(mode) ?? mode;
    if (target) props.select(target);
    if (props.source) document.dispatchEvent(new CustomEvent('deus-alert', { detail: props.source }));
  }));
  return (
    <div class="world-head">
      <div class="view-switch" role="group" aria-label={msg.feedback.observation}>
        <For each={props.tabs}>{tab =>
          <button aria-pressed={props.selected === tab}
            aria-description={props.source === tab ? msg.feedback.threat : undefined}
            classList={{ 'event-source': props.source === tab }} onClick={() => props.select(tab)}>
            <Show when={props.source === tab}><span aria-hidden="true">⚠</span></Show>
            {name(tab)}
          </button>
        }</For>
      </div>
    </div>
  );
}
