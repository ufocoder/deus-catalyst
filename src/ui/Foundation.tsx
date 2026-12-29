import { ScienceText } from './Glossary';
import { practiceHints, practiceStatus } from '../game/practices';
import Community from './Community';
import { identity } from '../game/culture';
import { livingWay, ambition, approaches, civilizationStory } from '../game/civilizations';
import Neighbours from './Neighbours';
import { msg, formatText } from '../locales/index.ts';
import { createSignal, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { foundationGoal, foundationStory, resources, treaties } from '../game/foundation';
import { creatureForm } from '../morphology';
import { settlementPlan } from '../game/settlements';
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

export default function Foundation({ game: g, final }: { game: Game; final?: boolean }) {
  const state = () => final ? g.fate()! : g.foundation()!;
  const steps = final ? g.finalStory : g.settlements;
  const path = () => livingWay(g.foundation());
  const organic = () => g.heritage()?.habitat && g.foundation()?.way !== 'engineer';
  const matter = () => final && g.fate()?.choices.length ? msg.culture.destinies[ambition(g.fate()!)].label : undefined;
  const landscape = (victory = false) => <Community victory={victory ? 6 : undefined} game={g} mind={g.heritage()!} social={g.community()?.choices}
    development={index()} path={path()} final={final} />;
  const index = () => state().choices.length;
  const step = () => practiceHints(steps()[Math.min(index(), steps().length - 1)], state().practice);
  const protection = () => {
    const help = step().protection;
    return help && state().choices[help.turn] === help.choice ? help.note : undefined;
  };
  const phase = () => Math.min(3, Math.floor(index() / 4));
  const options = () => final ? g.finalOptions() : g.settlementOptions();
  const [view, setView] = createSignal(msg.tabs.settlements);
  const plan = settlementPlan(g.origin(), g.biology());
  // The second choice replaces the entire settlement script. Include every
  // possible route once, keeping a single copy of their shared questions.
  function settlementPrompts() {
    const mind = g.heritage()!;
    const initial = g.foundation()!;
    const base = foundationStory(plan.medium, mind, initial.charter, creatureForm(g.origin(), g.biology()));
    if (!mind.habitat) return base;
    const routes = approaches.flatMap((ways, family) => ways.flatMap(way =>
      civilizationStory(base, mind, { ...initial, way, choices: [family] })));
    return [...new Map(routes.map(step => [
      [step.title, step.story, step.question, step.protection?.note].join('\n'), step,
    ])).values()];
  }
  const settlementQuestions = final ? undefined : settlementPrompts();
  const prompts = () => (settlementQuestions ?? steps()).map(({ title, story, question, protection }) =>
    ({ title, story, question, legacy: protection }));
  const settlement = () => view() === msg.tabs.settlements;
  const planet = () => view() === msg.tabs.planet;
  const system = () => view() === msg.tabs.system;
  const people = () => view() === msg.tabs.inhabitants;
  return (
    <Show when={final || index() < steps().length || g.deathCause()} fallback={
      <ChapterSummary game={g} label={msg.settlementView.complete} title={msg.settlementView.title}
        description={formatText(path() ? msg.culture.pathSummary : msg.naming.founding, g.names()) + ' ' + (g.last()?.note ?? '')} artwork={path() ? landscape(true) : <Settlement victory game={g} turns={index()} />}
        next={msg.settlementView.next} advance={g.beginCivilization}>
        <Show when={g.foundation()?.way}>{way => <p>{msg.culture.ways[way()].name}</p>}</Show>
        <p>{formatText(msg.settlementView.basis, { treaty: treaties[state().choices.at(-1)!].toLowerCase() })}</p>
        <Show when={practiceStatus(state().practice)}>{status => <p>{status()}</p>}</Show>
        <Show when={state().charter}>{pact =>
          <p>{formatText(msg.settlementView.government, { government: pact().name.toLowerCase() })}</p>
        }</Show>
      </ChapterSummary>
    }>
      <section class="play-screen awakening" data-chapter={final ? 7 : 6}>
        <GamePanels turn={g.last()}>
          <section class="world-panel">
            <ObservationTabs tabs={[msg.tabs.system, msg.tabs.planet, msg.tabs.inhabitants, msg.tabs.settlements]} subject={msg.tabs.settlements} selected={view()} select={setView}
              obscured={!!g.scene()} source={step().danger ? msg.tabs.settlements : undefined} turn={g.last()} />
            <SceneView game={g} system={system()} planet={planet()} creature={people()}
              caption={organic() ? [path() ? msg.culture.ways[path()!].name : msg.culture.choice, (final ? msg.culture.finalChapters : msg.culture.pathChapters)[phase()]] : [g.names().settlement, phases[phase()]]}>
              <Show when={system() || planet()}>
                <Planet world={g.planet()} life={g.surface()} decisions={g.decisions()} stats={g.stats()} era="biosphere"
                  star={system()} onHome={() => setView(msg.tabs.planet)} live />
              </Show>
              <Show when={people()}>
                <Specimen home={g.origin()} kind="creature" chemistry={g.decisions()} biology={g.biology()}
                  title={msg.settlementView.people} stage={10} phase={4} intellect={g.stats().intellect} />
              </Show>
              <Show when={settlement()}><Show when={organic()} fallback={<Settlement game={g} turns={index()} danger={step().danger} />}>{landscape()}</Show></Show>
            </SceneView>
            <SceneDetails life={g.surface()} event={settlement() && step().danger ? { title: step().title, story: step().story } : undefined} world={g.planet()} mode={view()} turn={g.last()} planet={planet()} system={system()}
              chemistry={g.decisions()} facts={settlement() ? organic() ? identity(g.heritage()!) : [plan.place, plan.architecture] : undefined}
              mobileStory={settlement() && (organic() || index() > 0) ? step().story : undefined}>
              {matter() && settlement() ? matter() : people() ? msg.settlementView.roles
                : index() === 0 && state().charter ? formatText(msg.settlementView.government, { government: state().charter!.name.toLowerCase() })
                : index() === 0 ? msg.settlementView.arrival : ''}
            </SceneDetails>
            <Show when={people() && g.heritage() && (!g.heritage()?.isolated || g.rediscovery())}>
              <Neighbours game={g} stage={10} mind={g.heritage()} />
            </Show>
          </section>
          <StoryPanel legacy={protection()} title={step().title} prompts={prompts()} question={step().question}>
            <p class="stage-copy"><ScienceText text={step().story} /></p>
            <Show when={practiceStatus(state().practice)}>{text => <p class="practice-status">{text()}</p>}</Show>
          </StoryPanel>
          <DecisionControls game={g} remaining={steps().length - index()} episode={6} step={step()} options={options()} scores={state().scores} labels={resources}
            descriptions={descriptions} icons={icons} target={foundationGoal} apply={final ? g.applyFate : g.applySettlement} />
        </GamePanels>
      </section>
    </Show>
  );
}
