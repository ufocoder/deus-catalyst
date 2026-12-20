import { For, Show, createSignal } from 'solid-js';
import { silhouette } from './collectionIcons';
import { catalogue, groups, type Group } from '../game/collection';
import { msg } from '../locales/index.ts';

export default function Collection(p: { items: Set<string>; testing: boolean; failed: boolean; close: () => void }) {
  const [tab, select] = createSignal<Group>('forms');
  const copy = msg.collection;
  const has = (group: Group, id: string) => p.items.has(group + '.' + id);
  return <section class="collection">
    <p>{p.failed ? copy.error : p.testing ? copy.preview : copy.memo}</p>
    <div class="collection-groups">
      <For each={groups}>{group =>
        <button aria-pressed={tab() === group} onClick={() => select(group)}>
          {copy[group]} <small>{catalogue[group].filter(([id]) => has(group, id)).length} / {catalogue[group].length}</small>
        </button>
      }</For>
    </div>
    <ul class="collection-grid" aria-label={copy[tab()]}>
      <For each={catalogue[tab()]}>{([id, label]) =>
        <li classList={{ locked: !has(tab(), id) }}>
          <svg width="32" height="32" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
            <path d={!has(tab(), id) ? 'M4 3h8v2H4zM10 5h2v4h-2zM7 8h4v2H7zM7 12h2v2H7z'
              : (tab() === 'forms' || tab() === 'neighbours') ? silhouette(id) : icons[tab()]} />
          </svg>
          <Show when={has(tab(), id)} fallback={<span aria-label={copy.unknown}>???</span>}>{label}</Show>
        </li>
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
