import { ScienceText } from './Glossary';
import { identity } from '../game/culture';
import Neighbours from './Neighbours';
import Lineage from './Lineage';
import { msg } from '../locales/index.ts';
import { createSignal, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { charter, homes, leaders, shares, socialGoal, socialPhases, succession, traits, values, ways } from '../game/community';
import { relations } from '../game/mind';
import Planet from '../Planet';
import { ChapterSummary } from './EpisodeSummary';
import DecisionControls from './DecisionControls';
import { ObservationTabs } from './Feedback';
import GamePanels from './GamePanels';
import { SceneView, SceneDetails } from './SceneView';
import Settlement from './Settlement';
import Community from './Community';
import StoryPanel from './StoryPanel';

const icons = [
  'M1 3h4v4H1zM11 3h4v4h-4zM6 1h4v4H6zM0 9h5v5H0zM11 9h5v5h-5zM6 7h4v8H6z',
  'M0 1l7 4v4L2 7zM16 1L9 5v4l5-2zM5 10h6l-3 6z',
  'M7 0h2v2h5v2H9v9h4v2H3v-2h4V4H2V2h5zM3 5l3 5H0zM13 5l3 5h-6z',
  'M1 6h3V3h3V1h2v2h3v3h3v9h-5V9H6v6H1z',
];
const descriptions = [
  msg.communityView.description.cohesion,
  msg.communityView.description.freedom,
  msg.communityView.description.order,
  msg.communityView.description.welfare,
];

export default function SocialDevelopment({ game: g }: { game: Game }) {
  const state = () => g.community()!;
  const mind = g.heritage()!;
  const characteristics = identity(mind);
  const choices = () => state().choices;
  const index = () => choices().length;
  const step = () => g.meetings()[Math.min(index(), g.meetings().length - 1)];
  const protection = () => {
    const p = step().protection;
    if (!p || choices()[p.turn] !== p.choice) return;
    return p.answer === undefined ? p.note : step().options[p.answer][0] + ' · ' + p.note;
  };
  const complete = () => index() === g.meetings().length;
  const pact = () => charter(state(), mind);
  const options = g.communityOptions;
  const [view, setView] = createSignal(msg.tabs.society);
  const system = () => view() === msg.tabs.system;
  const planet = () => view() === msg.tabs.planet;
  const people = () => view() === msg.tabs.society;
  const facts = () => {
    const c = choices();
    if (index() > 12) return [homes[c[11]], stepOfPower(c[12])];
    if (index() > 7) return [ways[c[0]], succession[c[7]]];
    if (index() > 4) return [ways[c[0]], leaders[c[4]]];
    if (shares[c[2]]) return [ways[c[0]], shares[c[2]]];
    return index() ? [ways[c[0]]] : [msg.communityView.firstGroup];
  };
  function stepOfPower(n: number) {
    return [msg.communityView.ruler, msg.communityView.council, msg.communityView.selfRule, msg.communityView.customs][n];
  }
  return (
    <Show when={!complete() || g.deathCause()} fallback={
      <ChapterSummary game={g} label={msg.communityView.complete} title={msg.communityView.title}
        description={g.last()?.note} artwork={<Community victory={5} game={g} mind={mind} social={choices()} />}
        next={msg.communityView.next} advance={g.beginFoundation}>
        <p>{characteristics.join(' · ')}</p>
        <p>{ways[pact().way]} · {homes[pact().home]}</p>
        <p>{msg.communityView.government} {pact().name.toLowerCase()}</p>
        <p>{msg.communityView.value} {values[pact().value].toLowerCase()}</p>
        <Show when={shares[choices()[2]]}>{share => <p>{share()}</p>}</Show>
        <p>{relations(mind)}</p>
      </ChapterSummary>
    }>
      <section class="play-screen awakening">
        <GamePanels turn={g.last()}>
          <section class="world-panel">
            <ObservationTabs tabs={[msg.tabs.system,msg.tabs.planet,msg.tabs.society]} subject={msg.tabs.society} selected={view()} select={setView}
              obscured={!!g.scene()} source={step().danger ? msg.tabs.society : undefined} turn={g.last()} />
            <SceneView game={g} system={system()} planet={planet()}
              caption={characteristics.length ? characteristics : [socialPhases[Math.floor(index() / 4)]]}>
              <Show when={!people()}>
                <Planet world={g.planet()} life={g.surface()} decisions={g.decisions()} stats={g.stats()} era="biosphere"
                  star={system()} onHome={() => setView(msg.tabs.planet)} live />
              </Show>
              <Show when={people()}>
                <Show when={mind.habitat || index() < 12} fallback={<Settlement game={g} turns={0} danger={step().danger} />}>
                  <Community game={g} mind={mind} social={choices()} meetingScene={step().meetingScene} scarcity={step().danger === msg.hazards.hunger}
                    predator={step().danger === msg.community.predator.danger} />
                </Show>
              </Show>
            </SceneView>
            <SceneDetails life={g.surface()} event={people() && step().danger ? { title: step().title, story: step().story } : undefined} world={g.planet()} mode={view()} turn={g.last()} planet={planet()} system={system()}
              chemistry={g.decisions()} facts={people() ? facts() : undefined}
              mobileStory={people() ? step().story : undefined}>
              {index() === 0 ? msg.communityView.intro : ''}
            </SceneDetails>
            <Show when={people()}>
              <Show when={!mind.isolated}>
                <Neighbours game={g} stage={10} mind={mind} />
              </Show>
              <Show when={g.lineage().length}>
                <Lineage game={g} />
              </Show>
            </Show>
          </section>
          <StoryPanel legacy={step().legacy} title={step().title} prompts={g.meetings()} question={step().question}>
            <p class="stage-copy"><ScienceText text={step().story} /></p>
            <Show when={protection()}>{help => <p class="world-risk">{help()}</p>}</Show>
          </StoryPanel>
          <DecisionControls game={g} remaining={g.meetings().length - index()} episode={5} step={step()} options={options()} scores={state().scores} labels={traits}
            descriptions={descriptions} icons={icons} target={socialGoal} apply={g.applyCommunity} />
        </GamePanels>
      </section>
    </Show>
  );
}
