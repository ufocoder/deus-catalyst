import { GlossaryProvider, ScienceText } from './ui/Glossary';
import { msg } from './locales/index.ts';
import type { Difficulty } from './game/types';
import type { Progress } from './game/progress';
import Awakening from './ui/Awakening';
import NovaResult from './ui/NovaResult';
import EpisodeGoal from './ui/EpisodeGoal';
import Discovery from './ui/Discovery';
import Specimen from './Specimen';
import { createSignal, lazy, Show, Switch, Match } from 'solid-js';
import { createGame } from './game/createGame';
import type { Preview } from './game/preview';
import { AudioMood, createAudioMood } from './ui/audioMood';
import TopBar from './ui/TopBar';
import Transitions from './ui/Transitions';
import PlanetSelection from './ui/PlanetSelection';
import Evolution from './ui/Evolution';
import FinalCouncil from './ui/FinalCouncil';
import EpisodeSummary from './ui/EpisodeSummary';
import EvolutionFailure from './ui/EvolutionFailure';
import VoyageResult from './ui/VoyageResult';
import './style.css';

const SocialDevelopment = lazy(() => import('./ui/SocialDevelopment'));
const TraditionScene = lazy(() => import('./ui/TraditionScene'));
const EvolutionTrial = lazy(() => import('./ui/EvolutionTrial'));
const ColonyTrial = lazy(() => import('./ui/ColonyTrial'));
const JourneyTrial = lazy(() => import('./ui/JourneyTrial'));
const Foundation = lazy(() => import('./ui/Foundation'));
const Civilization = lazy(() => import('./Civilization'));

export const introText = msg.prologue;

export function GameScreen(props: {
  scenario?: Preview;
  prepare?: (game: ReturnType<typeof createGame>) => void;
  backToTests?: () => void;
  difficulty?: Difficulty;
  saved?: Progress;
  searching: boolean;
  search: (next: () => void) => void;
}) {
  const sound = createAudioMood();
  const game = createGame(props.scenario ?? {}, props.saved, props.difficulty, !!props.prepare);
  props.prepare?.(game);
  if (props.prepare) game.finishRehearsal();
  const [solved, setSolved] = createSignal<ReturnType<typeof game.trial>>();
  const [discovery, setDiscovery] = createSignal<ReturnType<typeof game.rare>>();
  const finished = () => game.screen() === 'flight' || game.screen() === 'stranded';
  return (
    <AudioMood.Provider value={sound}>
    <GlossaryProvider episode={game.startedEpisode()}>
    <main class="game-shell" inert={props.searching || !!game.motion.pending()} classList={{ departing: props.searching }}>
      <Transitions game={game} />
      <Show when={!game.rupture()}>
        <div inert={!!game.scene()}>
          <TopBar game={game} backToTests={props.backToTests} previewEpisode={props.scenario?.episode} />
          <Show when={game.saveError()}><p role="alert">{msg.gameScreen.saveError}</p></Show>
          <Switch>
            <Match when={game.selecting()}>
              <PlanetSelection game={game} onSearch={() => props.search(game.findSystem)} />
            </Match>
            <Match when={game.goal()} keyed>
              {(n) => <EpisodeGoal game={game} number={n} />}
            </Match>
            <Match when={game.screen() === 'nova'}>
              <NovaResult game={game} />
            </Match>
            <Match when={game.deathCause()}>
              <EvolutionFailure game={game} />
            </Match>
            <Match when={game.catastrophe()} keyed>{event =>
              <section class="legacy-screen first-cell discovery">
                <header class="cell-intro">
                  <div class="eyebrow">{msg.hazards.catastrophe}</div>
                  <h1>{msg.succession.title}</h1>
                  <p><ScienceText text={event.story} /></p>
                </header>
                <figure class="cell-portrait">
                  <Specimen {...game.appearanceFrame().specimen} biology={event.biology} solitary title={event.title} />
                </figure>
                <div class="cell-summary episode-actions">
                  <h2>{event.name} · {event.title}</h2>
                  <p>{msg.succession.carry}</p>
                  <button class="primary-action" onClick={game.followSurvivor}>{msg.succession.action}</button>
                </div>
              </section>
            }</Match>
            <Match when={solved() ?? game.trial()} keyed>
              {kind => {
                const Trial = kind === 'colony' ? ColonyTrial : kind === 'rescue' || kind === 'lesson' ? JourneyTrial : EvolutionTrial;
                return <Trial game={game} kind={kind}
                  solve={points => { setSolved(kind); return game.finishTrial(points); }}
                  resume={() => setSolved(undefined)} />;
              }}
            </Match>
            <Match when={discovery() ?? game.rare()} keyed>
              {event => <Discovery game={game} event={event}
                choose={i => { setDiscovery(event); game.acceptDiscovery(i); }}
                resume={() => setDiscovery(undefined)} />}
            </Match>
            <Match when={game.tradition()} keyed>
              {kind => <TraditionScene game={game} kind={kind} />}
            </Match>
            <Match when={game.screen() === 'game'}>
              <Evolution game={game} />
            </Match>
            <Match when={game.screen() === 'legacy' || game.screen() === 'organism' || game.screen() === 'ending'}>
              <EpisodeSummary game={game} />
            </Match>
            <Match when={game.screen() === 'mind'}>
              <Awakening game={game} />
            </Match>
            <Match when={game.screen() === 'community'}>
              <SocialDevelopment game={game} />
            </Match>
            <Match when={game.screen() === 'foundation'}>
              <Foundation game={game} />
            </Match>
            <Match when={game.finalCouncil()}>
              <FinalCouncil game={game} />
            </Match>
            <Match when={game.screen() === 'civilization' && game.fate()}>
              <Foundation game={game} final />
            </Match>
            <Match when={game.screen() === 'civilization'}>
              <Civilization game={game} />
            </Match>
            <Match when={finished()}>
              <VoyageResult game={game} />
            </Match>
          </Switch>
        </div>
      </Show>
    </main>
    </GlossaryProvider>
    </AudioMood.Provider>
  );
}
