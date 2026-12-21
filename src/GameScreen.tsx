import { msg } from './locales/index.ts';
import type { Difficulty } from './game/types';
import type { Progress } from './game/progress';
import Awakening from './ui/Awakening';
import NovaResult from './ui/NovaResult';
import EpisodeGoal from './ui/EpisodeGoal';
import Discovery from './ui/Discovery';
import { createSignal, lazy, Show, Switch, Match } from 'solid-js';
import { createGame } from './game/createGame';
import { debugEnabled, readPreview } from './game/preview';
import TopBar from './ui/TopBar';
import Transitions from './ui/Transitions';
import PlanetSelection from './ui/PlanetSelection';
import Evolution from './ui/Evolution';
import EpisodeSummary from './ui/EpisodeSummary';
import EvolutionFailure from './ui/EvolutionFailure';
import VoyageResult from './ui/VoyageResult';
import './style.css';

const SocialDevelopment = lazy(() => import('./ui/SocialDevelopment'));
const Foundation = lazy(() => import('./ui/Foundation'));
const Civilization = lazy(() => import('./Civilization'));

const params = new URLSearchParams(location.search);
export const preview = readPreview(params);
export const introText = msg.prologue;

export function GameScreen(props: {
  difficulty?: Difficulty;
  saved?: Progress;
  searching: boolean;
  search: (next: () => void) => void;
}) {
  const game = createGame(preview, props.saved, props.difficulty);
  const [discovery, setDiscovery] = createSignal<ReturnType<typeof game.rare>>();
  const finished = () => game.screen() === 'flight' || game.screen() === 'stranded';
  return (
    <main class="game-shell" inert={props.searching || !!game.motion.pending()} classList={{ departing: props.searching }}>
      <Transitions game={game} />
      <Show when={!game.rupture()}>
        <div inert={!!game.scene()}>
          <TopBar game={game} debug={debugEnabled(params)} previewEpisode={preview.episode} />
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
            <Match when={discovery() ?? game.rare()} keyed>
              {event => <Discovery game={game} event={event}
                choose={i => { setDiscovery(event); game.acceptDiscovery(i); }}
                resume={() => setDiscovery(undefined)} />}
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
            <Match when={game.screen() === 'civilization' && game.fate()}>
              <Foundation game={game} final />
            </Match>
            <Match when={game.screen() === 'civilization'}>
              <Civilization game={game}
                heritage={game.heritage()}
                world={game.planet()}
                biology={game.biology()}
                chemistry={game.decisions()}
                stats={game.stats()}
                paused={!!game.panel()}
                spendTime={game.spendCivilizationTime}
                end={game.finishCivilization}
              />
            </Match>
            <Match when={finished()}>
              <VoyageResult game={game} />
            </Match>
          </Switch>
        </div>
      </Show>
    </main>
  );
}
