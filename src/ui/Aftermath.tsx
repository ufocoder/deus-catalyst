import { onCleanup, onMount } from 'solid-js';
import { captions, cloudScene } from '../game/aftermath';
import type { Game } from '../game/createGame';
import { msg } from '../locales/index.ts';
import { drawDefeat } from '../render/defeat';
import { biologicalDefeat, type DefeatScene } from '../game/defeat';
import { drawAftermath } from '../render/aftermath';

export default function Aftermath({ game, scene }: { game: Game; scene?: DefeatScene }) {
  let canvas!: HTMLCanvasElement;
  const world = game.planet();
  const early = game.last()?.early;
  const cause = game.failureArt() ?? (early ? 'fragments' : 'extinction');
  const art = !world.remaining
    ? world.star.type === 'O' ? 'nova' : 'expansion'
    : world.kind === 'giant' ? cloudScene(cause) : cause;
  const chapter = game.screen() === 'mind' ? 4 : game.current().chapter ?? game.episode();
  const lateCity = ['civilization', 'foundation'].includes(game.screen());
  const film = scene ?? (early ? undefined : world.remaining
    ? biologicalDefeat(chapter, game.stepIndex(), game.failureArt())
    : lateCity && world.star.type !== 'O' ? 'sunset' : undefined);
  onMount(() => {
    if (film) {
      const draw = drawDefeat(canvas.getContext('2d')!, film, game.appearanceFrame().specimen);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(film === 'last' ? 2 : 3.8);
      draw(0);
      const start = performance.now();
      const id = window.setInterval(() => {
        const elapsed = (performance.now() - start) / 1000;
        if (document.hidden) return;
        draw(Math.min(elapsed, 6));
        if (elapsed >= 6) clearInterval(id);
      }, 50);
      onCleanup(() => clearInterval(id));
      return;
    }
    const draw = drawAftermath(canvas.getContext('2d')!, art, world.terrainSeed, early);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(art === 'impact' ? .85 : 4);
    draw(0);
    const start = performance.now();
    const id = window.setInterval(() => {
      if (!document.hidden) draw((performance.now() - start) / 1000);
    }, 66);
    onCleanup(() => clearInterval(id));
  });
  return <canvas class="aftermath" ref={canvas} width="400" height="180" role="img" aria-label={film ? msg.defeatScenes[film] : captions[art]} />;
}
