import type { Report } from '../game/progress';
import { createEffect, For, on, Show } from 'solid-js';

export function ObservationTabs<T extends string>(props: {
  tabs: readonly T[];
  selected: T;
  select: (tab: T) => void;
  labels?: Record<T, string>;
  disabled?: (tab: T) => boolean;
  source?: T;
  advisory?: T;
  turn?: Report;
}) {
  const name = (tab: T) => props.labels?.[tab] ?? tab;
  // Focus the event once per turn, so players can still explore other tabs.
  createEffect(on(() => props.turn, () => {
    const target = props.source ?? props.advisory;
    if (target) props.select(target);
    if (props.source) document.dispatchEvent(new Event('deus-alert'));
  }));
  return (
    <div class="world-head">
      <div class="view-switch" role="group" aria-label="Объект наблюдения">
        <For each={props.tabs}>{tab =>
          <button disabled={props.disabled?.(tab)} aria-pressed={props.selected === tab}
            aria-description={props.source === tab ? 'Есть угроза' : undefined}
            classList={{ 'event-source': props.source === tab }} onClick={() => props.select(tab)}>
            <Show when={props.source === tab}><span aria-hidden="true">⚠</span></Show>
            {name(tab)}
          </button>
        }</For>
      </div>
    </div>
  );
}
