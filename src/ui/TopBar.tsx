import type { Game } from '../game/createGame';
import Music from '../Music';
import { Show } from 'solid-js';

export default function TopBar(props: { game: Game }) {
  const { selecting, panel, setPanel, togglePanel, restart, musicTheme } = props.game;

  return (
    <header class="topbar">
      <div class="wordmark">DEUS: CATALYST</div>
      <Music theme={musicTheme()} open={panel() === 'volume'} onToggle={() => togglePanel('volume')} />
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
