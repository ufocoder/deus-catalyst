import type { PlanetLife } from './game/planetLife';
import { drawSettlements } from './render/neighbourCities';
import { drawStation } from './render/satellites';
import { msg, formatText } from './locales/index.ts';
import { drawDebris, drawEscape, weatherTransition, type Weather, type WeatherTransition } from './render/orbitalHazards';
import { drawPlume } from './render/hazards';
import type { Impact } from './game/observation';
import type { MindEvent } from './game/mindEvents';
import { twinTide } from './game/satellites';
import { drawMindEvent } from './render/mindEvent';
import { drawApproach, drawComet } from './render/comet';
import { drawMoons } from './render/satellites';
import { systemNotes, type System } from './world';
import type { Era, Chemistry } from './game/types';
import { draw, systemDiameter, planetRadius, pickerRadius, planetSpin } from './render/planet';
import { planetNames } from './game/indicators';
import { Show, For, createEffect, createMemo, createSignal, onCleanup, onMount } from 'solid-js';
type PlanetProps = {
  live?: boolean;
  picker?: boolean;
  effect?: 'debris' | 'escape' | 'tides';
  weather?: WeatherTransition;
  forming?: boolean;
  impact?: Impact;
  cometStart?: number;
  mindEvent?: MindEvent;
  selectable?: System['candidates'];
  onHome?: () => void;
  onOrbit?: (slot: number) => void;
  star?: boolean | 'overview';
  world: System;
  life?: PlanetLife;
  decisions: readonly number[];
  stats: Chemistry;
  era?: Era;
};

// Keep the clock on the observation screen so switching tabs doesn't restart a storm.
export function createWeather(event: () => Weather) {
  return createMemo<WeatherTransition | undefined>(previous =>
    weatherTransition(event(), performance.now() / 1000, previous));
}

export function surfaceName(d: readonly number[]) {
  if (!d.length) return msg.planet.surface.magma;
  if (d.length === 1) return [msg.planet.surface.cooling, msg.planet.surface.basalt, msg.planet.surface.lava][d[0]] ?? msg.planet.surface.young;
  if (d.length === 2) return msg.planet.surface.ponds;
  if (d.length < 6) return [msg.planet.surface.shallows, msg.planet.surface.basins, msg.planet.surface.lakes][d[2]] ?? msg.planet.surface.ponds;
  if (d[7] === 2) return msg.planet.surface.dry;
  if (d[6] === 1) return msg.planet.surface.warm;
  if (d[6] === 2 || d[5] === 1) return msg.planet.surface.ocean;
  if (d[5] === 2) return msg.planet.surface.shore;
  return d[5] === 0 ? msg.planet.surface.springs : msg.planet.surface.shallows;
}

