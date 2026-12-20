import { createEffect, createSignal, onCleanup, onMount, Show } from 'solid-js';
import type { msg } from '../locales/index.ts';
import type { Difficulty } from '../game/types';
import DataSettings, { visits } from './DataSettings';
import { drawStars, drawUniverse, galaxyFlight } from '../render/universe';
import newWorldBanner from './new-world.webp';
import newWorldBannerLarge from './new-world-1080.webp';
import './prologue.css';

// The cover and loading controls are available even if the game bundle fails.
const cover = document.getElementById('cover')!;
const labels = document.getElementById('startup')!.dataset;

export default function Prologue(props: {
  introText?: typeof msg.prologue;
  failed: boolean;
  resume?: () => void;
  started: boolean;
  searching: boolean;
  onArrival: (difficulty?: Difficulty) => void;
}) {
  let sky!: HTMLCanvasElement;
  let intro!: HTMLElement;
  let storageInfo!: HTMLDialogElement;
  const [showData, setShowData] = createSignal(false);
  const [choosing, setChoosing] = createSignal(false);
  const [flying, setFlying] = createSignal(false);
  let galaxy: ReturnType<typeof drawUniverse> | undefined;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let rotation = 0;
  let frame = 0;
  let flight: ReturnType<typeof galaxyFlight> | undefined;

  function drawBackground() {
    if (props.started || flying() || !sky.clientWidth || !sky.clientHeight) return;
    if (choosing()) {
      galaxy = undefined;
      drawStars(sky, true);
    } else {
      galaxy = drawUniverse(sky);
      if (rotation) galaxy.render(rotation);
    }
  }

  function showIntro() {
    if (choosing() || props.started || flying()) return;
    cancelAnimationFrame(frame);
    setChoosing(true);
    drawBackground();
    intro.focus({ preventScroll: true });
  }

  function startFlight(difficulty?: Difficulty) {
    const search = props.searching;
    if (flying()) return;
    cancelAnimationFrame(frame);
    if (motion.matches) return props.onArrival(difficulty);
    setFlying(true);
    if (!flight) {
      galaxy ??= drawUniverse(sky);
      flight = galaxyFlight(sky, galaxy.clusters);
      galaxy = undefined;
    }
    const camera = flight;
    const start = performance.now();
    const duration = search ? 2750 : 1600;
    const draw = search ? camera.transfer() : camera.draw;
    function fly(now: number) {
      const progress = Math.min(1, Math.max(0, now - start) / duration);
      draw(progress);
      if (progress === 1) {
        props.onArrival(difficulty);
        setFlying(false);
        return;
      }
      frame = requestAnimationFrame(fly);
    }
    frame = requestAnimationFrame(fly);
  }

  createEffect(() => {
    if (props.searching) startFlight();
  });

  onMount(() => {
    function sync(event: StorageEvent) {
      if ((event.key === visits.preference || event.key === null) && !visits.choice()) visits.stop();
    }
    window.addEventListener('storage', sync);
    onCleanup(() => window.removeEventListener('storage', sync));
    visits.count();
    let last = 0;
    function spin(now: number) {
      if (props.started || choosing() || flying() || motion.matches || document.hidden) return;
      if (galaxy && now - last >= 1000 / 30 - 1) {
        rotation += (Math.min(now - last, 100) * Math.PI * 2) / 90000;
        galaxy.render(rotation);
        last = now;
      }
      frame = requestAnimationFrame(spin);
    }
    function resume() {
      if (props.started || choosing() || flying()) return;
      cancelAnimationFrame(frame);
      last = performance.now();
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(spin);
    }
    const observer = new ResizeObserver(drawBackground);
    motion.addEventListener('change', resume);
    document.addEventListener('visibilitychange', resume);
    resume();
    observer.observe(sky);
    function advance(event: KeyboardEvent) {
      if (
        !props.introText || props.started || choosing() || flying() || event.defaultPrevented ||
        storageInfo?.open || (event.target instanceof Element && event.target.closest('.storage-notice')) ||
        event.repeat || event.isComposing || event.metaKey || event.ctrlKey || event.altKey ||
        ['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'PageUp', 'PageDown', 'Home', 'End',
          'ArrowUp', 'ArrowDown'].includes(event.key)
      ) return;
      if (props.resume) {
        if (event.target instanceof HTMLButtonElement || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        props.resume();
        return;
      }
      if (/^F[0-9]+$/.test(event.key)) return;
      event.preventDefault();
      showIntro();
    }
    window.addEventListener('keydown', advance);
    onCleanup(() => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener('change', resume);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('keydown', advance);
    });
  });
  return (
    <div class="prologue" classList={{ transit: props.started, searching: props.searching }}>
      <canvas ref={sky} aria-hidden="true" />
      <Show when={!props.started}>
        <Show when={choosing() && props.introText} keyed fallback={
          <section class="legend" translate="no">
            {cover}
            <Show when={props.failed}>
              <div class="start-actions" role="alert">
                <p>{labels.failed}</p>
                <button class="primary-action" onClick={() => location.reload()}>{labels.retry}</button>
              </div>
            </Show>
            <Show when={props.introText} keyed>{text => (
              <Show when={props.resume} fallback={
                <button class="press-key" lang="en" onClick={showIntro}>
                  {text.tapToStart}
                </button>
              }>
                <div class="start-actions">
                  <button class="primary-action" onClick={() => props.resume?.()}>{labels.resume}</button>
                  <button class="primary-action" onClick={showIntro}>{labels.restart}</button>
                </div>
              </Show>
            )}</Show>
          </section>
        }>{text => (
          <section class="game-intro" ref={intro} tabIndex={-1} aria-label={text.intro} classList={{ flying: flying() }}>
            <img
              class="intro-banner"
              width="720"
              height="240"
              alt=""
              sizes="(max-height: 780px) min(100vw - 32px, 650px, 75svh), min(100vw - 44px, 650px, 75svh)"
              srcset={`${newWorldBanner} 720w, ${newWorldBannerLarge} 1080w`}
              src={newWorldBanner}
            />
            <div class="intro-story">
              <p>{text.role}</p>
              <p>{text.decisions}</p>
              <p>{text.persistence}</p>
            </div>
            <p class="intro-short">{text.short}</p>
            <h2 id="difficulty-title">{text.difficulty}</h2>
            <div class="difficulty-options" role="group" aria-labelledby="difficulty-title">
              <button class="primary-action" disabled={flying()} onClick={() => startFlight('normal')}>
                <span>{text.easy} <small>{text.hints}</small></span>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M7 14v-4H4V9H2V7H1V4h3v1h2v1h1v2h1V5h1V3h2V2h4v3h-1v2h-2v1H9v6z" />
                </svg>
              </button>
              <button class="primary-action" disabled={flying()} onClick={() => startFlight('hard')}>
                <span>{text.hard}</span>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M7 1h2v2h2v2h1v3h1V6h1v6h-1v2h-2v1H9v-1h1v-3H9V9H8v2H7v1H6v2h1v1H5v-1H3v-2H2V8h1V6h1v2h1V6h1V4h1z" />
                </svg>
              </button>
            </div>
          </section>
        )}</Show>
        <Show when={!choosing() && props.introText} keyed>{text => (
          <>
            <button type="button" class="storage-notice" aria-haspopup="dialog" onClick={() => {
              setShowData(true);
              storageInfo.showModal();
            }}>
              <span>{text.storage.notice}</span>
              <span class="storage-link">{text.storage.details}</span>
            </button>
            <dialog ref={storageInfo} class="storage-info" aria-labelledby="storage-title" onClose={() => setShowData(false)}>
              <header>
                <h2 id="storage-title">{text.storage.title}</h2>
                <button type="button" aria-label={text.storage.back} onClick={() => storageInfo.close()}>×</button>
              </header>
              <Show when={showData()}>
                <DataSettings text={text.storage} back={() => storageInfo.close()} />
              </Show>
            </dialog>
          </>
        )}</Show>
      </Show>
    </div>
  );
}
