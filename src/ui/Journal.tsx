import { journalAge, journalEntry } from '../game/journal';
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
            <details class="journal-planet" open>
              <summary>Планета в начале игры</summary>
              <PlanetProfile game={props.game} initial />
            </details>
            <div class="log-list">
              <For each={props.game.history()}>{entry => {
                const { event, action } = journalEntry(entry.text);
                return (
                  <p classList={{ 'log-disaster': !!entry.disaster }}>
                    <Show when={entry.age !== undefined || entry.disaster}>
                      <span class="log-time">
                        <Show when={entry.age !== undefined}>Возраст планеты · {journalAge(entry.age!)}</Show>
                        <Show when={entry.disaster}>
                          <b><span aria-hidden="true">⚠</span> {entry.disaster}</b>
                        </Show>
                      </span>
                    </Show>
                    <strong>{event.charAt(0).toUpperCase() + event.slice(1)}</strong>
                    <Show when={action}><br />{action}</Show>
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
