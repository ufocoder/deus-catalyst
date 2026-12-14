import { onMount } from 'solid-js';
import { captions, cloudScene } from '../game/aftermath';
import type { Game } from '../game/createGame';
import { drawAftermath } from '../render/aftermath';

export default function Aftermath({ game }: { game: Game }) {
  let canvas!: HTMLCanvasElement;
  const world = game.planet();
  const cause = game.failureArt() ?? 'extinction';
  const art = !world.remaining
    ? world.star.type === 'O' ? 'nova' : 'expansion'
    : world.kind === 'giant' ? cloudScene(cause) : cause;
  onMount(() => drawAftermath(canvas.getContext('2d')!, art, world.terrainSeed));
  return <canvas class="aftermath" ref={canvas} width="400" height="180" role="img" aria-label={captions[art]} />;
}
