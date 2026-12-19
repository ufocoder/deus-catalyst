import { msg } from './locales/index.ts';
import { score, type Theme } from './soundtrack';
import { createSignal, onCleanup, onMount } from 'solid-js';

const preference = 'demiurge.music';
export default function Music(props: { theme: Theme }) {
  const [enabled, setEnabled] = createSignal(false);
  const [volume, setVolume] = createSignal(65);
  function adjust(value: number) {
    setVolume(value);
    if (!value && enabled()) toggle();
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
  function alert() {
    if (enabled() && !document.hidden) player?.alert();
  }
  function restore() {
    if (enabled()) update();
  }
  onMount(() => {
    try {
      setVolume(Number(localStorage.getItem('demiurge.volume') ?? 65));
    } catch {}
    try {
      setEnabled(volume() > 0 && localStorage.getItem(preference) === 'true');
    } catch {}
    document.addEventListener('deus-alert', alert);
    document.addEventListener('click', restore, { once: true, capture: true });
    document.addEventListener('visibilitychange', update);
  });
  onCleanup(() => {
    document.removeEventListener('deus-alert', alert);
    document.removeEventListener('click', restore, true);
    document.removeEventListener('visibilitychange', update);
    player?.dispose();
  });
  return (
    <>
      <button class="sound-toggle" role="switch" aria-label={msg.music.sound} aria-checked={enabled()} onClick={toggle}>{msg.music.sound}<span aria-hidden="true">{enabled() ? msg.music.enabled : msg.music.disabled}</span>
      </button>
      <label>{msg.music.volume} {volume()}%
        <input type="range" min="0" max="100" value={volume()} disabled={!enabled()}
          onInput={e => adjust(e.currentTarget.valueAsNumber)} />
      </label>
    </>
  );
}
