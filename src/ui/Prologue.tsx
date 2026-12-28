import { createEffect, createSignal, onCleanup, onMount, Show } from 'solid-js';
import type { msg } from '../locales/index.ts';
import type { Difficulty } from '../game/types';
import DifficultyButtons from './DifficultyButtons';
import { UpdateNotice } from './GameUpdate';
import { clearLegacyVisitPreference } from '../privacy';
import DataSettings, { CoverPrivacy } from './DataSettings';
import { drawStars, drawUniverse, galaxyFlight } from '../render/universe';
import { fromLanguagePicker, revealGalaxy } from './galaxyArrival';
import { itchReturnLabel, returnToItch } from './itch';
import ResultIcon from './ResultIcon';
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
  const arriving = !motion.matches && !props.started && fromLanguagePicker();
  const itchLabel = itchReturnLabel(location.ancestorOrigins, document.documentElement.lang);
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

  createEffect(() => {
    if (!arriving || choosing() || props.started) return;
    const stop = revealGalaxy(sky, cover);
    motion.addEventListener('change', stop, { once: true });
    onCleanup(() => {
      motion.removeEventListener('change', stop);
      stop();
    });
  });

  onMount(() => {
    clearLegacyVisitPreference();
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
      if (['Escape', 'BrowserBack', 'GoBack'].includes(event.key) || [461, 10009].includes(event.keyCode)) {
        if (choosing() && !flying() && !props.started) {
          event.preventDefault();
          setChoosing(false);
          drawBackground();
          resume();
        }
        return;
      }
      if (
        !props.introText || props.started || choosing() || flying() || event.defaultPrevented ||
        storageInfo?.open || (event.target instanceof Element && event.target.closest('.cover-privacy, #itch-return')) ||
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
    <div class="prologue" classList={{ transit: props.started, searching: props.searching, arriving }}>
      <canvas ref={sky} aria-hidden="true" />
      <Show when={!props.started}>
        <Show when={itchLabel && !flying()}>
          <button id="itch-return" type="button" aria-label={itchLabel} title={itchLabel} onClick={returnToItch}>
            <ResultIcon name="back" />
          </button>
        </Show>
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
                <button class="press-key" onClick={showIntro}>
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
              <DifficultyButtons text={text} disabled={flying()} onChoose={startFlight} />
            </div>
          </section>
        )}</Show>
        <Show when={!choosing() && props.introText} keyed>{text => (
          <>
            <UpdateNotice text={text.update} paused={showData() || flying()} />
            <CoverPrivacy text={text.storage} openSettings={() => {
              setShowData(true);
              storageInfo.showModal();
            }} />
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
