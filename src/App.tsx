import type { Difficulty } from './game/types';
import { readProgress } from './game/progress';
import Awakening from './ui/Awakening';
import NovaResult from './ui/NovaResult';
import EpisodeGoal from './ui/EpisodeGoal';
import Prologue from './ui/Prologue';
import { createSignal, lazy, Show, Switch, Match } from 'solid-js';
import { createGame } from './game/createGame';
import { readPreview, type Preview } from './game/preview';
import TopBar from './ui/TopBar';
import Transitions from './ui/Transitions';
import PlanetSelection from './ui/PlanetSelection';
import Evolution from './ui/Evolution';
import EpisodeSummary from './ui/EpisodeSummary';
import EvolutionFailure from './ui/EvolutionFailure';
import VoyageResult from './ui/VoyageResult';

const Civilization = lazy(() => import('./Civilization'));

export default function App() {
  const preview = readPreview(new URLSearchParams(location.search));
  const { episode } = preview;
  const saved = episode ? undefined : readProgress();
  const [start, setStart] = createSignal<Difficulty | 'resume' | undefined>(episode ? 'normal' : undefined);
  const [searching, setSearching] = createSignal(false);
  let findSystem: (() => void) | undefined;
  function search(next: () => void) {
    if (searching()) return;
    findSystem = next;
    setSearching(true);
  }
  function arrive(difficulty?: Difficulty) {
    findSystem?.();
    findSystem = undefined;
    if (difficulty) setStart(difficulty);
    setSearching(false);
  }
  return (
    <>
      <Prologue
        resume={saved && (() => setStart('resume'))}
        started={!!start()}
        searching={searching()}
        onArrival={arrive}
      />
      <Show when={start()} keyed>
        {mode => <GameScreen
          saved={mode === 'resume' ? saved : undefined}
          difficulty={mode === 'resume' ? undefined : mode}
          preview={preview}
          searching={searching()}
          search={search}
        />}
      </Show>
    </>
  );
}

function GameScreen(props: {
  difficulty?: Difficulty;
  saved?: ReturnType<typeof readProgress>;
  preview: Preview;
  searching: boolean;
  search: (next: () => void) => void;
}) {
  const game = createGame(props.preview, props.saved, props.difficulty);
  const finished = () => game.screen() === 'flight' || game.screen() === 'stranded';
  return (
    <main class="game-shell" inert={props.searching || !!game.motion.pending()} classList={{ departing: props.searching }}>
      <Transitions game={game} />
      <Show when={!game.rupture()}>
        <div inert={!!game.scene()}>
          <TopBar game={game} testing={!!props.preview.episode} />
          <Show when={game.saveError()}><p role="alert">Браузер не смог сохранить историю.</p></Show>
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
            <Match when={game.screen() === 'game'}>
              <Evolution game={game} />
            </Match>
            <Match when={game.screen() === 'legacy' || game.screen() === 'organism' || game.screen() === 'ending'}>
              <EpisodeSummary game={game} />
            </Match>
            <Match when={game.screen() === 'mind'}>
              <Awakening game={game} />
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
