import { drawComet } from './render/comet';
import { drawMoons } from './render/satellites';
import { systemNotes, type System } from './world';
import type { Era, Chemistry } from './game/types';
import { draw, systemDiameter, planetRadius } from './render/planet';
import { planetNames } from './game/indicators';
import { Show, For, createEffect, createSignal, onCleanup, onMount } from 'solid-js';
type PlanetProps = {
  live?: boolean;
  forming?: boolean;
  selectable?: System['candidates'];
  onHome?: () => void;
  preview?: number;
  chemistry?: boolean;
  heatChange?: number;
  onOrbit?: (slot: number) => void;
  star?: boolean | 'overview';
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
  const [neighbor, setNeighbor] = createSignal<number>();
  const orbitNumber = (slot: number) => 1 + Number(props.world.home < slot) + props.world.bodies.filter(b => b.slot < slot).length;
  const inspected = () => props.world.bodies.find(body => body.slot === neighbor());
  const observing = () => props.star === true && !!props.onHome;
  const waiting = () => props.preview === -1;
  let extraTime = 0;
  let lastFrame = 0;
  const positions: number[][] = [];
  const targets = new Map<number, HTMLButtonElement>();
  // The renderer updates positions in canvas pixels, including during orbital motion.
  function placeTargets() {
    for (const [slot, button] of targets) {
      const point = positions[slot];
      if (!point) continue;
      button.style.left = (100 * point[0] / canvas.width) + '%';
      button.style.top = (100 * point[1] / canvas.height) + '%';
      if (button.classList.contains('home-world')) {
        // Keep the label away from the star unless the orbit reaches the edge.
        const y = point[1] / canvas.height;
        button.classList.toggle('above', (y > .15 && y < .5) || y > .85);
        button.style.setProperty('--shift', Math.max(-35, Math.min(35, (0.5 - point[0]/canvas.width)*90)) + 'px');
      }
    }
  }

  function selectOrbit(event: MouseEvent, slot: number) {
    // When touch areas overlap, pick the closest centre. Keyboard activation
    // always uses the focused button.
    if (event.detail > 0) {
      const rect = canvas.getBoundingClientRect();
      let nearest = Infinity;
      for (const body of props.world.candidates) {
        const point = positions[body.slot];
        if (!point) continue;
        const dx = event.clientX - rect.left - point[0] * rect.width / canvas.width;
        const dy = event.clientY - rect.top - point[1] * rect.height / canvas.height;
        const distance = Math.hypot(dx, dy);
        if (distance < nearest) {
          nearest = distance;
          slot = body.slot;
        }
      }
    }
    if (targets.has(slot)) props.onOrbit?.(slot);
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
    const resolution = props.star ? systemDiameter(props.world) / Math.min(...size()) : 1;
    const [w, h] = size().map((n) => Math.round(n * resolution));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    const option = props.preview;
    const early = props.chemistry && option !== undefined && option >= 0 && props.decisions.length < 4;
    const d = early ? [...props.decisions, option] : props.decisions;
    const stats = props.stats;
    const aiming = early && ((d.length === 1 && option === 2) || (d.length === 4 && option !== 2));
    const started = performance.now();
    const world = props.world,
      era = props.era ?? 'origins';
    const moving = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (previousAge >= 0 && (world.age !== previousAge || previousEra !== era)) changedAt = performance.now();
    if (previousAge < 0 && era === 'comet') changedAt = performance.now();
    previousAge = world.age;
    previousEra = era;
    const live = moving && props.live && !props.star;
    const pending = era === 'comet';
    const debris = era === 'origins' && d.length === 4 && d[3] === 1;
    const impact = era === 'origins' && ((d.length === 1 && d[0] === 2) || (d.length === 4 && d[3] === 0));
    const encounter = live && (pending || debris || impact);
    // Keep moving foreground objects off the cached surface.
    const layer = !props.star && (world.moons.length || encounter) ? document.createElement('canvas') : undefined;
    if (layer) {
      layer.width = w;
      layer.height = h;
    }
    const surface = layer?.getContext('2d') ?? ctx;
    const radius = planetRadius(world, w, h, !!props.live);
    const composite = (time: number) => {
      if (!layer) return;
      ctx.drawImage(layer, 0, 0);
      if (aiming) drawComet(ctx, radius, Math.min(.55, (performance.now() - started)/1400), debris ? 3 : 1, true);
      else if (encounter && transition() < 1) drawComet(ctx, radius, transition(), debris ? 3 : 1, pending);
      if (world.moons.length) drawMoons(ctx, world, radius, time);
    };
    const transition = () => early ? Math.min(1, (performance.now() - started) / 650) :
      Math.min(1, (performance.now() - changedAt) / 1500);
    const render = (time: number, update = false) =>
      draw(
        surface,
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
        props.selectable,
      );
    const now = performance.now() / 1000 + extraTime;
    lastFrame = performance.now();
    const animate = render(now);
    composite(moving ? now : 0);
    if (encounter && transition() < 1) {
      // Only the small foreground effect needs display-rate updates.
      function tick() {
        composite(performance.now() / 1000);
        if (transition() < 1) frame = requestAnimationFrame(tick);
      }
      let frame = requestAnimationFrame(tick);
      onCleanup(() => cancelAnimationFrame(frame));
    }
    placeTargets();
    if (moving && (animate || live || layer)) {
      const timer = window.setInterval(() => {
        if (document.hidden || canvas.closest('.cosmos[inert]')) return;
        const stamp = performance.now();
        if (waiting()) extraTime += Math.min(150, stamp - lastFrame) * .006;
        lastFrame = stamp;
        const t = stamp / 1000 + extraTime;
        if (animate) {
          animate(t);
          placeTargets();
        } else if (live) render(t, true);
        composite(t);
      }, 100);
      onCleanup(() => window.clearInterval(timer));
    }
  });
  return (
    <div class="landscape planet" classList={{
      'system-map': observing(),
      'preview-heat': (props.heatChange ?? 0) > 0,
      'preview-cold': (props.heatChange ?? 0) < 0,
    }}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={
          props.star === 'overview'
            ? 'Звезда и планеты на орбитах'
            : props.star
              ? `Звезда и планеты на орбитах. Соседей — ${props.world.bodies.length}`
              : props.era
                ? 'Поверхность планеты'
                : surfaceName(props.decisions)
        }
      />
      <Show when={observing()}>
        <For each={[props.world.home, ...props.world.bodies.map(body => body.slot)]}>
          {slot => {
            const home = () => slot === props.world.home;
            const inspect = () => setNeighbor(home() ? undefined : slot);
            const clear = () => setNeighbor(n => n === slot ? undefined : n);
            onCleanup(() => { targets.delete(slot); clear(); });
            return <button type="button" class="orbit-target" classList={{'home-world': home()}}
              ref={button => { targets.set(slot, button); placeTargets(); }}
              onPointerEnter={inspect} onPointerLeave={clear} onFocus={inspect} onBlur={clear}
              onClick={() => home() ? props.onHome?.() : inspect()}
              aria-label={home() ? 'Твой мир · открыть планету' : planetNames[props.world.bodies.find(b => b.slot === slot)?.kind ?? 'rocky'] + ' · орбита ' + orbitNumber(slot)}>
              <Show when={home()}><span>Твой мир</span></Show>
            </button>;
          }}
        </For>
        <Show when={inspected()}>{body => <div class="neighbor-info" role="status">
          <strong>{planetNames[body().kind]} · Орбита {orbitNumber(body().slot)}</strong>
          <span>{systemNotes(props.world)[body().kind]}</span>
        </div>}</Show>
      </Show>
      <For each={props.selectable}>
        {body => {
          onCleanup(() => targets.delete(body.slot));
          return (
            <button
              type="button"
              class="orbit-target"
              data-slot={body.slot}
              aria-label={planetNames[body.kind] + ', орбита ' + (props.world.candidates.indexOf(body) + 1)}
              ref={button => {
                targets.set(body.slot, button);
                placeTargets();
              }}
              onClick={event => selectOrbit(event, body.slot)}
            />
          );
        }}
      </For>
    </div>
  );
}
