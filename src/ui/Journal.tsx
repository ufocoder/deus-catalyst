import { journalEntry } from '../game/journal';
import PlanetProfile from './PlanetProfile';
import type { Game } from '../game/createGame';
import { For, Show, createSignal } from 'solid-js';

export default function Journal(props: { game: Game }) {
  let dialog!: HTMLDialogElement;
  const [open, setOpen] = createSignal(false);
  function showJournal() {
    setOpen(true);
    dialog.showModal();
  }
  return (
    <>
      <a href="#journal" aria-haspopup="dialog" onClick={e => {
        e.preventDefault();
        showJournal();
      }}>журнале</a>
      <dialog id="journal" ref={dialog} class="final-log" aria-labelledby="journal-title"
        onClose={() => setOpen(false)}
        onClick={e => { if (e.target === dialog) dialog.close(); }}>
        <header>
          <h2 id="journal-title">Журнал</h2>
          <button aria-label="Закрыть журнал" onClick={() => dialog.close()}>×</button>
        </header>
        <Show when={open()}>
          <div class="journal-content">
            <details>
              <summary>Характеристики планеты</summary>
              <PlanetProfile game={props.game} />
            </details>
            <div class="log-list">
              <For each={props.game.history()}>{entry => {
                const { event, action } = journalEntry(entry);
                return (
                  <p>
                    <strong>Событие:</strong> {event}
                    <Show when={action}><br /><strong>Действие:</strong> {action}</Show>
                  </p>
                );
              }}</For>
            </div>
          </div>
        </Show>
      </dialog>
    </>
  );
}
