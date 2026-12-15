import { createEffect, createSignal, onCleanup, onMount, Show } from 'solid-js';
import { drawUniverse, galaxyFlight } from '../render/universe';
import './prologue.css';

export default function Prologue(props: { resume?: () => void; started: boolean; searching: boolean; onArrival: () => void }) {
  let sky!: HTMLCanvasElement;
  const [flying, setFlying] = createSignal(false);
  let galaxy: ReturnType<typeof drawUniverse> | undefined;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let rotation = 0;
  let frame = 0;

  let flight: ReturnType<typeof galaxyFlight> | undefined;

  function startFlight(search = false) {
    if (flying()) return;
    cancelAnimationFrame(frame);
    if (motion.matches) return props.onArrival();
    setFlying(true);
    if (!flight) {
      galaxy ??= drawUniverse(sky);
      flight = galaxyFlight(sky, galaxy.clusters);
      galaxy = undefined;
    }
    const camera = flight;
    const start = performance.now();
    const departure = search ? 1150 : 0;
    let needsTarget = search;
    function fly(now: number) {
      const elapsed = Math.max(0, now - start);
      if (elapsed < departure) {
        camera.draw(1 - elapsed / departure);
      } else {
        if (needsTarget) {
          camera.retarget();
          needsTarget = false;
        }
        const progress = (elapsed - departure) / 1600;
        camera.draw(Math.min(1, progress));
        if (progress >= 1) {
          props.onArrival();
          setFlying(false);
          return;
        }
      }
      frame = requestAnimationFrame(fly);
    }
    frame = requestAnimationFrame(fly);
  }

  createEffect(() => {
    if (props.searching) startFlight(true);
  });

  onMount(() => {
    let last = 0;
    function spin(now: number) {
      if (props.started || flying() || motion.matches || document.hidden) return;
      if (galaxy && now - last >= 1000 / 30 - 1) {
        rotation += (Math.min(now - last, 100) * Math.PI * 2) / 90000;
        galaxy.render(rotation);
        last = now;
      }
      frame = requestAnimationFrame(spin);
    }
    function resume() {
      if (props.started || flying()) return;
      cancelAnimationFrame(frame);
      last = performance.now();
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(spin);
    }
    const observer = new ResizeObserver(() => {
      if (!props.started && !flying() && sky.clientWidth && sky.clientHeight) {
        galaxy = drawUniverse(sky);
        if (rotation) galaxy.render(rotation);
      }
    });
    motion.addEventListener('change', resume);
    document.addEventListener('visibilitychange', resume);
    resume();
    observer.observe(sky);
    function advance(event: KeyboardEvent) {
      if (
        event.target instanceof HTMLButtonElement || props.started ||
        event.repeat ||
        event.isComposing ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      )
        return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      if (props.resume) props.resume(); else startFlight();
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
        <section class="legend" classList={{ flying: flying() }} aria-live="polite">
          <header>
            <h1 lang="en">
              Deus <span>Catalyst</span>
            </h1>
            <p>Зажги искру жизни и проведи её от первой клетки до далёких звёзд.</p>
          </header>
          <div class="start-actions">
          <Show when={props.resume}><button class="primary-action" disabled={flying()} onClick={() => props.resume?.()}>Продолжить историю</button></Show>
          <button class="primary-action" classList={{secondary: !!props.resume}} disabled={flying()} onClick={() => {
            if (!props.resume || confirm('При выборе новой планеты сохранённая история будет заменена. Начать заново?')) startFlight();
          }}>
            {props.resume ? 'Посеять новую жизнь' : 'Посеять жизнь'}
          </button></div>
        </section>
      </Show>
    </div>
  );
}
