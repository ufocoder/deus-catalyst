import { Wildlife, wildlifeFPS, type HabitatState } from './game/wildlife';
import { evolvedForm } from './game/formTraits';
import { wildlifeScene } from './render/wildlife';
import { msg } from './locales/index.ts';
import { groupScale, type SpecimenState } from './render/specimen';
import { groupScene } from './render/groupHazards';
import { showsFamily } from './render/creature';
import { cellEncounter, paint } from './render/paint';
import { rupture } from './render/rupture';
import { encounterSize } from './render/cellBody';
import { createEffect, createSignal, onCleanup } from 'solid-js';
export default function Specimen(props: SpecimenState & { fullscreen?: boolean; wildlife?: HabitatState }) {
  let canvas!: HTMLCanvasElement;
  let patch: Wildlife | undefined;
  const [behaviour, describe] = createSignal('');
  createEffect(() => {
    const ctx = canvas.getContext('2d', { willReadFrequently: props.kind === 'creature' })!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = { ...props };
    const growing = state.moment === 'growth';
    const encounter = cellEncounter(state);
    const grouped = state.hazard === 'epidemic' || state.hazard === 'split';
    const habitat = !grouped && !state.hazard && state.kind === 'creature' && state.wildlife;
    const family = !grouped && (habitat || showsFamily(state));
    const size = grouped || family ? 180 * groupScale : typeof encounter?.draw === 'function' ? encounterSize : 180;
    if (state.fullscreen && state.kind === 'cell') {
      const resize = () => {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        const scale = size / Math.min(w, h);
        const width = Math.round(w * scale), height = Math.round(h * scale);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
      };
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(canvas);
      onCleanup(() => observer.disconnect());
    } else if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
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
    if (habitat) {
      if (!patch || patch.env.id !== habitat.id || patch.env.habitat !== habitat.habitat) patch = new Wildlife(habitat);
      const scene = patch;
      if (scene.env.weather !== habitat.weather) scene.adaptation = 0;
      scene.env = habitat;
      const draw = wildlifeScene(ctx, state, habitat, scene);
      let painted = false;
      const renderPatch = () => {
        if (painted && (document.hidden || canvas.closest('[inert]'))) return;
        if (reduced) {
          // A still from the current season, even behind an initial episode dialog.
          for (let i = 0; i < wildlifeFPS; i++) scene.step();
        } else scene.step();
        painted = true;
        draw(reduced);
        const text = msg.wildlife;
        const context = scene.visiting ? habitat.visitor?.name : habitat.weather === 'calm' ? '' : text[habitat.weather];
        describe([context, text[scene.action]].filter(Boolean).join(' · '));
      };
      renderPatch();
      if (!reduced) {
        const timer = window.setInterval(renderPatch, 1000 / wildlifeFPS);
        onCleanup(() => clearInterval(timer));
      }
      return;
    }
    const group = grouped ? groupScene(ctx, state) : undefined;
    const flight = state.kind === 'creature' && evolvedForm(state.home, state.biology) === 'fourWinged';
    const start = performance.now();
    let frame = 0;
    const render = () => {
      if (frame && (document.hidden || ((encounter || growing) && canvas.closest('[inert]')))) return;
      if (growing) {
        paint(ctx, state, reduced ? 6 : frame++ / 24);
        return;
      }
      const t = encounter
        ? reduced
          ? encounter.still
          : (performance.now() - start) / 1000
        : state.hazard || family || flight
          ? reduced
            ? 2.8
            : family || flight ? (performance.now() - start) / 1000 : performance.now() / 1000
          : frame * (state.moment === 'change' ? 0.05 : state.moment ? 0.028 : 1 / 6);
      if (group) group(t);
      else paint(ctx, state, t);
      frame++;
    };
    render();
    if (!reduced) {
      const timer = window.setInterval(
        render,
        growing || encounter || group || family || flight ? 1000 / 24 : state.moment ? 50 : state.hazard ? 80 : 160,
      );
      onCleanup(() => clearInterval(timer));
    }
  });
  return (
    <div class="landscape specimen" classList={{ wildlife: !!props.wildlife && !props.hazard }} data-kind={props.kind}>
      <canvas
        ref={canvas}
        width="180"
        height="180"
        role="img"
        aria-description={props.wildlife && !props.hazard ? behaviour() : undefined}
        aria-label={
          cellEncounter(props)?.caption ??
          (props.hazard === 'epidemic'
            ? msg.specimen.infection
            : props.hazard === 'split'
              ? msg.specimen.split
              : props.title)
        }
      />
    </div>
  );
}
