import { cityLayer } from './render/cityDepth';
import { msg, formatText } from './locales/index.ts';
import { launchDuration, shipyard } from './render/shipyard';
import type { Incident } from './society';
import { civicStyle } from './game/civicStyle';
import type { Government } from './game/community';
import { cityName, cityPlan, isHighTechCity } from './game/settlements';
import { cityscape } from './render/city';
import { createEffect, onCleanup } from 'solid-js';
import type { System } from './world';

export default function Skyline(props: {
  government?: Government;
  levels: readonly number[];
  damage?: number;
  biology: number[];
  incident?: Incident;
  final?: boolean;
  world: System;
  path: number[];
  rocket?: boolean;
  launch?: () => void;
}) {
  function description() {
    if (props.launch) return msg.skyline.launch;
    const { site, place, architecture } = cityPlan(props.world, props.biology);
    const name = cityName(site, props.path);
    const style = civicStyle(props.government);
    const setting = isHighTechCity(props.path) ? name : [name, place, architecture].join(' · ');
    const scene = style ? setting + ' · ' + msg.cityStyles[style] : setting;
    return props.incident === 'blackout' ? formatText(msg.skyline.blackout, { scene }) : scene;
  }
  let canvas!: HTMLCanvasElement;
  createEffect(() => {
    const w = props.world,
      path = props.path,
      levels = props.levels,
      launch = props.launch;
    const c = canvas.getContext('2d')!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasShipyard = props.rocket !== false && path.length >= 11;
    const afloat = hasShipyard && cityPlan(w, props.biology).site === 'water';
    const city = afloat ? cityLayer() : c;
    const paint = cityscape(city, w, path, levels, props.biology, props.incident, props.final, props.damage, civicStyle(props.government));
    const ready = path.length >= 12 && props.incident !== 'grounded';
    const draw = hasShipyard
      ? shipyard(c, paint, w.terrainSeed, afloat ? city.canvas : undefined, w.kind === 'icy', ready, !!launch)
      : paint;
    const start = performance.now();
    draw(reduced && props.incident === 'blackout' ? 2 : 0);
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
