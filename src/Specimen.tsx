import type { SpecimenState } from './render/specimen';
import { groupScene } from './render/groupHazards';
import { cellEncounter, paint } from './render/paint';
import { rupture } from './render/rupture';
import { encounterSize } from './render/cellBody';
import { createEffect, onCleanup } from 'solid-js';
export default function Specimen(props: SpecimenState) {
  let canvas!: HTMLCanvasElement;
  createEffect(() => {
    const ctx = canvas.getContext('2d', { willReadFrequently: props.kind === 'creature' })!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = { ...props };
    const encounter = cellEncounter(state);
    const size = encounter && encounter.draw !== 'impulse' ? encounterSize : 180;
    if (canvas.width !== size) canvas.width = canvas.height = size;
    if (state.onRuptureEnd) {
      onCleanup(rupture(ctx, state, state.onRuptureEnd));
      return;
    }
    if (state.moment === 'organic') {
      let id = 0;
      const start = performance.now();
      function animate(now: number) {
        paint(ctx, state, (now - start) / 1150);
        id = requestAnimationFrame(animate);
      }
      animate(start);
      onCleanup(() => cancelAnimationFrame(id));
      return;
    }
    const group =
      state.hazard === 'epidemic' || state.hazard === 'split' ? groupScene(ctx, state) : undefined;
    const start = performance.now();
    let frame = 0;
    const render = () => {
      if (document.hidden && frame) return;
      const t = encounter
        ? reduced
          ? encounter.still
          : (performance.now() - start) / 1000
        : state.hazard
          ? reduced
            ? 2.8
            : performance.now() / 1000
          : frame * (state.moment === 'change' ? 0.05 : state.moment ? 0.028 : 1 / 6);
      if (group) group(t);
      else paint(ctx, state, t);
      frame++;
    };
    render();
    if (!reduced) {
      const timer = window.setInterval(
        render,
        encounter ? 1000 / 24 : state.moment ? 50 : state.hazard ? 80 : 160,
      );
      onCleanup(() => clearInterval(timer));
    }
  });
  return (
    <div class="landscape specimen">
      <canvas
        ref={canvas}
        width="180"
        height="180"
        role="img"
        aria-label={
          cellEncounter(props)?.caption ??
          (props.hazard === 'epidemic'
            ? 'Болезнь передаётся от особи к особи'
            : props.hazard === 'split'
              ? 'Общины расходятся на два лагеря'
              : props.hazard === 'impurities'
                ? 'Вредные примеси оседают на границе клетки'
                : props.hazard === 'tear'
                  ? 'Клетка отделяется от колонии'
                  : props.title)
        }
      />
    </div>
  );
}
