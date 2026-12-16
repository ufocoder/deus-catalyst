import { batch, createSignal, onCleanup } from 'solid-js';

export function createChoiceMotion() {
  const [pending, setPending] = createSignal<{ index: number; deltas: number[] }>();
  const [progress, setProgress] = createSignal(0);
  let frame = 0;
  onCleanup(() => cancelAnimationFrame(frame));

  function play(index: number, deltas: number[], commit: () => void) {
    if (pending()) return;
    if (!deltas.some(Boolean) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      batch(commit);
      return;
    }
    batch(() => {
      setProgress(0);
      setPending({ index, deltas });
    });
    const row = document.querySelector<HTMLElement>('.control-panel .stats-row');
    if (row) {
      const bar = row.closest('.game-panels')?.querySelector<HTMLElement>('.decision-bar');
      const limit = bar?.offsetHeight ? bar.getBoundingClientRect().top : innerHeight;
      const overflow = row.getBoundingClientRect().bottom - limit;
      if (overflow > 1) window.scrollBy({ top: overflow, behavior: 'smooth' });
    }

    const start = performance.now();
    function tick(now: number) {
      const elapsed = Math.max(0, now - start);
      if (elapsed >= 850) {
        batch(() => {
          setPending(undefined);
          commit();
        });
        return;
      }
      setProgress(1 - (1 - Math.min(1, elapsed / 550)) ** 3);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  return { pending, play, progress };
}

export type ChoiceMotion = ReturnType<typeof createChoiceMotion>;
