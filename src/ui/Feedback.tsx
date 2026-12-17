import { createEffect, For, Show } from 'solid-js';

const destinations: Record<string, string> = {
  Система: 'в системе', Планета: 'на планете', Группа: 'в группе',
  Клетка: 'клетку', Существо: 'существо',
  Общины: 'в общинах', Города: 'в городах',
};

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
  let group!: HTMLDivElement;
  createEffect(() => {
    if (props.title) document.dispatchEvent(new Event('deus-alert'));
  });
  function reveal(tab: T) {
    props.select(tab);
    group.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }
  return (
    <>
      <div class="world-head">
        <div ref={group} class="view-switch" role="group" aria-label="Объект наблюдения">
          <For each={props.tabs}>{tab =>
            <button disabled={props.disabled?.(tab)} aria-pressed={props.selected === tab}
              classList={{ 'event-source': props.source === tab }} onClick={() => props.select(tab)}>
              <Show when={props.source === tab}><span aria-hidden="true">⚠</span></Show>
              {name(tab)}
            </button>
          }</For>
        </div>
      </div>
      <Show when={props.source}>{source =>
        <div class="threat">
          <div role="alert">
            <strong>⚠ {props.title}</strong>
            <Show when={props.detail}>{text => <span> · {text()}</span>}</Show>
          </div>
          <Show when={source() !== props.selected}>
            <button class="event-link" onClick={() => reveal(source())}>
              Показать {destinations[name(source())]} <span aria-hidden="true">→</span>
            </button>
          </Show>
        </div>
      }</Show>
    </>
  );
}
