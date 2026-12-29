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
const Glossary = createContext<{ open: (term?: string) => void; episode: () => number }>();

export function ScienceText(props: { text: string }) {
  const glossary = useContext(Glossary);
  if (!glossary) return <>{props.text}</>;
  const parts = createMemo(() => index.split(props.text, glossary.episode()));
  return <For each={parts()}>{part => part.id
    ? <button type="button" class="science-word" aria-haspopup="dialog" onClick={() => glossary.open(part.id)}>{part.text}</button>
    : part.text}</For>;
}

export function DictionaryButton() {
  const glossary = useContext(Glossary);
  return <Show when={glossary?.episode()}><button type="button" aria-haspopup="dialog" onClick={() => glossary?.open()}>{ui.title}</button></Show>;
}

export function GlossaryProvider(props: { episode: number; children: JSX.Element }) {
  let dialog!: HTMLDialogElement;
  let previous: string | undefined;
  let position = 0;
  const [active, setActive] = createSignal(false);
  const [id, select] = createSignal<string>();
  const [query, search] = createSignal('');
  const [sections, setSections] = createSignal<Record<number, boolean>>({});
  const [matches, setMatches] = createSignal<Record<number, boolean>>({});
  const searching = () => !!query().trim();
  function expanded(number: number) {
    return searching() ? matches()[number] ?? true : sections()[number] ?? (number === props.episode);
  }
  function toggle(number: number) {
    const update = searching() ? setMatches : setSections;
    update(state => ({ ...state, [number]: !expanded(number) }));
  }
  function filter(value: string) {
    setMatches({});
    search(value);
  }
  const results = createMemo(() => index.search(query(), props.episode));
  function focusTitle() {
    dialog.scrollTop = 0;
    dialog.querySelector<HTMLElement>('#science-title')?.focus({preventScroll:true});
  }
  function open(term?: string) {
    previous = undefined;
    position = 0;
    filter('');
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
  return <Glossary.Provider value={{ open, episode: () => props.episode }}>
    {props.children}
    <dialog ref={dialog} class="science-dialog" classList={{ 'science-card': !!id() }}
      aria-labelledby="science-title" onClose={() => setActive(false)}
      onClick={e => { if (e.target === dialog) close(); }}>
      <Show when={active()}>
        <Show when={id()} keyed fallback={
          <div class="science-book">
            <header><h2 id="science-title" tabIndex={-1}>{ui.title}</h2><Close /></header>
            <input type="search" aria-label={ui.search} placeholder={ui.search} value={query()}
              onInput={e => filter(e.currentTarget.value)} />
            <Show when={!results().length}><p role="status">{ui.empty}</p></Show>
            <For each={chapters}>{(chapter,i) => {
              const number = i() + 1;
              const terms = createMemo(() => results().filter(k => entries[k].chapter === number));
              return <Show when={terms().length}>
                <div class="science-section">
                  <h3><button type="button" aria-expanded={expanded(number)}
                    aria-controls={'science-section-' + number} onClick={() => toggle(number)}>
                    {numerals[i()]} · {chapter.title}
                  </button></h3>
                  <div id={'science-section-' + number} hidden={!expanded(number)}>
                    <For each={terms()}>{key =>
                      <button type="button" data-term={key} onClick={() => inspect(key)}>
                        {entries[key].name}<span aria-hidden="true">›</span>
                      </button>
                    }</For>
                  </div>
                </div>
              </Show>;
            }}</For>
            <Show when={props.episode < chapters.length}><p class="science-locked">{ui.locked}</p></Show>
          </div>
        }>{key => {
          const term = entries[key];
          const status = key === 'rnaWorld' || key === 'proto' ? 'hypothesis' : key === 'mindUpload' ? 'fiction' : 'concept';
          return <div class="science-detail">
            <header><span>{ui.title}</span><Close /></header>
            <h2 id="science-title" tabIndex={-1}>{term.name}</h2>
            <small data-status={status}>{ui[status]}</small>
            <p>{term.brief}{lang === 'zh' ? '' : ' '}{term.more}</p>
            <Show when={key === 'membrane'}><h4>{ui.why}</h4><p>{ui.purpose}</p></Show>
            <button type="button" class="science-ok" onClick={close}>{ui.ok}</button>
            <button type="button" onClick={list}>{previous ? ui.back : ui.all}</button>
          </div>;
        }}</Show>
      </Show>
    </dialog>
  </Glossary.Provider>;
}
