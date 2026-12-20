import Neighbours from './Neighbours';
import { msg, formatText } from '../locales/index.ts';
import { createMemo, createSignal, For, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { foundationBonuses, foundationGoal, resources, treaties } from '../game/foundation';
import { settlementPlan } from '../game/settlements';
import { legacyEnding, cityDuration } from '../game/civilizationLegacy';
import { projects, routes } from '../game/horizons';
import { domains } from '../society';
import Planet from '../Planet';
import Specimen from '../Specimen';
import { ChapterSummary } from './EpisodeSummary';
import DecisionControls from './DecisionControls';
import { ObservationTabs } from './Feedback';
import GamePanels from './GamePanels';
import { SceneView, SceneDetails } from './SceneView';
import Settlement from './Settlement';
import StoryPanel from './StoryPanel';

const icons = [
  'M6 0h4v3h3v2H3V3h3zM2 6h12v7h-2v2H4v-2H2zM5 8v2h6V8z',
  'M1 4l4-4 3 3 2-1 4 4-4 4-3-3-6 7-1-2 5-7z',
  'M1 3h9V0l5 4-5 4V5H1zM15 11H6V8l-5 4 5 4v-3h9z',
  'M0 3h3V1h4v2h2V1h4v2h3v5h-2v2h-2v2h-2v2H6v-2H4v-2H2V8H0z',
];
const descriptions = [
  msg.settlementView.description.food,
  msg.settlementView.description.craft,
  msg.settlementView.description.trade,
  msg.settlementView.description.trust,
];
const phases = [msg.settlementView.phases.craft, msg.settlementView.phases.routes, msg.settlementView.phases.city, msg.settlementView.phases.alliance];

export default function Foundation({ game: g }: { game: Game }) {
  const state = () => g.foundation()!;
  const steps = g.settlements();
  const index = () => state().choices.length;
  const step = () => steps[Math.min(index(), steps.length - 1)];
  const phase = () => Math.min(3, Math.floor(index() / 4));
  const options = createMemo(() => {
    if (index() >= steps.length) return [];
    return g.settlementOptions().map(turn => {
      if (index() !== steps.length - 1 || !turn.next.charter || turn.failure) return turn;
      return { ...turn, support: formatText(msg.settlementView.spaceTime, { count: Math.round(cityDuration(turn.next) * 1000) }) };
    });
  });
  const [view, setView] = createSignal(msg.tabs.settlements);
  const plan = settlementPlan(g.origin(), g.biology());
  const settlement = () => view() === msg.tabs.settlements;
  const planet = () => view() === msg.tabs.planet;
  const system = () => view() === msg.tabs.system;
  const people = () => view() === msg.tabs.inhabitants;
  return (
    <Show when={index() < steps.length || g.deathCause()} fallback={
      <ChapterSummary game={g} label={msg.settlementView.complete} title={msg.settlementView.title}
        description={g.last()?.note} artwork={<Settlement game={g} turns={index()} />}
        next={msg.settlementView.next} advance={g.beginCivilization}>
        <p>{formatText(msg.settlementView.basis, { treaty: treaties[state().choices.at(-1)!].toLowerCase() })}</p>
        <Show when={state().charter}>{pact => <>
          <p>{formatText(msg.settlementView.turn, { government: pact().name, count: Math.round(cityDuration(state()) * 1000) })}</p>
          <p>{msg.settlementView.endings}</p>
          <For each={routes.flat()}>{route =>
            <Show when={legacyEnding(state(), route)}>{ending =>
              <p>{projects[route].title} · «{ending().title}»</p>
            }</Show>
          }</For>
        </>}</Show>
        <For each={foundationBonuses(state())}>{(bonus, i) =>
          <Show when={bonus > 0}><p class="trait-effect"><b>+{bonus}</b> {domains[i()]}</p></Show>
        }</For>
      </ChapterSummary>
    }>
      <section class="play-screen awakening">
        <GamePanels turn={g.last()}>
          <section class="world-panel">
            <ObservationTabs tabs={[msg.tabs.system, msg.tabs.planet, msg.tabs.inhabitants, msg.tabs.settlements]} selected={view()} select={setView}
              source={step().danger ? msg.tabs.settlements : undefined} turn={g.last()} />
            <SceneView game={g} system={system()} planet={planet()} creature={people()}
              caption={[phases[phase()]]}>
              <Show when={system() || planet()}>
                <Planet world={g.planet()} life={g.surface()} decisions={g.decisions()} stats={g.stats()} era="biosphere"
                  star={system()} onHome={() => setView(msg.tabs.planet)} live />
              </Show>
              <Show when={people()}>
                <Specimen home={g.origin()} kind="creature" chemistry={g.decisions()} biology={g.biology()}
                  title={msg.settlementView.people} stage={10} phase={4} intellect={g.stats().intellect} />
              </Show>
              <Show when={settlement()}><Settlement game={g} turns={index()} danger={step().danger} /></Show>
            </SceneView>
            <SceneDetails life={g.surface()} event={settlement() && step().danger ? { title: step().title, story: step().story } : undefined} world={g.planet()} mode={view()} turn={g.last()} planet={planet()} system={system()}
              chemistry={g.decisions()} facts={settlement() ? [plan.place, plan.architecture] : undefined}
              mobileStory={settlement() && index() > 0 ? step().story : undefined}>
              {people() ? msg.settlementView.roles
                : index() === 0 && state().charter ? formatText(msg.settlementView.government, { government: state().charter!.name.toLowerCase() })
                : index() === 0 ? msg.settlementView.arrival : ''}
            </SceneDetails>
            <Show when={settlement() && g.heritage() && !g.heritage()?.isolated}>
              <Neighbours game={g} stage={10} mind={g.heritage()} />
            </Show>
          </section>
          <StoryPanel title={step().title} prompts={steps} question={step().question}>
            <p class="stage-copy">{step().story}</p>
            <Show when={index() === steps.length - 1 && state().charter}>
              <p class="world-risk">{msg.settlementView.impact}</p>
            </Show>
          </StoryPanel>
          <DecisionControls game={g} options={options()} scores={state().scores} labels={resources}
            descriptions={descriptions} icons={icons} target={foundationGoal} apply={g.applySettlement} />
        </GamePanels>
      </section>
    </Show>
  );
}
