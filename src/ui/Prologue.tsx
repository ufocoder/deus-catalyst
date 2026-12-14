import { createSignal, onCleanup, onMount, Show } from 'solid-js';
import { drawUniverse } from '../render/universe';
import './prologue.css';

export default function Prologue(props: { onStart: () => void }) {
  const [legend, setLegend] = createSignal(false);
  let sky!: HTMLCanvasElement;
  onMount(() => {
    const observer = new ResizeObserver(() => drawUniverse(sky));
    observer.observe(sky);
    function advance(event: KeyboardEvent) {
      if (event.repeat || event.isComposing || event.metaKey || event.ctrlKey || event.altKey ||
          ['Tab', 'Shift', 'Meta', 'Control', 'Alt'].includes(event.key)) return;
      if (legend() && event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      if (legend()) props.onStart();
      else setLegend(true);
    }
    window.addEventListener('keydown', advance);
    onCleanup(() => {
      observer.disconnect();
      window.removeEventListener('keydown', advance);
    });
  });
  return (
    <main class="prologue">
      <canvas ref={sky} aria-hidden="true" />
      <Show when={legend()} fallback={
        <button class="title-screen" onClick={() => setLegend(true)} lang="en">
          <span>DEUS: <b>CATALYST</b></span>
          <small>Press any key</small>
        </button>
      }>
        <section class="legend" aria-live="polite">
          <h1>Вы — <span>бог-демиург</span></h1>
          <p>Вы создали звёзды и планеты. Пока ни в одном из этих миров нет жизни.</p>
          <p>Выберите планету и создайте условия, в которых первая клетка сможет выжить и дать потомство.</p>
          <button class="primary-action" onClick={props.onStart}>Выбрать звёздную систему →</button>
        </section>
      </Show>
    </main>
  );
}
