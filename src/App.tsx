import NovaResult from './ui/NovaResult';
import EpisodeGoal from './ui/EpisodeGoal';
import Prologue from './ui/Prologue';
import { createSignal, Show, Switch, Match } from 'solid-js';
import { createGame } from './game/createGame';
import Civilization from './Civilization';
import TopBar from './ui/TopBar';
import Transitions from './ui/Transitions';
import PlanetSelection from './ui/PlanetSelection';
import Evolution from './ui/Evolution';
import EpisodeSummary from './ui/EpisodeSummary';
import EvolutionFailure from './ui/EvolutionFailure';
import VoyageResult from './ui/VoyageResult';

export default function App() {
  const [started, setStarted] = createSignal(false);
  return (
    <Show when={started()} fallback={<Prologue onStart={() => setStarted(true)} />}>
      <GameScreen />
    </Show>
  );
}

function GameScreen() {
  const game = createGame();
  const finished = () => game.screen() === 'flight' || game.screen() === 'stranded';
  return (
    <main class="game-shell">
      <Transitions game={game} />
      <Show when={!game.rupture()}>
        <div inert={!!game.scene()}>
          <TopBar game={game} />
          <Switch>
            <Match when={game.selecting()}>
              <PlanetSelection game={game} />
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
            <Match when={game.screen() === 'legacy' || game.screen() === 'ending'}>
              <EpisodeSummary game={game} />
            </Match>
            <Match when={game.screen() === 'civilization'}>
              <Civilization
                world={game.planet()}
                biology={game.biology()}
                chemistry={game.decisions()}
                stats={game.stats()}
                paused={!!game.panel()}
                log={game.log}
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
