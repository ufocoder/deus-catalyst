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
      <button class="journal-button" aria-haspopup="dialog" onClick={showJournal}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M1 2h5l2 2 2-2h5v11h-5l-2 2-2-2H1zM8 4v11" fill="none" stroke="currentColor" />
        </svg>
        Журнал
      </button>
      <dialog ref={dialog} class="final-log" aria-labelledby="journal-title"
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
              <For each={props.game.history()}>{entry => <p>{entry}</p>}</For>
            </div>
          </div>
        </Show>
      </dialog>
    </>
  );
}
