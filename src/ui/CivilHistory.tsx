import { createEffect, createSignal, For, onCleanup, Show } from 'solid-js';
import { playedHistory } from '../game/civilHistory';
import type { Game } from '../game/createGame';
import { neighbourName, neighbourProgress } from '../game/neighbours';
import { msg } from '../locales/index.ts';
import { civilPainter } from '../render/civilPainter';
import type { finaleReel } from './Finale';
import { formatAge } from '../presentation';

export type CivilProps = { game: Game; reel: ReturnType<typeof finaleReel>; title: string; showingFilm: boolean; film: () => void };
export default function CivilHistory(props: CivilProps) {
  const { game:g, reel } = props;
  const last = reel.shots.at(-1);
  const h = playedHistory(g,props.title,last?.caption ?? g.names().civilization);
  const copy = msg.civilHistory;
  const [index,select] = createSignal(0);
  const era = () => h.eras[index()];
  const mind = g.heritage();
  const peer = g.surface().settlements.find(site => site.id === h.peer);
  const news = mind && peer && h.neighbour && neighbourProgress(mind,peer.id,g.community()?.choices,g.foundation(),g.city()?.society,g.fate()?.choices.length);
  let canvas!: HTMLCanvasElement;
  let start: [number,number] | undefined;
  function change(by:number) {
    select(i => Math.max(0,Math.min(i+by,h.eras.length-1)));
  }
  createEffect(() => {
    if (props.showingFilm) return;
    const current = era();
    const context = canvas.getContext('2d')!;
    canvas.width = 400;
    const final = current.scene === 'ending';
    const draw = final ? reel.painter(context,last) : civilPainter(context,g,h,current.scene);
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const pose = final ? last?.stillTime ?? 2 : 1.7;
    let timer:number | undefined, t = 0;
    function play() {
      clearInterval(timer);
      draw(pose);
      if (media.matches || document.hidden) return;
      timer = window.setInterval(() => {
        t += .08;
        draw(final && last ? (Math.max(0,pose-1.6)+t)%last.duration : pose+t);
      },80);
    }
    play();
    document.addEventListener('visibilitychange',play);
    media.addEventListener('change',play);
    onCleanup(() => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange',play);
      media.removeEventListener('change',play);
    });
  });
  return <section class="civil-eras" onKeyDown={event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      change(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }}>
    <div class="era-label">{msg.culture.ways[h.way].name}<span>{index()+1} / {h.eras.length}</span></div>
    <canvas ref={canvas} width="400" height="180" aria-label={era().title}
      onTouchStart={e => { start = e.touches.length === 1 ? [e.touches[0].clientX,e.touches[0].clientY] : undefined; }}
      onTouchCancel={() => { start = undefined; }}
      onTouchEnd={e => {
        if (!start) return;
        const dx = e.changedTouches[0].clientX - start[0], dy = e.changedTouches[0].clientY - start[1];
        if (Math.abs(dx) > Math.max(34,Math.abs(dy)*1.5)) change(dx < 0 ? 1 : -1);
        start = undefined;
      }} />
    <div class="era-controls">
      <button aria-label={copy.prev} disabled={index()===0} onClick={() => change(-1)}>‹</button>
      <For each={h.eras}>{(item,i) => <button aria-label={item.title} title={item.title}
        aria-current={index()===i() ? 'step' : undefined} onClick={() => select(i())}><i /></button>}</For>
      <button aria-label={copy.next} disabled={index()===h.eras.length-1} onClick={() => change(1)}>›</button>
    </div>
    <div aria-live="polite">
      <strong>{era().title}</strong>
      <p>{era().caption}</p>
    </div>
    <Show when={era()} keyed>{item => <details>
      <summary>{copy.effects}</summary>
      <small>{g.names().species} · {h.plan.place} · {h.plan.architecture}</small>
      <Show when={item.record}>{record => <>
        <Show when={record().age !== undefined}> · {formatAge(record().age!)}</Show>
        <p>{record().text}</p>
        <Show when={record().legacy}><p>{record().legacy}</p></Show>
      </>}</Show>
      <Show when={item.scene === 'growth' && news}><p>{peer?.name} · {news}</p></Show>
      <Show when={item.scene === 'growth' && h.lost}>{lost => <p>{neighbourName(lost(), mind?.guide)} · {msg.ancestry.lost}</p>}</Show>
      <Show when={item.scene === 'growth' && mind?.isolated}><p>{msg.mind.onlySpecies}</p></Show>
    </details>}</Show>
    <button class="era-film" onClick={props.film}>▶ {copy.watch}</button>
  </section>;
}
