import { aftermath, climate } from '../game/livingWorlds';
import { legacyNote } from '../game/formLegacy';
import { faculties } from '../game/mind';
import { traits } from '../game/community';
import { resources } from '../game/foundation';
import { domains } from '../society';
import { endingScience } from '../game/endingScience';
import { ambition } from '../game/civilizations';
import { identity } from '../game/culture';
import { closingMemory, futureEpilogue } from '../game/tradition';
import Community from './Community';
import { formatText, msg } from '../locales/index.ts';
import { legacyEnding } from '../game/civilizationLegacy';
import { digitalScene } from '../render/digital';
import { endings, governments } from '../game/paths';
import { formatAge } from '../presentation';
import { planetNames } from '../game/indicators';
import { creatureForm, speciesName } from '../morphology';
import { projects } from '../game/horizons';
import ResultActions, { ResultNote } from './ResultActions';
import ShareResult from './ShareResult';
import { projectDefeat } from '../game/defeat';
import Aftermath from './Aftermath';
import Skyline from '../Skyline';
import type { Game } from '../game/createGame';
import Chronicle from './Chronicle';
import Finale, { finaleReel } from './Finale';
import EndingFilm from './EndingFilm';
import ReplayEpisode from './ReplayEpisode';
import ResultIcon from './ResultIcon';
import { createSignal, For, Show } from 'solid-js';
import { SummaryLayout } from './EpisodeSummary';

