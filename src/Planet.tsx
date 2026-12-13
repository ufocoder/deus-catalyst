import type { System } from './world';
import type { Era, Chemistry } from './game/types';
import { draw, orbits } from './render/planet';
import { createEffect, createSignal, onCleanup, onMount } from 'solid-js';
type PlanetProps = {
  live?: boolean;
  forming?: boolean;
  onOrbit?: (slot: number) => void;
  star?: boolean;
  world: System;
  decisions: readonly number[];
  stats: Chemistry;
  era?: Era;
};

export function surfaceName(d: readonly number[]) {
  if (!d.length) return 'Океан магмы';
  if (d.length < 3) return ['Застывающая кора', 'Базальтовая кора', 'Лавовые поля'][d[0]] ?? 'Молодая кора';
  if (d.length < 6) return ['Мелководье', 'Глубокие бассейны', 'Первые озёра'][d[2]] ?? 'Первые водоёмы';
  if (d[7] === 2) return 'Сухие отмели';
  if (d[6] === 1) return 'Тёплые озёра';
  if (d[6] === 2 || d[5] === 1) return 'Открытый океан';
  if (d[5] === 2) return 'Каменистый берег';
  return d[5] === 0 ? 'Горячие источники' : 'Мелководье';
}

export default function Planet(props: PlanetProps) {
  const positions: number[][] = [];
  function selectOrbit(event: MouseEvent) {
    if (!props.onOrbit) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) * canvas.width) / rect.width;
    const y = ((event.clientY - rect.top) * canvas.height) / rect.height;
    const distance = Math.hypot(x - canvas.width / 2, y - Math.floor(canvas.height / 2));
    const selected =
      props.world.candidates.find((o) => {
        const pos = positions[o.slot];
        return pos && Math.hypot(x - pos[0], y - pos[1]) < 15;
      }) ?? props.world.candidates.find((o) => Math.abs(distance - orbits[o.slot]) < 10);
    if (selected) props.onOrbit(selected.slot);
  }
  let canvas!: HTMLCanvasElement;
  let previousAge = -1;
  let previousEra: Era | undefined;
  let changedAt = props.forming ? performance.now() : -Infinity;
  const [size, setSize] = createSignal([180, 240]);
  onMount(() => {
    const observer = new ResizeObserver(([{ contentRect: r }]) => {
      if (!r.width || !r.height) return;
      const side = Math.min(r.width, r.height);
      const pixel = side / (side < 120 ? 80 : 160);
      setSize([Math.round(r.width / pixel), Math.round(r.height / pixel)]);
    });
    observer.observe(canvas);
    onCleanup(() => observer.disconnect());
  });
  createEffect(() => {
    const resolution = props.star ? 2.25 : 1;
    const [w, h] = size().map((n) => Math.round(n * resolution));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    const d = props.decisions,
      stats = props.stats;
    const world = props.world,
      era = props.era ?? 'origins';
    const moving = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (previousAge >= 0 && (world.age !== previousAge || previousEra !== era)) changedAt = performance.now();
    previousAge = world.age;
    previousEra = era;
    const live = moving && props.live && !props.star;
    const transition = () => Math.min(1, (performance.now() - changedAt) / 1500);
    const render = (time: number, update = false) =>
      draw(
        ctx,
        w,
        h,
        d,
        stats,
        era,
        world,
        props.star,
        positions,
        live ? time * 0.042 : 0,
        live ? transition() : 1,
        update,
        !!props.live,
      );
    const animate = render(performance.now() / 1000);
    if (moving && (animate || live)) {
      const timer = window.setInterval(() => {
        if (document.hidden) return;
        const t = performance.now() / 1000;
        if (animate) animate(t);
        else render(t, true);
      }, 100);
      onCleanup(() => window.clearInterval(timer));
    }
  });
  return (
    <div class="landscape planet">
      <canvas
        ref={canvas}
        onClick={selectOrbit}
        role="img"
        aria-label={
          props.star
            ? `Звезда и планеты на орбитах. Соседей — ${props.world.bodies.length}`
            : props.era
              ? 'Поверхность планеты'
              : surfaceName(props.decisions)
        }
      />
    </div>
  );
}
