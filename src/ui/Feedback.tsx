import { createEffect, For, Show } from 'solid-js';

export function ObservationTabs<T extends string>(props: {
  tabs: readonly T[];
  selected: T;
  select: (tab: T) => void;
  labels?: Record<T, string>;
  disabled?: (tab: T) => boolean;
  source?: T;
  title?: string;
  detail?: string;
}) {
  const name = (tab: T) => props.labels?.[tab] ?? tab;
  createEffect(() => {
    if (props.title) document.dispatchEvent(new Event('deus-alert'));
  });
  return (
    <>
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
      <Show when={props.source === props.selected}>
        <div class="threat" role="alert">
          <strong>⚠ {props.title}</strong>
          <Show when={props.detail}>{text => <span> · {text()}</span>}</Show>
        </div>
      </Show>
    </>
  );
}
