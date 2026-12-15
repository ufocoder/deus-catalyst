import type { Game } from '../game/createGame';
import Music from '../Music';
import { Show } from 'solid-js';

export default function TopBar(props: { game: Game }) {
  const { panel, setPanel, restart, musicTheme } = props.game;
  let dialog!: HTMLDialogElement;
  let close!: HTMLButtonElement;
  function show(page: 'settings' | 'restart' | 'about') {
    setPanel(page);
    if (!dialog.open) dialog.showModal();
    close.focus({ preventScroll: true });
  }
  return (
    <header class="topbar">
      <div class="wordmark">DEUS: CATALYST</div>
      <button class="tool" aria-label="Меню" aria-haspopup="dialog" aria-expanded={!!panel()}
        onClick={() => show('settings')}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M1 4h18M1 10h18M1 16h18" stroke="currentColor" stroke-width="2" />
        </svg>
      </button>
      <dialog ref={dialog} class="game-menu" data-panel={panel()} aria-labelledby="menu-title"
        onClose={() => setPanel(undefined)}
        onClick={e => { if (e.target === dialog) dialog.close(); }}>
        <div>
          <header>
            <h2 id="menu-title">{panel() === 'about' ? 'О проекте' : panel() === 'restart' ? 'Начать заново?' : 'Меню'}</h2>
            <button ref={close} aria-label="Закрыть" onClick={() => dialog.close()}>×</button>
          </header>
          <div hidden={panel() !== 'settings'}>
            <Music theme={musicTheme()} />
            <button onClick={() => show('restart')}>Начать заново</button>
            <button onClick={() => show('about')}>О проекте</button>
          </div>
          <Show when={panel() === 'about'}>
            <p>Deus Catalyst — игра об эволюции. Выбери планету, создай условия для первой клетки и помоги её потомкам обрести разум. От твоих решений зависит, как жизнь достигнет других звёзд.</p>
            <a href="https://github.com/ufocoder/deus-catalyst" target="_blank" rel="noopener noreferrer">Исходный код на GitHub ↗</a>
          </Show>
          <Show when={panel() === 'restart'}>
            <p>Текущая история будет потеряна. Начать новую игру?</p>
            <button onClick={() => dialog.close()}>Отмена</button>
            <button class="restart-game" onClick={() => { dialog.close(); restart(); }}>Начать заново</button>
          </Show>
        </div>
      </dialog>
    </header>
  );
}
