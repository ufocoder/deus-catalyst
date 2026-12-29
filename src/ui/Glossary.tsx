import { createContext, createMemo, createSignal, For, Show, useContext, type JSX } from 'solid-js';
import { msg } from '../locales/index.ts';
import { glossaryIndex, type Definition } from '../game/glossary';
import type ru from '../locales/glossary/ru.json';
import './glossary.css';

const lang = document.documentElement.lang;
const dictionaries = import.meta.glob<typeof ru>('../locales/glossary/*.json', { import: 'default' });
const { ui, entries: data } = await (dictionaries['../locales/glossary/' + lang + '.json'] ?? dictionaries['../locales/glossary/ru.json'])();
const entries: Record<string,Definition> = data;
const index = glossaryIndex(entries,lang || 'ru');
const chapters = [msg.missions.origins, msg.missions.cells, msg.missions.creatures, msg.missions.mind,
  msg.missions.society, msg.missions.civilization, msg.missions.space];
const numerals = ['I','II','III','IV','V','VI','VII'];
const Open = createContext<(term?: string) => void>();

export function ScienceText(props: { text: string }) {
  const open = useContext(Open);
  if (!open) return <>{props.text}</>;
  const parts = createMemo(() => index.split(props.text));
  return <For each={parts()}>{part => part.id
    ? <button type="button" class="science-word" aria-haspopup="dialog" onClick={() => open(part.id)}>{part.text}</button>
    : part.text}</For>;
}

export function DictionaryButton() {
  const open = useContext(Open);
  return <Show when={open}><button type="button" aria-haspopup="dialog" onClick={() => open?.()}>{ui.title}</button></Show>;
}

export function GlossaryProvider(props: { children: JSX.Element }) {
  let dialog!: HTMLDialogElement;
  let previous: string | undefined;
  let position = 0;
  const [active, setActive] = createSignal(false);
  const [id, select] = createSignal<string>();
  const [query, search] = createSignal('');
  const results = createMemo(() => index.search(query()));
  function focusTitle() {
    dialog.scrollTop = 0;
    dialog.querySelector<HTMLElement>('#science-title')?.focus({preventScroll:true});
  }
  function open(term?: string) {
    previous = undefined;
    position = 0;
    search('');
    select(term);
    setActive(true);
    dialog.showModal();
    focusTitle();
  }
  function inspect(key: string) {
    previous = key;
    position = dialog.scrollTop;
    select(key);
    focusTitle();
  }
  function list() {
    select(undefined);
    focusTitle();
    dialog.scrollTop = position;
    if (previous) dialog.querySelector<HTMLElement>('[data-term="'+previous+'"]')?.focus({preventScroll:true});
  }
  const close = () => dialog.close();
  const Close = () => <button type="button" class="science-close" onClick={close} aria-label={msg.actions.close}>×</button>;
  return <Open.Provider value={open}>
    {props.children}
    <dialog ref={dialog} class="science-dialog" classList={{ 'science-card': !!id() }}
      aria-labelledby="science-title" onClose={() => setActive(false)}
      onClick={e => { if (e.target === dialog) close(); }}>
      <Show when={active()}>
        <Show when={id()} keyed fallback={
          <div class="science-book">
            <header><h2 id="science-title" tabIndex={-1}>{ui.title}</h2><Close /></header>
            <input type="search" aria-label={ui.search} placeholder={ui.search} value={query()}
              onInput={e => search(e.currentTarget.value)} />
            <Show when={!results().length}><p role="status">{ui.empty}</p></Show>
            <For each={chapters}>{(chapter,i) => {
              const terms = createMemo(() => results().filter(k => entries[k].chapter === i()+1));
              return <Show when={terms().length}>
                <h3>{numerals[i()]} · {chapter.title}</h3>
                <For each={terms()}>{key =>
                  <button type="button" data-term={key} onClick={() => inspect(key)}>
                    {entries[key].name}<span aria-hidden="true">›</span>
                  </button>
                }</For>
              </Show>;
            }}</For>
          </div>
        }>{key => {
          const term = entries[key];
          const status = key === 'rnaWorld' || key === 'proto' ? 'hypothesis' : key === 'mindUpload' ? 'fiction' : 'concept';
          return <div class="science-detail">
            <header><span>{ui.title}</span><Close /></header>
            <h2 id="science-title" tabIndex={-1}>{term.name}</h2>
            <small data-status={status}>{ui[status]}</small>
            <p>{term.brief}</p>
            <Show when={key === 'membrane'}><h4>{ui.why}</h4><p>{ui.purpose}</p></Show>
            <details><summary>{ui.more}</summary><p>{term.more}</p></details>
            <button type="button" class="science-ok" onClick={close}>{ui.ok}</button>
            <button type="button" onClick={list}>{previous ? ui.back : ui.all}</button>
          </div>;
        }}</Show>
      </Show>
    </dialog>
  </Open.Provider>;
}
