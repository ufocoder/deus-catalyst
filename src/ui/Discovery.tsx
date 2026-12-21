import { livingWay } from '../game/civilizations';
import { playEffect } from '../soundEffects.ts';
import { For, Match, Show, Switch, createSignal, onMount, onCleanup } from 'solid-js';
import { msg } from '../locales/index.ts';
import type { Game } from '../game/createGame';
import { discoveryEffect, isContinuation } from '../game/rareEvents';
import Planet from '../Planet';
import Specimen from '../Specimen';
import Community from './Community';
import Settlement from './Settlement';
import ResultIcon from './ResultIcon';

export default function Discovery(props: {
  game: Game;
  event: NonNullable<ReturnType<Game['rare']>>;
  choose: (index: number) => void;
  resume: () => void;
}) {
  const { event, game: g } = props;
  const copy = msg.rare[event.id];
  const [chosen, setChosen] = createSignal<number>();
  const result = () => event.options[chosen() ?? -1];
  function choose(i: number) {
    if (result() || !event.options[i]) return;
    setChosen(i);
    props.choose(i);
  }
  onMount(() => {
    playEffect('discovery');
    window.scrollTo(0, 0);
    function press(e: KeyboardEvent) {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
      if (/^[1-3]$/.test(e.key)) choose(Number(e.key) - 1);
    }
    window.addEventListener('keydown', press);
    onCleanup(() => window.removeEventListener('keydown', press));
  });
  return (
    <section class="legacy-screen first-cell discovery">
      <header class="cell-intro">
        <div class="eyebrow">{isContinuation(event.id) ? msg.rare.sequel : msg.rare.label}</div>
        <h1>{copy.title}</h1>
        <p>{copy.story}</p>
      </header>
      <figure class="cell-portrait">
        <Switch fallback={<Planet world={g.planet()} life={g.surface()} decisions={g.decisions()} stats={g.stats()}
          era={event.number === 1 ? 'origins' : 'city'} live />}>
          <Match when={event.number === 2 || event.number === 3}>
            <Specimen {...g.appearanceFrame().specimen} title={copy.title} />
          </Match>
          <Match when={event.number === 4 || event.number === 5}>
            <Community game={g} mind={(g.mind() ?? g.heritage())!} social={g.community()?.choices} />
          </Match>
          <Match when={event.number === 6 && livingWay(g.foundation())}>
            <Community game={g} mind={g.heritage()!} social={g.community()?.choices} path={livingWay(g.foundation())} development={event.turn} />
          </Match>
          <Match when={event.number === 6}>
            <Settlement game={g} turns={event.turn} />
          </Match>
        </Switch>
      </figure>
      <div class="cell-summary episode-actions" aria-live="polite">
        <Show when={result()} fallback={<>
          <h2>{copy.question}</h2>
          <For each={event.options}>{(reward, i) =>
            <button type="button" class="discovery-option" classList={{ deferred: reward.deferred }}
              aria-keyshortcuts={String(i() + 1)} onClick={() => choose(i())}>
              <span>{reward.label}</span>
              <Show when={reward.deferred || g.showForecasts}>
                <small>{reward.deferred ? msg.rare.deferred : discoveryEffect(reward)}</small>
              </Show>
            </button>
          }</For>
        </>}>{reward => <>
          <h2>{reward().note}</h2>
          <p>{discoveryEffect(reward())}</p>
          <button type="button" class="primary-action" onClick={props.resume}>{msg.rare.continue}<ResultIcon name="next" /></button>
        </>}</Show>
      </div>
    </section>
  );
}
