import { evolvedForm } from '../game/formTraits.ts';
import { createEffect, onCleanup } from 'solid-js';
import type { Game } from '../game/createGame';
import type { Portrait } from '../game/evolutionHistory';
import { paint } from '../render/paint';
import type { SpecimenState } from '../render/specimen';

export function pose(game: Game, f: Portrait): SpecimenState {
  const path = game.biology();
  const sameLineage = !f.lost && !f.cell && path[28] != null && f.biology[28] == null &&
    f.biology.every((choice, slot) => choice == null || choice === path[slot]);
  return {
    historyBranch: sameLineage ? evolvedForm(game.origin(), path) : undefined,
    home: game.origin(), chemistry: game.decisions(), biology: f.biology, title: f.form,
    kind: f.cell ? 'cell' : 'creature', cellTurn: f.cellTurn,
    stage: f.stage, phase: f.phase, intellect: f.intellect,
    growth: f.growth, adaptation: f.adaptation, portrait: true, solitary: true, moment: 'portrait',
  };
}

export default function AncestralPortrait(props: { game: Game; frame: Portrait; compare?: Portrait }) {
  let canvas!: HTMLCanvasElement;
  createEffect(() => {
    const ctx = canvas.getContext('2d')!;
    const specimen = pose(props.game, props.frame);
    const other = props.compare;
    paint(ctx, specimen, 1.2);
    if (other) {
      // Compare only the two foreground masks. Snow, plankton and terrain must
      // never count as a new organ. Each side marks its own exposed pixels.
      const layer = document.createElement('canvas');
      layer.width = layer.height = 180;
      const mask = layer.getContext('2d')!;
      paint(mask, specimen, 1.2, true);
      mask.globalCompositeOperation = 'source-in';
      mask.fillStyle = '#ffcb57';
      mask.fillRect(0,0,180,180);
      const reference = document.createElement('canvas');
      reference.width = reference.height = 180;
      paint(reference.getContext('2d')!, pose(props.game, other), 1.2, true);
      mask.globalCompositeOperation = 'destination-out';
      mask.drawImage(reference, 0, 0);
      ctx.globalAlpha = .78;
      ctx.drawImage(layer, 0, 0);
      ctx.globalAlpha = 1;
      return;
    }
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let timer: number | undefined, visible = false, t = 1.2;
    const update = () => {
      clearInterval(timer);
      if (visible && !media.matches && !document.hidden)
        timer = window.setInterval(() => paint(ctx, specimen, t += .1), 100);
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    observer.observe(canvas);
    media.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    onCleanup(() => {
      observer.disconnect();
      clearInterval(timer);
      media.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
    });
  });
  return <canvas ref={canvas} width="180" height="180" aria-hidden="true" />;
}
