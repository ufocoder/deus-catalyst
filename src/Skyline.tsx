import { launchDuration, shipyard } from './render/shipyard';
import type { Incident } from './render/incident';
import { cityPlan, isHighTechCity } from './game/settlements';
import { cityscape } from './render/city';
import { createEffect, onCleanup } from 'solid-js';
import type { System } from './world';

export default function Skyline(props: {
  levels: readonly number[];
  biology: number[];
  incident?: Incident;
  final?: boolean;
  world: System;
  path: number[];
  rocket?: boolean;
  launch?: () => void;
}) {
  function description() {
    if (props.launch) return 'Отлёт экспедиции';
    const { site, place, architecture } = cityPlan(props.world, props.biology);
    if (props.path.length < 4) return [place, architecture].join(' · ');
    if (isHighTechCity(props.path)) return 'Город в стиле хай-тек';
    const name = {
      water: 'Подводный город',
      air: 'Воздушный город',
      land: 'Наземный город',
      mountain: 'Горный город',
    };
    if (site === 'land' && props.path[3] === 1) return 'Промышленный город · ' + place;
    return [name[site], place, architecture].join(' · ');
  }
  let canvas!: HTMLCanvasElement;
  createEffect(() => {
    const w = props.world,
      path = props.path,
      levels = props.levels,
      launch = props.launch;
    const c = canvas.getContext('2d')!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const paint = cityscape(c, w, path, levels, props.biology, props.incident, props.final);
    const hasShipyard = props.rocket !== false && path.length >= 11;
    const afloat =
      hasShipyard && (isHighTechCity(path) ? w.kind === 'icy' : cityPlan(w, props.biology).site === 'water');
    const ready = path.length >= 12 && props.incident !== 'grounded';
    const draw = hasShipyard
      ? shipyard(c, paint, w.terrainSeed, afloat, w.kind === 'icy', ready, !!launch)
      : paint;
    const start = performance.now();
    draw(0);
    if (reduced) {
      launch?.();
      return;
    }
    const timer = window.setInterval(() => {
      const t = (performance.now() - start) / 1000;
      draw(t);
      if (launch && t >= launchDuration) {
        clearInterval(timer);
        launch();
      }
    }, 65);
    onCleanup(() => clearInterval(timer));
  });
  return (
    <canvas class="skyline" ref={canvas} width="320" height="260" role="img" aria-label={description()} />
  );
}
