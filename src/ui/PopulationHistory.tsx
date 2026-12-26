import { createEffect, createSignal, For, Show } from 'solid-js';
import { type CensusPoint, total } from '../game/ecosystem';
import { demographicEvents } from '../game/evolutionHistory';
import type { Game } from '../game/createGame';
import { draw, planetRadius } from '../render/planet';
import { msg } from '../locales/index.ts';
import { formatAge } from '../presentation';
import { systemAt } from '../world';

const colors = ['#ffc070', '#71e2a5', '#83bcff'];
export default function PopulationHistory(props: { game: Game; points: CensusPoint[]; initial: number }) {
  const { points, game } = props;
  const copy = msg.ancestry;
  const events = demographicEvents(points);
  const [index, select] = createSignal(props.initial);
  const point = () => points[index()];
  const note = () => {
    const event = events[index()];
    return event && event !== 'origin' ? copy[event] : undefined;
  };
  const max = Math.max(1, ...points.map(total));
  const x = (i: number) => 6 + 308 * i / Math.max(1, points.length - 1);
  const y = (p: CensusPoint) => 94 - 82 * total(p) / max;
  const path = points.map((p,i) => (events[i] === 'origin' ? 'M' : 'L') + x(i) + ' ' + y(p)).join(' ');
  let map!: HTMLCanvasElement;
  createEffect(() => {
    const p = point();
    const world = systemAt(game.origin(), game.decisions().length + game.biologyChoices().length, p.age);
    const c = map.getContext('2d')!;
    draw(c, 180, 180, game.decisions(), game.stats(), 'biosphere', world, false, [], 0, 1, false, true);
    const r = planetRadius(world, 180, 180, true, 'biosphere');
    // Latitude belts describe both hemispheres. Markers convey relative
    // abundance, without inventing precise positions of individual animals.
    p.counts.forEach((n, belt) => {
      if (!n) return;
      const dy = Math.round(r * [0, .45, .81][belt]);
      const width = Math.round(Math.sqrt(r*r - dy*dy) * .88);
      const dots = Math.ceil(12 * n / total(p));
      for (const sign of dy ? [1,-1] : [1]) {
        const row = 90 + sign * dy;
        c.fillStyle = '#071021ce';
        c.fillRect(90-width, row-3, 2*width, 7);
        c.fillStyle = colors[belt];
        for (let j = 0; j < dots; j++)
          c.fillRect(Math.round(90 + (j - (dots-1)/2) * width / 6) - 1, row-1, 3, 3);
      }
    });
  });
  return <div class="range-history">
    <strong>{msg.forms[point().id]} · {total(point())}</strong>
    <Show when={note()}> · {note()}</Show>
    <div>{msg.census.turn} {point().turn} · {formatAge(point().age)}</div>
    <svg viewBox="0 0 320 104" aria-label={msg.census.population} role="img">
      <path d="M6 12H314 M6 53H314 M6 94H314" stroke="#264253" />
      <text x="310" y="10" text-anchor="end" fill="#b7c8d7" font-size="10">{max}</text>
      <path d={path} fill="none" stroke="#70e6d5" stroke-width="2" />
      <For each={events}>{(event,i) => event && <rect x={x(i())-3} y={y(points[i()])-3} width="6" height="6"
        fill={event === 'origin' ? '#83bcff' : event === 'recovery' ? '#71e2a5' : '#ff8174'} />}</For>
      <path d={'M'+x(index())+' 4V100'} stroke="#ffc070" />
      <circle cx={x(index())} cy={y(point())} r="4" fill="#ffc070" />
    </svg>
    <input type="range" min="0" max={points.length-1} value={index()} aria-label={msg.census.turn}
      onInput={e => select(e.currentTarget.valueAsNumber)} />
    <div class="belt-map">
      <canvas width="180" height="180" ref={map} aria-label={game.names().planet} />
      <div><For each={msg.census.belts}>{(belt,i) =>
        <div style={{color:colors[i()]}}>{belt} · {point().counts[i()]}</div>
      }</For></div>
    </div>
    <small>{copy.migration}</small>
    <div><Show when={point().flow.some(v => v < 0)} fallback={msg.census.moved + ' 0'}>
      <For each={point().flow}>{(n,i) => n < 0 && <div>
        {msg.census.belts[i()]} → {msg.census.belts[point().flow.findIndex(v => v > 0)]} · {-n}
      </div>}</For>
    </Show></div>
    <p>{copy.threshold}</p>
    <div class="tree-tools" aria-label={copy.jump}>
      <For each={events}>{(event,i) => event && <button aria-pressed={i() === index()} onClick={() => select(i())}>
        {points[i()].turn} · {event === 'origin' ? msg.forms[points[i()].id] : copy[event]}
      </button>}</For>
    </div>
  </div>;
}
