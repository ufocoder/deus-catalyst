import { msg } from './locales/index.ts';
import { score } from './soundtrack';
import discoverySound from './ui/discovery.mp3?inline';
import type { MusicProfile } from './musicProfile';
import type { SoundEffect } from './soundEffects';
import { createEffect, createSignal, on, onCleanup, onMount, Show } from 'solid-js';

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

export function createAudioControls(theme: () => MusicProfile) {
  // Before the channels were split the music switch also muted all effects.
  const desktop = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const initial = read('music') ?? String(desktop);
  const music = channel('music', 'volume', initial === 'true', 65);
  const effects = channel('effects', 'effectsVolume', (read('effects') ?? initial) === 'true', 60);
  let trigger!: HTMLButtonElement;
  let ready = false;
  let player: ReturnType<typeof score> | undefined;
  function update() {
    const playMusic = ready && music.enabled();
    if (document.hidden || (!playMusic && !effects.enabled())) return player?.pause();
    try {
      player ??= score(theme, discoverySound);
      player.volume(music.volume() / 100);
      player.effects(effects.enabled() ? effects.volume() / 100 : 0);
      void player.play(playMusic).catch(() => player?.pause());
    } catch {
      player?.dispose();
      player = undefined;
    }
  }
  function apply() {
    // Save both so changing music cannot change the effects default on reload.
    music.save();
    effects.save();
    update();
  }
  function change(track: typeof music, value?: number) {
    if (value === undefined) track.toggle();
    else track.adjust(value);
    apply();
    if (track === effects && track.enabled() && value === undefined) player?.effect('choice');
  }
  function cycle() {
    if (music.enabled()) music.toggle();
    else if (effects.enabled()) effects.toggle();
    else {
      music.toggle();
      effects.toggle();
    }
    apply();
  }
  function memory(e: Event) {
    if (music.enabled() && !document.hidden) player?.memory((e as CustomEvent<number[]>).detail);
  }
  function sound(e: Event) {
    if (effects.enabled() && !document.hidden) player?.effect((e as CustomEvent<SoundEffect>).detail);
  }
  createEffect(on(theme, (state, previous) => {
    if (!previous || !effects.enabled() || document.hidden) return;
    if (state.extinction && !previous.extinction) player?.effect('extinction');
    else if (state.theme === 'contact' && previous.theme !== 'contact') player?.effect('contact');
    else if (state.mood === 'critical' && previous.mood !== 'critical') player?.effect('critical');
  }));
  function unlock() {
    if (!player || player.suspended()) update();
  }
  function tap(e: MouseEvent) {
    unlock();
    if (!effects.enabled() || document.hidden || !(e.target instanceof Element)) return;
    const button = e.target.closest('button:not(:disabled):not(.sound-toggle, .audio-trigger, .planet-carousel button, [data-custom-sound])');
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
    if (player || (ready && music.enabled() && navigator.userActivation?.hasBeenActive)) update();
  }
  onMount(() => {
    // The toolbar mounts while the system view is still transparent.
    const arrival = trigger.closest('.game-shell')?.getAnimations()
      .find(animation => animation instanceof CSSAnimation && animation.animationName === 'arrive');
    let frame = 0;
    function reveal() {
      if (!trigger.isConnected) return;
      frame = requestAnimationFrame(() => {
        ready = true;
        if (music.enabled()) visibility();
      });
    }
    if (arrival) void arrival.finished.then(reveal, reveal);
    else frame = requestAnimationFrame(reveal);
    onCleanup(() => cancelAnimationFrame(frame));
    document.addEventListener('deus-sound', sound);
    document.addEventListener('deus-memory', memory);
    document.addEventListener('click', tap, true);
    document.addEventListener('keydown', shortcut, true);
    document.addEventListener('visibilitychange', visibility);
  });
  onCleanup(() => {
    document.removeEventListener('deus-sound', sound);
    document.removeEventListener('deus-memory', memory);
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
  const mode = () => music.enabled()
    ? effects.enabled() ? 'all' : 'musicOnly'
    : effects.enabled() ? 'effectsOnly' : 'muted';
  const QuickSound = () => (
    <button ref={trigger} class="tool audio-trigger" onClick={cycle} aria-label={copy.quick[mode()]} title={copy.quick[mode()]}>
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <Show when={effects.enabled()}>
          <path transform={music.enabled() ? undefined : 'translate(6 0)'} d="M1 9h5l5-5v16l-5-5H1z" />
        </Show>
        <Show when={mode() === 'all'}>
          <path fill="none" stroke="currentColor" stroke-width="2" d="M15 8q4 4 0 8m3-11q7 7 0 14" />
        </Show>
        <Show when={mode() === 'muted'}>
          <path d="M7 9.5l10 10v.5l-5-5H7zM11.5 9h.5l5-5v10.5z" />
          <path stroke="currentColor" stroke-width="2" d="M3 3l18 18" />
        </Show>
        <Show when={mode() === 'musicOnly'}>
          <path transform="translate(-11 -4) scale(1.3)" d="M18 5l5 1v3l-3-1v8a3.5 3 0 1 1-2-2.7z" />
        </Show>
      </svg>
    </button>
  );
  const Settings = () => (
    <>
      {control(music, copy.sound, copy.volume, copy.enabled, copy.disabled)}
      {control(effects, copy.effects, copy.effectsVolume, copy.effectsEnabled, copy.effectsDisabled)}
    </>
  );
  return { QuickSound, Settings };
}
