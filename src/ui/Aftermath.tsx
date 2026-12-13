import { onMount } from 'solid-js';
import type { Game } from '../game/createGame';
import { pixelBrush } from '../render/specimen';
export default function Aftermath({ game: g }: { game: Game }) {
  let canvas!: HTMLCanvasElement;
  const { era, stage, phase, scene } = g.current();
  const infection = stage === 8 && phase === 3;
  const cell = scene === 'cell' || scene === 'lineage';
  const cold =
    g.planet().kind === 'icy' || (stage === 8 && phase === 0) || (g.episode() === 1 && g.stats().energy < 24);
  const volcanic = era === 'eruption' && g.planet().kind !== 'giant';
  const violet = era === 'radiation';
  const impact = era === 'comet';
  const caption = infection
    ? 'Очаг инфекции'
    : cell
      ? 'Осколки клеточных оболочек'
      : impact
        ? 'Падение кометы'
        : volcanic
          ? 'Извержение'
          : violet
            ? 'Звёздная вспышка'
            : cold
              ? 'Ледяная пустыня'
              : 'Опустевшие места обитания';
  onMount(() => {
    const c = canvas.getContext('2d')!;
    const { dot, box, oval } = pixelBrush(c);
    const { sin, cos, floor } = Math;
    const rand = (n: number) => {
      const a = sin(n * 173.7 + g.planet().terrainSeed) * 6237;
      return a - floor(a);
    };
    const ice = cold && !volcanic && !impact;
    const light = violet ? '#f7aeff' : ice ? '#80efff' : '#ffaf55';
    const sky = c.createLinearGradient(0, 0, 0, 150);
    sky.addColorStop(0, '#030612');
    sky.addColorStop(0.64, violet ? '#753a8f' : ice ? '#265784' : '#983741');
    sky.addColorStop(1, light);
    c.fillStyle = sky;
    c.fillRect(0, 0, 400, 180);
    if (infection || cell) {
      box(0, 0, 400, 180, '#0e071ae0');
      for (let j = 0; j < 4; j++) {
        const x = 75 + j * 84,
          y = 82 + 22 * sin(j * 6.9),
          r = 22 + rand(j) * 20;
        dot(x, y, r, '#3b1b38');
        for (let i = 0; i < 130; i++) {
          const a = i * 0.049,
            d = r + (i % 21 < 5 ? rand(i) * 17 : 0);
          box(x + d * cos(a), y + d * sin(a), 2, 2, i % 5 ? '#b4596e' : light);
        }
      }
      for (let i = 0; i < 100; i++) {
        const x = rand(i) * 400,
          y = rand(i + 8) * 180;
        if (infection && i % 4 === 0) {
          for (let j = 0; j < 8; j++) dot(x + cos(j * 0.785) * 8, y + sin(j * 0.785) * 8, 1, light);
          dot(x, y, 6, '#fa4a39');
          dot(x, y, 3, '#42152b');
        } else box(x, y, 2, 2, '#ee7962');
      }
      return;
    }
    if (impact) {
      for (let i = 0; i < 180; i++)
        box(185 + i, 129 - i * 0.68, 2, (180 - i) * 0.12, i % 3 ? '#ff7339' : '#ffb74b');
      dot(185, 136, 28, '#fffed5');
    } else if (!volcanic) {
      dot(245, 86, 39, light);
      dot(249, 89, violet ? 23 : 37, '#251732');
      if (violet)
        for (let i = 0; i < 110; i++) {
          const a = i * 0.38;
          for (let j = 40; j < 44 + rand(i) * 60; j++)
            box(245 + cos(a) * j, 86 + sin(a) * j, 1, 1, '#ffb2fb77');
        }
    }
    for (let k = 0; k < 4; k++)
      for (let x = 0; x < 400; x++) {
        const y = 108 + 18 * k + sin(x * 0.06 + k) * 10 + cos(x * 0.14) * 4 + rand(x + k) * 5;
        box(
          x,
          y,
          1,
          90,
          (ice ? ['#487698', '#244467', '#102543', '#060e23'] : ['#772439', '#49152a', '#280e21', '#090b19'])[
            k
          ],
        );
        if (ice) box(x, y, 1, rand(x) * 6, '#97d8ec');
      }
    if (volcanic) {
      for (let j = 0; j < 76; j++) {
        box(189 - j, 65 + j, 22 + j * 2, 1, '#23122a');
        box(196 - j * 0.56 + sin(j * 0.26) * 4, 65 + j, 5, 1, light);
      }
      for (let j = 0; j < 18; j++) dot(200 + j * 2 + sin(j) * 6, 64 - j * 4, 7 + j, '#32162a');
    } else
      for (let i = 0; i < 17; i++) {
        const x = rand(i) * 400,
          y = 143 + rand(i + 3) * 32;
        for (let j = 0; j < 24; j++) {
          box(x + j, y + sin(j * 0.13) * 3, 1, 2, '#be8390');
          if (j % 4 === 0) oval(x + j, y + sin(j * 0.13) * 3, 1, 2 + sin(j * 0.13) * 3, '#b78387');
        }
      }
    for (let i = 0; i < 230; i++) box(rand(i) * 400, rand(i + 38) * 180, 1, 1, light);
  });
  return <canvas class="aftermath" ref={canvas} width="400" height="180" role="img" aria-label={caption} />;
}
