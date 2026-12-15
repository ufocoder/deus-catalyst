import { createEffect, createSignal, on, onCleanup, type JSX } from 'solid-js';
import type { Report } from '../game/progress';
import { LastTurn } from './Feedback';

export default function GamePanels(props: { turn?: Report; children: JSX.Element }) {
  const mobile = matchMedia('(max-width: 820px)');
  const [deciding, setDeciding] = createSignal(false);
  let panels!: HTMLDivElement;
  let next!: HTMLButtonElement;

  function switchPanel(showQuestion: boolean) {
    setDeciding(showQuestion);
    window.scrollTo(0, 0);
    const target = showQuestion ? panels.querySelector<HTMLElement>('.story-panel') : next;
    target?.focus({ preventScroll: true });
  }

  // A new report marks a completed choice, including repairs in the last episode.
  createEffect(on(() => props.turn, () => {
    if (mobile.matches && deciding()) switchPanel(false);
  }, { defer: true }));

  const reset = () => setDeciding(false);
  mobile.addEventListener('change', reset);
  onCleanup(() => mobile.removeEventListener('change', reset));

  return (
    <div ref={panels} class="game-panels" classList={{ deciding: deciding() }}>
      {props.children}
      <div class="observation-result"><LastTurn turn={props.turn} /></div>
      <div class="decision-bar">
        <button class="back-to-world" onClick={() => switchPanel(false)}>
          <span aria-hidden="true">←</span> Вернуться к наблюдению
        </button>
        <button ref={next} class="primary-action" onClick={() => switchPanel(true)}>
          Перейти к действию <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