export default function Planet(props: PlanetProps) {
  const approaching = () => !props.star && props.cometStart !== undefined && !props.impact;
  const [neighbor, setNeighbor] = createSignal<number>();
  const orbitNumber = (slot: number) => 1 + Number(props.world.home < slot) + props.world.bodies.filter(b => b.slot < slot).length;
  const inspected = () => props.world.bodies.find(body => body.slot === neighbor());
  const observing = () => props.star === true && !!props.onHome;
  const positions: number[][] = [];
  const targets = new Map<number, HTMLButtonElement>();
  // The renderer updates positions in canvas pixels, including during orbital motion.
  function placeTargets() {
    for (const [slot, button] of targets) {
      const point = positions[slot];
      if (!point) continue;
      const diameter = 2 * (point[2] + 4);
      button.style.minWidth = (100 * diameter / canvas.width) + '%';
      button.style.minHeight = (100 * diameter / canvas.height) + '%';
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
    // Keep the planet's pixel grid and give the small orbiting craft a finer one.
    const station = !props.star && props.life?.orbit && !approaching();
    const scale = station ? 3 : 1;
    canvas.width = w * scale;
    canvas.height = h * scale;
    const display = canvas.getContext('2d')!;
    const ctx = station ? document.createElement('canvas').getContext('2d')! : display;
    if (station) {
      ctx.canvas.width = w;
      ctx.canvas.height = h;
      display.imageSmoothingEnabled = false;
    }
    const d = props.decisions;
    const stats = props.stats;
    const world = props.world,
      era = props.era ?? 'origins';
    const moving = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (previousAge >= 0 && (world.age !== previousAge || previousEra !== era)) changedAt = performance.now();
    previousAge = world.age;
    previousEra = era;
    const live = moving && props.live && !props.star;
    const encounter = live && props.impact;
    const frozenAt = approaching() ? props.cometStart : undefined;
    // Keep moving foreground objects off the cached surface.
    const eruption = !props.star && era === 'eruption' && props.live;
    const event = eruption && world.kind === 'giant' ? 'vortex' : props.mindEvent === 'freeze' ? undefined : props.mindEvent;
    const started = performance.now() / 1000;
    const giant = props.star && props.effect === 'debris' ? world.bodies.find(body => body.kind === 'giant') : undefined;
    const aligned = event === 'flood' && twinTide(world);
    const tides = props.effect === 'tides' || aligned;
    const escape = !props.star && props.effect === 'escape';
    const weather = props.star ? undefined : props.weather;
    const life = props.life;
    const cache = escape || frozenAt !== undefined || (!props.star && (life?.settlements.length || life?.orbit || world.moons.length || encounter || event || eruption));
    const layer = cache ? document.createElement('canvas') : undefined;
    if (layer) {
      layer.width = w;
      layer.height = h;
    }
    const surface = layer?.getContext('2d') ?? ctx;
    const radius = props.picker ? pickerRadius(world, w, h) : planetRadius(world, w, h, !!props.live, era);
    const composite = (time: number) => {
      if (giant) drawDebris(ctx, positions[giant.slot], positions[world.home], time);
      if (!layer) return;
      ctx.drawImage(layer, 0, 0);
      if (encounter && transition() < 1) drawComet(ctx, radius, transition(), encounter);
      if (escape) drawEscape(ctx, radius, time);
      if (eruption && world.kind !== 'giant') drawPlume(ctx, radius, time, world.kind === 'icy');
      if (life?.settlements.length) drawSettlements(ctx, radius, live ? time * planetSpin : 0, time, life.settlements);
      if (world.moons.length) {
        // At time zero the moons are opposite. Align them at peak water.
        const orbitTime = aligned ? (moving ? time - started - 4.5 : 0) : time;
        drawMoons(ctx, world, radius, orbitTime, tides);
      }
      if (event === 'meteor' || event === 'visitors') drawMindEvent(ctx, event, radius, moving ? time - started : 1.65);
      if (station) {
        display.drawImage(ctx.canvas, 0, 0, canvas.width, canvas.height);
        drawStation(display, radius * scale, time);
      }
    };
    const transition = () => Math.min(1, (performance.now() - changedAt) / (props.impact ? 3000 : props.forming ? 2450 : 1500));
    const render = (time: number, update = false) => {
      const phase = weather?.at(moving ? time : Infinity);
      return draw(
        surface,
        w,
        h,
        d,
        stats,
        era,
        world,
        props.star,
        positions,
        live ? time * planetSpin : 0,
        live ? transition() : 1,
        update,
        !!props.live,
        props.selectable,
        phase?.frost ?? (props.forming && d.length === 2 ? 0 : undefined),
        life,
        phase?.flood || undefined,
        event === 'current' ? (moving ? time - started : 5) : undefined,
        event === 'vortex' ? (moving ? time - started : 5) : undefined,
        phase?.ash,
        radius,
      );
    };
    const now = performance.now() / 1000;
    if (frozenAt !== undefined && layer) {
      // Freeze the planet and its moons while the comet approaches.
      render(frozenAt);
      drawMoons(surface, world, radius, frozenAt);
      const paint = () => {
        ctx.drawImage(layer, 0, 0);
        drawApproach(ctx, radius, moving ? performance.now() / 1000 - frozenAt : 6);
      };
      paint();
      if (moving) {
        const timer = window.setInterval(() => {
          if (!document.hidden && canvas.offsetWidth && !canvas.closest('[inert]')) paint();
        }, 40);
        onCleanup(() => window.clearInterval(timer));
      }
      return;
    }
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
      let lastSurface = now;
      const timer = window.setInterval(() => {
        if (document.hidden || canvas.closest('.cosmos[inert]')) return;
        const t = performance.now() / 1000;
        if (animate) {
          animate(t);
          placeTargets();
        } else if (live && (!station || t - lastSurface >= .09)) {
          render(t, true);
          lastSurface = t;
        }
        composite(t);
      }, station ? 50 : 100);
      onCleanup(() => window.clearInterval(timer));
    }
  });
  return (
    <div class="landscape planet" classList={{
      'system-map': observing(),
      'comet-approach': approaching(),
    }}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={
          props.effect === 'debris' ? msg.planet.debris
            : props.effect === 'tides' ? msg.planet.tides
            : props.effect === 'escape' ? msg.planet.escape
            : !props.star && props.weather?.event === 'freeze' ? msg.planet.freeze[props.world.kind]
            : approaching()
            ? msg.planet.comet
            : props.star && props.era === 'radiation' ? msg.planet.flare
            : !props.star && props.era === 'eruption' ? (props.world.kind === 'giant' ? msg.planet.storm : msg.planet.eruption)
            : props.star === 'overview'
            ? msg.planet.system
            : props.star
              ? formatText(msg.planet.systemNeighbours, { count: props.world.bodies.length })
              : props.mindEvent === 'vortex' ? msg.planet.storm
              : props.mindEvent === 'visitors' ? msg.planet.visitors
              : props.era
                ? msg.planet.surfaceLabel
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
            return <button type="button" class="orbit-target" classList={{'home-world': home(), inspected: neighbor() === slot}}
              ref={button => { targets.set(slot, button); placeTargets(); }}
              onPointerEnter={inspect} onPointerLeave={clear} onFocus={inspect} onBlur={clear}
              onClick={() => home() ? props.onHome?.() : inspect()}
              aria-label={home() ? msg.planet.openHome : formatText(msg.planet.neighbourOrbit, { planet: planetNames[props.world.bodies.find(b => b.slot === slot)?.kind ?? 'rocky'], orbit: orbitNumber(slot) })}>
              <Show when={home()}><span>{msg.planet.home}</span></Show>
            </button>;
          }}
        </For>
        <Show when={inspected()}>{body => <div class="neighbor-info" role="status">
          <strong>{planetNames[body().kind]} {msg.planet.orbit} {orbitNumber(body().slot)}</strong>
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
              aria-label={formatText(msg.planet.selectableOrbit, { planet: planetNames[body.kind], orbit: (props.world.candidates.indexOf(body) + 1) })}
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
