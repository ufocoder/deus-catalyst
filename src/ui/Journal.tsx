import EvolutionTrail from './EvolutionTrail';
import { msg } from '../locales/index.ts';
import { journalAge, journalChapters, journalEntry, type JournalFilter, type JournalRecord } from '../game/journal';
import PlanetProfile from './PlanetProfile';
import type { Game } from '../game/createGame';
import { For, Show, createMemo, createSignal, createUniqueId } from 'solid-js';
import { Portal } from 'solid-js/web';

const copy = msg.journalView;
const filters: JournalFilter[] = ['all', 'disaster', 'evolution', 'decision'];

function JournalItem(props: { entry: JournalRecord }) {
  const entry = props.entry;
  const { event, action } = journalEntry(entry.text);
  return (
    <p classList={{ 'log-disaster': !!entry.disaster }}>
      <span class="log-time">
        <Show when={entry.age !== undefined}>{copy.age} {journalAge(entry.age!)}</Show>
        <Show when={entry.disaster}>
          <b><span aria-hidden="true">⚠</span> {entry.disaster}</b>
        </Show>
        <Show when={entry.milestone}>{tag => <span class="log-tag">{tag() === 'decision' ? copy.important : copy.evolution}</span>}</Show>
      </span>
      <strong>{event.charAt(0).toUpperCase() + event.slice(1)}</strong>
      <Show when={action}><br />{action}</Show>
      <Show when={entry.legacy}>{note => <small class="choice-why inherited">{msg.past.heading} · {note()}</small>}</Show>
    </p>
  );
}

export default function Journal(props: { game: Game; menu?: boolean }) {
  let dialog!: HTMLDialogElement;
  const titleId = createUniqueId();
  const [open, setOpen] = createSignal(false);
  const [filter, setFilter] = createSignal<JournalFilter>('all');
  const chapters = createMemo(() => open() ? journalChapters(props.game.history(), filter(), props.game.isNova()) : []);
  function showJournal() {
    setFilter('all');
    setOpen(true);
    dialog.showModal();
  }
  return (
    <>
      <Show when={props.menu} fallback={
        <a href="#journal" aria-haspopup="dialog" onClick={e => {
          e.preventDefault();
          showJournal();
        }}>{copy.link}</a>
      }>
        <button aria-haspopup="dialog" onClick={showJournal}>{copy.title}</button>
      </Show>
      <Portal>
        <dialog ref={dialog} class="final-log timeline" aria-labelledby={titleId}
          onClose={() => setOpen(false)}
          onClick={e => { if (e.target === dialog) dialog.close(); }}>
          <header>
            <h2 id={titleId}>{copy.title}</h2>
            <button aria-label={copy.close} onClick={() => dialog.close()}>×</button>
          </header>
          <Show when={open()}>
            <div class="journal-filters" role="group" aria-label={copy.filter}>
              <For each={filters}>{key =>
                <button aria-pressed={filter() === key} onClick={() => setFilter(key)}>{copy[key]}</button>
              }</For>
            </div>
            <Show when={chapters()} keyed>{groups =>
              <div class="journal-content">
                <Show when={filter() === 'all'}>
                  <details class="journal-planet">
                    <summary>{copy.planet} · {props.game.names().planet}</summary>
                    <PlanetProfile game={props.game} initial />
                  </details>
                </Show>
                <Show when={filter() === 'evolution' && props.game.lineage().length}>
                  <EvolutionTrail game={props.game} compact />
                </Show>
                <For each={groups} fallback={<p role="status">{copy.empty}</p>}>{(group, i) =>
                  <details class="journal-planet journal-chapter" open={filter() !== 'all' || i() === groups.length - 1}>
                    <summary>{group.title}<span>{group.items.length}</span></summary>
                    <div class="log-list">
                      <For each={group.items}>{entry => <JournalItem entry={entry} />}</For>
                    </div>
                  </details>
                }</For>
              </div>
            }</Show>
          </Show>
        </dialog>
      </Portal>
    </>
  );
}
