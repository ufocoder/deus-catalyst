import { msg } from './locales/index.ts';
import { score, type Theme } from './soundtrack';
import type { SoundEffect } from './soundEffects';
import { createSignal, onCleanup, onMount, Show } from 'solid-js';

function read(key: string) {
  try {
    return localStorage.getItem('demiurge.' + key);
  } catch {
    return null;
  }
}

function channel(key: string, volumeKey: string, initial: boolean, defaultVolume: number) {
  const saved = Number(read(volumeKey) ?? defaultVolume);
  const [volume, setVolume] = createSignal(saved >= 0 && saved <= 100 ? saved : defaultVolume);
  const [enabled, setEnabled] = createSignal(initial && volume() > 0);
  return {
    enabled, volume,
    toggle() {
      if (!volume()) setVolume(defaultVolume);
      setEnabled(!enabled());
    },
    adjust(value: number) {
      setVolume(value);
      setEnabled(value > 0);
    },
    save() {
      try {
        localStorage.setItem('demiurge.' + key, String(enabled()));
        localStorage.setItem('demiurge.' + volumeKey, String(volume()));
      } catch {}
    },
  };
}

export default function Music(props: { theme: Theme }) {
  // Before the channels were split the music switch also muted all effects.
  const legacy = read('music');
  const desktop = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const music = channel('music', 'volume', legacy === 'true', 65);
  const effects = channel('effects', 'effectsVolume', (read('effects') ?? legacy ?? String(desktop)) === 'true', 60);
  let player: ReturnType<typeof score> | undefined;
  function update() {
    if (document.hidden || (!music.enabled() && !effects.enabled())) return player?.pause();
    try {
      player ??= score(() => props.theme);
      player.volume(music.volume() / 100);
      player.effects(effects.enabled() ? effects.volume() / 100 : 0);
      void player.play(music.enabled()).catch(() => player?.pause());
    } catch {
      player?.dispose();
      player = undefined;
    }
  }
  function change(track: typeof music, value?: number) {
    if (value === undefined) track.toggle();
    else track.adjust(value);
    // Save both so changing music cannot change the effects default on reload.
    music.save();
    effects.save();
    update();
    if (track === effects && track.enabled() && value === undefined) player?.effect('choice');
  }
  function sound(e: Event) {
    if (effects.enabled() && !document.hidden) player?.effect((e as CustomEvent<SoundEffect>).detail);
  }
  function unlock() {
    if (!player || player.suspended()) update();
  }
  function tap(e: MouseEvent) {
    unlock();
    if (!effects.enabled() || document.hidden || !(e.target instanceof Element)) return;
    const button = e.target.closest('button:not(:disabled):not(.sound-toggle)');
    if (button) player?.effect(button.matches('.choice') ? 'choice' : 'tap');
  }
  function shortcut(e: KeyboardEvent) {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.isComposing || document.hidden) return;
    unlock();
    if (!effects.enabled() || !/^[1-9]$/.test(e.key) || document.querySelector('dialog[open]')) return;
    const choice = document.querySelector(`.choice[aria-keyshortcuts="${e.key}"]:enabled`);
    if (choice?.getClientRects().length) player?.effect('choice');
  }
  function visibility() {
    if (player) update();
  }
  onMount(() => {
    document.addEventListener('deus-sound', sound);
    document.addEventListener('click', tap, true);
    document.addEventListener('keydown', shortcut, true);
    document.addEventListener('visibilitychange', visibility);
  });
  onCleanup(() => {
    document.removeEventListener('deus-sound', sound);
    document.removeEventListener('click', tap, true);
    document.removeEventListener('keydown', shortcut, true);
    document.removeEventListener('visibilitychange', visibility);
    player?.dispose();
  });
  const control = (track: typeof music, label: string, volume: string, on: string, off: string) => {
    let toggle!: HTMLButtonElement;
    return <>
      <button ref={toggle} class="sound-toggle" role="switch" aria-label={label} aria-checked={track.enabled()}
        onClick={() => change(track)}>{label}<span aria-hidden="true">{track.enabled() ? on : off}</span>
      </button>
      <Show when={track.enabled()}>
        <label class="volume-control">
          <input type="range" min="0" max="100" value={track.volume()} aria-label={volume}
            aria-valuetext={track.volume() + '%'}
            onInput={e => {
              change(track, e.currentTarget.valueAsNumber);
              if (!track.enabled()) toggle.focus({ preventScroll: true });
            }} />
          <span aria-hidden="true">{track.volume()}%</span>
        </label>
      </Show>
    </>;
  };
  const copy = msg.music;
  return (
    <>
      {control(music, copy.sound, copy.volume, copy.enabled, copy.disabled)}
      {control(effects, copy.effects, copy.effectsVolume, copy.effectsEnabled, copy.effectsDisabled)}
    </>
  );
}
