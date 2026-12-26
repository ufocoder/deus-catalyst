import { For, Show } from 'solid-js';
import { type Ecosystem, total } from '../game/ecosystem';
import type { FormId } from '../game/formTraits';
import { msg } from '../locales/index.ts';

export default function Census(props: { state: Ecosystem; player?: FormId; back: () => void }) {
  const copy = msg.census;
  const { turn, species } = props.state;
  const number = (n: number) => n.toLocaleString(document.documentElement.lang);
  const living = species.filter(s => !s.extinct);
  const ordered = [...species].sort((a,b) => Number(b.id === props.player) - Number(a.id === props.player)
    || total(b) - total(a) || (b.extinct ?? 0) - (a.extinct ?? 0));
  return <section class="census">
    <strong>{copy.turn} {turn} · {copy.living} {living.length}/{species.length}</strong>
    <p>{copy.population} {number(living.reduce((sum, s) => sum + total(s), 0))}</p>
    <p>{copy.hint}</p>
    <div class="belts"><For each={copy.belts}>{name => <span>{name}</span>}</For></div>
    <For each={ordered}>{s => <article classList={{ controlled: s.id === props.player }}>
      <div><strong>{msg.forms[s.id]} {s.id === props.player && '· ' + copy.player}</strong>
        <b>{number(total(s))}</b></div>
      <Show when={!s.extinct} fallback={<small>{copy.extinct} {s.extinct}</small>}>
        <div class="belts"><For each={s.counts}>{n => <span>{number(n)}</span>}</For></div>
        <div class="distribution" aria-hidden="true">
          <For each={s.counts}>{n => <i style={{ flex: n }} />}</For>
        </div>
        <small>{copy.born} {s.births} · {copy.died} {s.deaths} · {copy.moved} {s.migrants}</small>
      </Show>
    </article>}</For>
    <button onClick={props.back}>{msg.topBar.menu}</button>
  </section>;
}
