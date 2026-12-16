import { episodeNumbers, type Game, type EpisodeNumber } from '../game/createGame';
import Music from '../Music';
import { missions } from './EpisodeGoal';
import { For, Show } from 'solid-js';

export default function TopBar(props: { game: Game; testing: boolean }) {
  const { panel, setPanel, restart, musicTheme } = props.game;
  let dialog!: HTMLDialogElement;
  let title!: HTMLHeadingElement;
  const titles = { settings: 'Меню', restart: 'Начать заново?', about: 'О проекте', testing: 'Тестирование' };
  function navigate(episode?: EpisodeNumber) {
    const url = new URL(location.href);
    if (episode) url.searchParams.set('episode', String(episode));
    else url.searchParams.delete('episode');
    location.assign(url.href);
  }
  function show(page: keyof typeof titles) {
    setPanel(page);
    if (!dialog.open) dialog.showModal();
    title.focus({ preventScroll: true });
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
            <h2 ref={title} id="menu-title" tabIndex={-1} autofocus>{titles[panel() ?? 'settings']}</h2>
            <button aria-label="Закрыть" onClick={() => dialog.close()}>×</button>
          </header>
          <div hidden={panel() !== 'settings'}>
            <Music theme={musicTheme()} />
            <button onClick={() => show('restart')}>Начать заново</button>
            <button onClick={() => show('testing')}>Тестирование</button>
            <Show when={props.testing}>
              <button onClick={() => navigate()}>Выйти из тестирования</button>
            </Show>
            <button onClick={() => show('about')}>О проекте</button>
          </div>
          <Show when={panel() === 'testing'}>
            <p>Выбери эпизод с готовыми условиями. Тестовая игра не сохраняется и не влияет на основную историю.</p>
            <For each={episodeNumbers}>{n =>
              <button onClick={() => navigate(n)}>{n}. {missions[n].title}</button>
            }</For>
            <button onClick={() => show('settings')}>← Назад в меню</button>
          </Show>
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
