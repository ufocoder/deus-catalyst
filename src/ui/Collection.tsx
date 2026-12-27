import WorldArchive from './WorldArchive';
import { instincts } from '../game/wildlife';
import type { FormId } from '../game/formTraits';
import { legacySummary } from '../game/formLegacy.ts';
import { For, Show, createSignal, onMount } from 'solid-js';
import { collectionIcon } from './collectionIcons';
import { groups, type Group, type visibleCatalogue } from '../game/collection';
import { formatText, msg } from '../locales/index.ts';
import { traitSummary } from '../game/formTraits';

function behaviour(key: string) {
  if (!Object.hasOwn(instincts, key)) return;
  const [hunt, social, brood] = instincts[key as FormId];
  const copy = msg.wildlife;
  return [copy.title, copy[hunt], copy[social], copy[brood]].join(' · ');
}

const collectionHints = import.meta.glob<Record<Group, Record<string, string>>>(
  '../locales/hints/*.json', { eager: true, import: 'default' }
)[`../locales/hints/${document.documentElement.lang}.json`];

export default function Collection(p: {
  catalogue: ReturnType<typeof visibleCatalogue>; items: Set<string>; testing: boolean; failed: boolean;
  unread?: string; target?: string; onViewed: () => void;
}) {
  const available = () => groups.filter(group => p.catalogue[group].length);
  const target = p.target ?? p.unread;
  const [tab, select] = createSignal(available().find(group => target?.startsWith(group + '.')) ?? available()[0]);
  const [archive, showArchive] = createSignal(false);
  const [selected, setSelected] = createSignal(target);
  onMount(p.onViewed);
  const copy = msg.collection;
  const reasons: Record<Group, Record<string, string>> = copy.reasons;
  const has = (group: Group, id: string) => p.items.has(group + '.' + id);
  return <section class="collection">
    <p>{p.failed ? copy.error : p.testing ? copy.preview : copy.memo}{' '}
      <Show when={!archive() && p.catalogue[tab()].some(([id]) => has(tab(), id))}>{copy.inspect} </Show>
      <Show when={!archive() && p.catalogue[tab()].some(([id]) => !has(tab(), id))}>{copy.prompt}</Show>
    </p>
    <div class="collection-groups">
      <For each={available()}>{group =>
        <button aria-pressed={!archive() && tab() === group} onClick={() => { showArchive(false); setSelected(undefined); select(group); }}>
          {copy[group]} <small>{p.catalogue[group].filter(([id]) => has(group, id)).length} / {p.catalogue[group].length}</small>
        </button>
      }</For>
      <Show when={!p.testing}><button aria-pressed={archive()} onClick={() => showArchive(!archive())}>{msg.living.archive}</button></Show>
    </div>
    <Show when={!archive()} fallback={<WorldArchive/>}>
    <ul class="collection-grid" aria-label={copy[tab()]}>
      <For each={p.catalogue[tab()]}>{([id, label], index) => {
        const key = () => tab() + '.' + id;
        const unlocked = () => p.items.has(key());
        const expanded = () => selected() === key();
        return <>
          <li classList={{ locked: !unlocked() }} aria-current={expanded() ? 'true' : undefined}>
            <button type="button" aria-expanded={expanded()}
              aria-label={unlocked() ? label : formatText(copy.hintLabel, { number: index() + 1 })}
              aria-describedby={expanded() ? 'collection-detail' : undefined}
              onClick={() => setSelected(expanded() ? undefined : key())}>
              <svg width="32" height="32" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
                <path data-entry={unlocked() ? id : undefined} fill-rule="evenodd"
                  d={unlocked() || tab() === 'forms' ? collectionIcon(tab(), id) : 'M4 3h8v2H4zM10 5h2v4h-2zM7 8h4v2H7zM7 12h2v2H7z'} />
              </svg>
              <Show when={unlocked()}>{label}</Show>
            </button>
          </li>
          <Show when={expanded()}>
            <li class="collection-hint" classList={{ earned: unlocked() }} id="collection-detail" role="status"
              ref={el => queueMicrotask(() => el.scrollIntoView({ block: 'nearest' }))}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
                <path d={unlocked() ? 'M2 7h2v2h2v2h1V9h2V7h2V5h2V3h2v4h-2v2h-2v2H9v2H5v-2H3V9H2z'
                  : 'M7 1h2v4h2v2h4v2h-4v2H9v4H7v-4H5V9H1V7h4V5h2z'} />
              </svg>
              <span>
                <Show when={unlocked()}><strong>{label}</strong></Show>
                {unlocked() ? reasons[tab()][id] : collectionHints[tab()][id]}
                <Show when={unlocked() && tab() === 'forms'}>
                  <strong>{behaviour(id)}</strong>
                  <For each={traitSummary(id)}>{line => <span style={{ display: 'block' }}>{line}</span>}</For>
                  <strong>{msg.formLegacy.rule}</strong>
                  <For each={legacySummary(id)}>{line => <span style={{ display: 'block' }}>{line}</span>}</For>
                </Show>
              </span>
            </li>
          </Show>
        </>;
      }}</For>
    </ul></Show>
  </section>;
}
