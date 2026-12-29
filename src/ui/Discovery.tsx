import { ScienceText } from './Glossary';
import { discoveryArt, heritagePainter, artCaption, type StoryArt } from '../render/heritage';
import { livingWay } from '../game/civilizations';
import { playEffect } from '../soundEffects.ts';
import { For, Match, Show, Switch, createSignal, onMount, onCleanup } from 'solid-js';
import { msg, formatText } from '../locales/index.ts';
import type { Game } from '../game/createGame';
import { discoveryEffect, isContinuation } from '../game/rareEvents';
import { discoveryContext } from '../game/choiceContext';
import Planet from '../Planet';
import Specimen from '../Specimen';
import Community from './Community';
import Settlement from './Settlement';
import ResultIcon from './ResultIcon';

function MemoryScene(props: { game: Game; id: StoryArt }) {
  let canvas!: HTMLCanvasElement;
  onMount(() => {
    const draw = heritagePainter(canvas.getContext('2d')!, props.game, props.id);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let elapsed = 0;
    let last = performance.now();
    draw(motion.matches ? 5.8 : 0);
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.min(now - last, 200);
      last = now;
      if (document.hidden || document.querySelector('dialog[open]')) return;
      elapsed = motion.matches ? 5800 : elapsed + delta;
      draw(elapsed / 1000);
      if (elapsed >= 7500 || motion.matches) clearInterval(timer);
    }, 50);
    onCleanup(() => clearInterval(timer));
  });
  return <canvas ref={canvas} width="400" height="180" class="finale" role="img" aria-label={artCaption(props.id)} />;
}

export default function Discovery(props: {
  game: Game;
  event: NonNullable<ReturnType<Game['rare']>>;
  choose: (index: number) => void;
  resume: () => void;
}) {
  const { event, game: g } = props;
  const copy = event.copy;
  const [chosen, setChosen] = createSignal<number>();
  function choose(i: number) {
    if (chosen() !== undefined || !event.options[i] || event.blocked[i]) return;
    setChosen(i);
    props.choose(i);
  }
  onMount(() => {
    playEffect(event.other ?? (event.id === 'deepSignal' || event.id === 'thirdVoice' ? 'contact' : 'discovery'));
    window.scrollTo(0, 0);
    function press(e: KeyboardEvent) {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
      if (/^[1-3]$/.test(e.key)) choose(Number(e.key) - 1);
    }
    window.addEventListener('keydown', press);
    onCleanup(() => window.removeEventListener('keydown', press));
  });
  return (
    <section class="legacy-screen first-cell discovery" classList={{ "discovery--context": !g.showForecasts }}>
      <header class="cell-intro">
        <div class="eyebrow">{event.climate ? msg.living.climates[event.climate] : isContinuation(event.id) ? msg.rare.sequel : msg.rare.label}</div>
        <h1>{copy.title}</h1>
        <p><ScienceText text={event.name ? formatText(copy.story, { other: event.name.toLowerCase() }) : copy.story} /></p>
      </header>
      <figure class="cell-portrait">
        <Switch fallback={<Planet world={g.planet()} life={g.surface()} decisions={g.decisions()} stats={g.stats()}
          era={event.number === 1 ? 'origins' : 'city'} live />}>
          <Match when={discoveryArt(event.id, chosen())} keyed>
            {id => <MemoryScene game={g} id={id} />}
          </Match>
          <Match when={event.number === 2 || event.number === 3}>
            <Specimen {...g.appearanceFrame().specimen} title={copy.title} />
          </Match>
          <Match when={event.number === 4 || event.number === 5}>
            <Community game={g} mind={(g.mind() ?? g.heritage())!} social={g.community()?.choices} />
          </Match>
          <Match when={event.number === 7 && g.fate()}>
            <Community game={g} mind={g.heritage()!} social={g.community()?.choices} path={g.fate()!.path} development={event.turn} final />
          </Match>
          <Match when={event.number === 6 && livingWay(g.foundation())}>
            <Community game={g} mind={g.heritage()!} social={g.community()?.choices} path={livingWay(g.foundation())} development={event.turn} />
          </Match>
          <Match when={event.number === 6}>
            <Settlement game={g} turns={event.turn} />
          </Match>
        </Switch>
      </figure>
      {/* All replies share a grid cell so the artwork and header stay anchored.
          Inactive layers reserve space but cannot be focused or announced. */}
      <div class="cell-summary discovery-stack" aria-live="polite">
        <div class="episode-actions" inert={chosen() !== undefined}>
          <h2>{copy.question}</h2>
          <For each={event.options}>{(reward, i) =>
            <button type="button" class="discovery-option" classList={{ deferred: reward.deferred }}
              disabled={event.blocked[i()]} aria-keyshortcuts={String(i() + 1)} onClick={() => choose(i())}>
              <span><Show when={event.preferred === i()}><span class="world-mark" role="img" aria-label={msg.living.bonus} title={msg.living.bonus}>✦ </span></Show>{reward.label}</span>
              <small>{event.blocked[i()] ? msg.choiceContext.blocked : reward.deferred ? msg.rare.deferred : g.showForecasts
                ? discoveryEffect(reward) : discoveryContext(g.fate() ? 6 : event.number, reward.index, reward.gain)}</small>
            </button>
          }</For>
        </div>
        <For each={event.options}>{(reward, i) =>
          <div class="episode-actions" inert={chosen() !== i()}>
            <h2>{reward.note}</h2>
            <p>{discoveryEffect(reward)}{event.echo || event.memory ? ' · ' + (event.echo || event.memory) : ''}</p>
            <button type="button" class="primary-action" onClick={props.resume}>{msg.rare.continue}<ResultIcon name="next" /></button>
          </div>
        }</For>
      </div>
    </section>
  );
}
