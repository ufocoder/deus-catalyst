import type { Game } from '../game/createGame';
import { saveProgress } from '../game/progress';
import { projects, routes } from '../game/horizons';
import { episodeNumbers, type EpisodeNumber, type PreviewResult } from '../game/preview';
import Music from '../Music';
import { missions } from './EpisodeGoal';
import { createSignal, For, Show } from 'solid-js';

const previewGroups = ['Начало', 'Завершение', 'Победы'] as const;

export default function TopBar(props: { game: Game; testing: boolean }) {
  const { panel, setPanel, musicTheme } = props.game;
  const [resetFailed, setResetFailed] = createSignal(false);
  let dialog!: HTMLDialogElement;
  let title!: HTMLHeadingElement;
  const titles = { settings: 'Меню', restart: 'Начать заново?', about: 'О проекте', testing: 'Тестирование' };
  const [group, setGroup] = createSignal<typeof previewGroups[number]>('Начало');
  function navigate(episode?: EpisodeNumber, result?: PreviewResult) {
    const url = new URL(location.href);
    if (episode) url.searchParams.set('episode', String(episode));
    else url.searchParams.delete('episode');
    if (result) url.searchParams.set('result', result);
    else url.searchParams.delete('result');
    location.assign(url.href);
  }
  function show(page: keyof typeof titles) {
    setResetFailed(false);
    setPanel(page);
    if (!dialog.open) dialog.showModal();
    title.focus({ preventScroll: true });
  }
  function restart() {
    if (props.testing) return navigate();
    if (!saveProgress()) {
      setResetFailed(true);
      return;
    }
    location.reload();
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
            <p>Тестовая игра не сохраняется и не влияет на основную историю.</p>
            <div class="preview-groups" role="group" aria-label="Экраны игры">
              <For each={previewGroups}>{name =>
                <button aria-pressed={group() === name} onClick={() => setGroup(name)}>{name}</button>
              }</For>
            </div>
            <Show when={group() !== 'Победы'} fallback={
              <For each={routes.flat()}>{route =>
                <button onClick={() => navigate(5, route)}>{projects[route].title}</button>
              }</For>
            }>
              <For each={episodeNumbers}>{n =>
                <Show when={n !== 5 || group() === 'Начало'} fallback={
                  <button onClick={() => setGroup('Победы')}>5. Выбрать победу →</button>
                }>
                  <button onClick={() => navigate(n, group() === 'Начало' ? undefined : 'complete')}>
                    {n}. {missions[n].title}
                  </button>
                </Show>
              }</For>
            </Show>
            <button onClick={() => show('settings')}>← Назад в меню</button>
          </Show>
          <Show when={panel() === 'about'}>
            <p>Deus Catalyst — игра об эволюции. Выбери планету, создай условия для первой клетки и помоги её потомкам обрести разум. От твоих решений зависит, как жизнь достигнет других звёзд.</p>
            <a href="https://github.com/ufocoder/deus-catalyst" target="_blank" rel="noopener noreferrer">Исходный код на GitHub ↗</a>
          </Show>
          <Show when={panel() === 'restart'}>
            <p>{props.testing
              ? 'Выйти из тестирования и вернуться на начальный экран?'
              : 'Сохранённая история будет удалена. Вернуться на начальный экран?'}</p>
            <Show when={resetFailed()}><p role="alert">Не удалось удалить сохранение. Попробуйте ещё раз.</p></Show>
            <button onClick={() => dialog.close()}>Отмена</button>
            <button class="restart-game" onClick={restart}>Начать заново</button>
          </Show>
        </div>
      </dialog>
    </header>
  );
}