export default function VoyageResult(props: { game: Game }) {
  const { planet, screen, history } = props.game;

  const g = props.game;
  const fate = g.fate();
  const destiny = fate && ambition(fate);
  let artwork!: HTMLCanvasElement;
  const turns =
    g.decisions().length + g.biologyChoices().length + (g.heritage()?.choices.length ?? 0) + (g.community()?.choices.length ?? 0) + (g.foundation()?.choices.length ?? 0) + g.civilTurns();
  const [opened, setOpened] = createSignal(false);
  let statistics!: HTMLDialogElement;
  const species = () => speciesName(creatureForm(g.origin(), g.biology()));
  const elapsed = () => formatAge(g.age() - g.origin().initialAge);
  const Statistics = () => (
    <>
      <dl class="voyage-stats" aria-label={msg.voyageResult.statistics}>
        <div>
          <dt>{msg.voyageResult.home}</dt>
          <dd>{g.names().planet} · {planetNames[g.origin().kind]} · {msg.living.climates[climate(g.origin())]}</dd>
        </div>
        <div>
          <dt>{msg.voyageResult.form}</dt>
          <dd>{g.names().species} · {species()}</dd>
        </div>
        <Show when={g.screen() === 'flight' && g.heritage()?.formLegacy}>{origin => {
          const last = fate?.formLegacy ?? g.city()?.society.formLegacy;
          const state = { formLegacy: { id: origin().id } };
          const effects = [
            legacyNote(state, g.heritage()!, 4, faculties),
            legacyNote(state, g.community() ?? {}, 5, traits),
            legacyNote(state, g.foundation() ?? {}, 6, resources),
            legacyNote(state, { formLegacy: last }, fate ? 7 : 'city', fate ? resources : domains),
          ];
          return <div><dt>{msg.formLegacy.title}</dt><dd>
            <For each={effects}>{(line, i) => line && <div>{i() + 4} · {line}</div>}</For>
          </dd></div>;
        }}</Show>
        <Show when={g.foundation()?.charter}>{pact =>
          <div><dt>{msg.voyageResult.society}</dt><dd>{pact().name}</dd></div>
        }</Show>
        <Show when={g.heritage()?.habitat}>
          <div><dt>{msg.culture.identity}</dt><dd>{identity(g.heritage()!).join(' · ')}</dd></div>
        </Show>
        <Show when={!fate} fallback={<div><dt>{msg.culture.way}</dt><dd>{fate && msg.culture.ways[fate.path].name}</dd></div>}>
        <div>
          <dt>{msg.voyageResult.government}</dt>
          <dd>{g.course() ? governments[g.course()!] : '—'}</dd>
        </div>
        </Show>
        <div>
          <dt>{msg.voyageResult.elapsed}</dt>
          <dd>{elapsed()}</dd>
        </div>
        <div>
          <dt>{msg.voyageResult.turns}</dt>
          <dd>{turns}</dd>
        </div>
      </dl>
      <Show when={screen() === "flight" && aftermath(history())}>{text => <p>{text()}</p>}</Show>
      <Show when={screen() === 'flight'}>
        <p><strong>{msg.scienceVII.title}</strong> · {endingScience(route, destiny, alternate, future)}</p>
      </Show>
      <ResultNote game={g} />
    </>
  );
  if (screen() === 'stranded') {
    return (
      <section class="failure-screen voyage">
        <div class="eyebrow">{msg.voyageResult.complete}</div>
        <h1>{fate ? msg.culture.failed : msg.voyageResult.failed}<span>.</span></h1>
        <p>{history().at(-1)?.text} {g.last()?.advice}</p>
        <Show
          when={props.game.lostCity()}
          keyed
          fallback={fate ? <Community game={g} mind={g.heritage()!} social={g.community()?.choices} path={fate.path} final scarcity /> : <Finale game={g} scene={g.horizon()} />}
        >
          {(lost) => {
            const scene = projectDefeat(lost);
            return scene ? <Aftermath game={g} scene={scene} /> : (
              <Skyline
                government={g.foundation()?.charter?.kind}
                rocket={lost.society.horizon === 'flight'}
                final
                biology={props.game.biology()}
                world={planet()}
                incident={lost.incident}
                levels={lost.society.levels}
                path={lost.society.path}
              />
            );
          }}
        </Show>
        <Statistics />
        <ResultActions game={g} hideNote />
      </section>
    );
  }

  const future = g.future();
  const alternate = g.alternate();
  const variant = future ? msg.futures[future] : destiny ? msg.culture.destinies[destiny] : alternate ? msg.alternate[alternate] : legacyEnding(g.foundation(), g.horizon());
  const route = g.horizon();
  // The journal also contains the species' origins. Lead with the actual ending here.
  function description() {
    if (alternate) return msg.alternate[alternate].text;
    if (route === 'digital') {
      const scene = digitalScene(g.planet(), g.biology());
      const copy = msg.digitalStories;
      if (scene === 'dialogue') return variant ? copy.memoryDialogue : copy.dialogue;
      if (scene === 'tree') return variant?.text ?? copy.tree;
      return variant ? copy.memoryNetwork : projects.digital.ending;
    }
    return variant?.text ?? (route === 'flight' ? endings[g.course() ?? 'union'] : projects[route].ending);
  }
  const [shortFilm, setShortFilm] = createSignal(false);
  const [premiere, setPremiere] = createSignal(true);
  const [watching, setWatching] = createSignal(true);
  const title = variant?.title ?? projects[route].title;
  const ending = { game: g, future, destiny, scene: alternate ?? route, legacy: !alternate && !!variant };
  const reel = finaleReel(ending);
  return (
    <Show when={!watching()} fallback={
      <EndingFilm short={premiere()} passenger={premiere() && route === 'flight' && !alternate && !future && !destiny} game={g} reel={reel} title={title} finish={() => { setWatching(false); window.scrollTo(0, 0); }} />
    }>
      <SummaryLayout label={msg.voyageResult.congratulations} title={title}
        elapsed={elapsed()}
        description={future || alternate === 'lastOrder' ? <>
          <strong>{msg.voyageResult.playerSpecies} · {g.names().species} · {species()}</strong><br />
          {future ? futureEpilogue(future, history(), !!fate) : description()}
        </> : [formatText(destiny ? msg.culture.endingIntro : msg.naming[route], g.names()),
          closingMemory(history(), !!fate), description()].filter(Boolean).join(' ')}
        artwork={<Finale {...ending} onReady={(canvas) => (artwork = canvas)} />}>
        <dialog
          ref={statistics} onClose={() => setOpened(false)}
          class="final-log voyage-dialog"
          aria-labelledby="statistics-title"
          onClick={e => { if (e.target === statistics) statistics.close(); }}
        >
          <header>
            <h2 id="statistics-title">{msg.voyageResult.show}</h2>
            <button aria-label={msg.voyageResult.close} onClick={() => statistics.close()}>×</button>
          </header>
          <div class="journal-content">
            <Show when={opened()}><Chronicle game={g} title={title} reel={reel} statistics={Statistics} showingFilm={shortFilm()} film={() => setShortFilm(true)} />
              <Show when={shortFilm()}><EndingFilm short game={g} reel={reel} title={title} finish={() => setShortFilm(false)} /></Show></Show>
          </div>
        </dialog>
        <ResultActions game={g} hideNote share={
          <ShareResult
            ending={variant?.title} future={future} destiny={destiny} alternate={alternate}
            horizon={g.horizon()}
            elapsed={elapsed()}
            species={species()}
            artwork={() => artwork}
            creature={{
              home: g.planet(),
              chemistry: g.decisions(),
              biology: g.biology(),
              intellect: g.stats().intellect,
            }}
          />
        }>
          <details class="ending-more">
            <summary>{msg.voyageResult.more}</summary>
            <div class="result-actions">
              <button class="voyage-summary" aria-haspopup="dialog" onClick={() => { setOpened(true); statistics.showModal(); }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <path d="M1 8h3v7H1zM6 1h3v14H6zM11 5h3v10h-3z" />
                </svg>{msg.voyageResult.show}</button>
              <button class="voyage-summary" onClick={() => { setPremiere(false); setWatching(true); }}>
                <ResultIcon name="play" />{msg.cinema.replay}
              </button>
              <ReplayEpisode game={g} />
            </div>
          </details>
        </ResultActions>
      </SummaryLayout>
    </Show>
  );
}
