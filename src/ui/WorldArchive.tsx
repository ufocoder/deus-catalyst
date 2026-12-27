import { For, Show, onMount, onCleanup } from 'solid-js';
import { msg } from '../locales';
import { historyLimit, readVisits, type Visit } from '../game/worldArchive';
import { catalogue } from '../game/collection';
import { climates } from '../game/livingWorlds';
import { silhouette } from './collectionIcons';
import { villageScene } from '../render/settlement';

function Village(p: { visit: Visit }) {
  let canvas!: HTMLCanvasElement;
  onMount(() => {
    const context = canvas.getContext('2d')!;
    const paint = villageScene(context, p.visit.village!, p.visit.seed, 10);
    const base = context.getImageData(0, 0, 400, 180);
    paint(0);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => {
      if (document.hidden || !canvas.getClientRects().length) return;
      context.putImageData(base, 0, 0);
      paint(performance.now() / 1000);
    }, 120);
    onCleanup(() => clearInterval(timer));
  });
  return <canvas ref={canvas} width="400" height="180" aria-hidden="true"/>;
}

export default function WorldArchive() {
  const copy = msg.living;
  const rows = readVisits();
  const roots = [...new Set(rows.flatMap(r => r.root ? [r.root] : []))];
  const ways = Object.entries(msg.culture.ways);
  const seen = new Set(rows.map(r => r.type));
  const line = (v: Visit) => [v.form && msg.forms[v.form], v.way && msg.culture.ways[v.way].name,
    catalogue.endings.find(([id]) => id === v.ending)?.[1]].filter(Boolean).join(' → ');
  return <section class="world-archive">
    <details open>
      <summary>{copy.tree}</summary>
      <Show when={roots.length} fallback={<p>{copy.empty}</p>}>
        <For each={roots}>{root => {
          const descendants = new Set(rows.filter(r => r.root === root).map(r => r.form));
          return <div class="world-branch"><strong>{msg.forms[root]}</strong>
            <For each={[...descendants].filter(id => id && id !== root)}>{id =>
              <div><svg viewBox="0 0 16 16" width="22" height="22" fill="currentColor" aria-hidden="true">
                <path d={silhouette(id!)} /></svg>{msg.forms[id!]}</div>}
            </For>
          </div>;
        }}</For>
      </Show>
    </details>
    <details><summary>{copy.gallery} · {ways.filter(([id]) => rows.some(r => r.way === id)).length}/{ways.length}</summary>
      <Show when={!rows.some(r => r.village)}><p>{copy.empty}</p></Show>
      <div class="world-gallery"><For each={ways}>{([id, way]) =>
        <Show when={rows.find(r => r.way === id && r.village)} keyed>{r =>
          <figure><Village visit={r}/><figcaption>{way.name} · {r.name}</figcaption></figure>}
        </Show>}
      </For></div>
    </details>
    <details><summary>{copy.phenomena} · {seen.size}/{climates.length}</summary>
      <p>{copy.rule}</p>
      <For each={climates.filter(c => seen.has(c))}>{c => <div>{copy.climates[c]} · {rows.find(r => r.type === c)?.name}</div>}</For>
    </details>
    <details><summary>{copy.history}</summary>
      <For each={rows.slice(0, historyLimit)}>{r => <details><summary>{r.name} · {copy.climates[r.type]}</summary>
        <strong>{line(r)}</strong>
        <ol><For each={r.events}>{(id, i) => {
          const event = catalogue.events.find(([key]) => key === id);
          if (!event || !Object.hasOwn(msg.rare, id)) return;
          const story = msg.rare[id as import('../game/rareEvents').Discovery];
          const response = r.responses[i()];
          const answer = response === 0 ? story.first : response === 1 ? story.second : 'defer' in story && story.defer;
          return <li>{event[1]}{answer && ' · ' + answer.label}</li>;
        }}</For></ol>
      </details>}</For>
    </details>
  </section>;
}
