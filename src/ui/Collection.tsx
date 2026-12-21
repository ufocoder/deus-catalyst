import { For, Show, createSignal, onMount } from 'solid-js';
import { silhouette } from './collectionIcons';
import { groups, type Group, type visibleCatalogue } from '../game/collection';
import { formatText, msg } from '../locales/index.ts';

const collectionHints = import.meta.glob<Record<Group, Record<string, string>>>(
  '../locales/hints/*.json', { eager: true, import: 'default' }
)[`../locales/hints/${document.documentElement.lang}.json`];

export default function Collection(p: {
  catalogue: ReturnType<typeof visibleCatalogue>; items: Set<string>; testing: boolean; failed: boolean; close: () => void;
  unread?: string; onViewed: () => void;
}) {
  const available = () => groups.filter(group => p.catalogue[group].length);
  const [tab, select] = createSignal(available().find(group => p.unread?.startsWith(group + '.')) ?? available()[0]);
  onMount(p.onViewed);
  const [hint, setHint] = createSignal<string>();
  const copy = msg.collection;
  const has = (group: Group, id: string) => p.items.has(group + '.' + id);
  return <section class="collection">
    <p>{p.failed ? copy.error : p.testing ? copy.preview : copy.memo}{' '}
      <Show when={p.catalogue[tab()].some(([id]) => !has(tab(), id))}>{copy.prompt}</Show>
    </p>
    <div class="collection-groups">
      <For each={available()}>{group =>
        <button aria-pressed={tab() === group} onClick={() => { setHint(undefined); select(group); }}>
          {copy[group]} <small>{p.catalogue[group].filter(([id]) => has(group, id)).length} / {p.catalogue[group].length}</small>
        </button>
      }</For>
    </div>
    <ul class="collection-grid" aria-label={copy[tab()]}>
      <For each={p.catalogue[tab()]}>{([id, label], index) =>
        <Show when={has(tab(), id)} fallback={<>
          <li class="locked">
            <button aria-expanded={hint() === id} aria-label={formatText(copy.hintLabel, { number: index() + 1 })}
              aria-describedby={hint() === id ? 'collection-hint' : undefined}
              onClick={() => setHint(current => current === id ? undefined : id)}>
              <svg width="32" height="32" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
                <path d="M4 3h8v2H4zM10 5h2v4h-2zM7 8h4v2H7zM7 12h2v2H7z" />
              </svg>
              ???
            </button>
          </li>
          <Show when={hint() === id}>
            <li class="collection-hint" id="collection-hint" role="status"
              ref={el => queueMicrotask(() => el.scrollIntoView({ block: 'nearest' }))}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
                <path d="M7 1h2v4h2v2h4v2h-4v2H9v4H7v-4H5V9H1V7h4V5h2z" />
              </svg>
              {collectionHints[tab()][id]}
            </li>
          </Show>
        </>}>
          <li>
            <svg width="32" height="32" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
              <path d={tab() === 'forms' || tab() === 'neighbours' ? silhouette(id) : icons[tab()]} />
            </svg>
            {label}
          </li>
        </Show>
      }</For>
    </ul>
    <button onClick={p.close}>{msg.actions.close}</button>
  </section>;
}
const icons: Partial<Record<Group, string>> = {
  governments: 'M7 1h2v2h3v2h3v2H1V5h3V3h3zM2 8h2v5H2zm5 0h2v5H7zm5 0h2v5h-2zM1 14h14v2H1z',
  events: 'M7 0h2v5h2v2h5v2h-5v2H9v5H7v-5H5V9H0V7h5V5h2z',
  endings: 'M7 0h2v2h2v9H5V2h2zM3 7h1v7H1v-4h2zm9 0h1v3h2v4h-3zM7 12h2v4H7z',
};
