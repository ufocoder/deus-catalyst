import type { Game } from '../game/createGame';
import Music from '../Music';
import { Show } from 'solid-js';

export default function TopBar(props: { game: Game }) {
  const { selecting, panel, setPanel, togglePanel, fullscreen, toggleFullscreen, restart, musicTheme } =
    props.game;

  return (
    <header class="topbar">
      <div class="wordmark">DEUS: CATALYST</div>
      <Music theme={musicTheme()} open={panel() === 'volume'} onToggle={() => togglePanel('volume')} />
      <Show when={document.fullscreenEnabled}>
        <button
          class="tool"
          aria-label={fullscreen() ? 'Выйти из полноэкранного режима' : 'На весь экран'}
          aria-pressed={fullscreen()}
          onClick={toggleFullscreen}
        >
          <svg viewBox="0 0 16 16">
            <path
              d={fullscreen() ? 'M1 5h4V1m6 0v4h4M1 11h4v4m6 0v-4h4' : 'M1 6V1h5m4 0h5v5M1 10v5h5m4 0h5v-5'}
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            />
          </svg>
        </button>
      </Show>
      <button
        class="tool"
        aria-label="Настройки"
        aria-expanded={panel() === 'settings'}
        onClick={() => togglePanel('settings')}
      >
        <svg viewBox="0 0 16 16">
          <path d="M0 4h16M0 12h16M5 1v6m6 2v6" stroke="currentColor" stroke-width="2" />
        </svg>
      </button>
      <Show when={panel()}>
        <div class="shade" onClick={() => setPanel(undefined)} />
      </Show>
      <Show when={panel() === 'settings'}>
        <div class="settings">
          <button
            onClick={() => {
              if (selecting() || confirm('Начать заново? Текущая история будет потеряна.')) restart();
            }}
          >
            Начать заново
          </button>
        </div>
      </Show>
    </header>
  );
}
