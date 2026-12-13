import { score, themes, type Theme } from './soundtrack';
import { createSignal, onCleanup, onMount } from 'solid-js';

const preference = 'demiurge.music';
export default function Music(props: { theme: Theme; open: boolean; onToggle: () => void }) {
  const [enabled, setEnabled] = createSignal(false);
  const [volume, setVolume] = createSignal(65);
  function adjust(value: number) {
    setVolume(value);
    player?.volume(value / 100);
    if (value > 0 && !enabled()) toggle();
    try {
      localStorage.setItem('demiurge.volume', String(value));
    } catch {}
  }
  let player: ReturnType<typeof score> | undefined;
  function update() {
    if (!enabled() || document.hidden) return player?.pause();
    try {
      player ??= score(() => props.theme);
      player.volume(volume() / 100);
      void player.play().catch(() => setEnabled(false));
    } catch {
      setEnabled(false);
    }
  }
  function toggle() {
    setEnabled(!enabled());
    if (enabled() && !volume()) adjust(65);
    try {
      localStorage.setItem(preference, String(enabled()));
    } catch {}
    update();
  }
  function restore() {
    if (enabled()) update();
  }
  onMount(() => {
    try {
      setVolume(Number(localStorage.getItem('demiurge.volume') ?? 65));
    } catch {}
    try {
      setEnabled(localStorage.getItem(preference) === 'true');
    } catch {}
    document.addEventListener('click', restore, { once: true, capture: true });
    document.addEventListener('visibilitychange', update);
  });
  onCleanup(() => {
    document.removeEventListener('click', restore, true);
    document.removeEventListener('visibilitychange', update);
    player?.dispose();
  });
  return (
    <>
      <button
        class="music-toggle tool"
        aria-expanded={props.open}
        aria-label="Громкость"
        title={themes[props.theme].title + ' · Громкость'}
        onClick={props.onToggle}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path fill="currentColor" d="M0 5h3l5-4v14l-5-4H0z" />
          <path
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            d={enabled() && volume() ? 'M10 5q3 3 0 6m2-9q6 6 0 12' : 'M10 6l5 5m0-5-5 5'}
          />
        </svg>
      </button>
      {props.open && (
        <div class="volume">
          <label>
            Громкость · {volume()}%
            <input
              type="range"
              min="0"
              max="100"
              value={volume()}
              onInput={(e) => adjust(e.currentTarget.valueAsNumber)}
            />
          </label>
          <button onClick={toggle}>{enabled() ? 'Выключить музыку' : 'Включить музыку'}</button>
        </div>
      )}
    </>
  );
}
