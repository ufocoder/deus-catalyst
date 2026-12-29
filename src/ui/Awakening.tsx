import { ScienceText } from './Glossary';
import { foragingSkill } from '../game/learning';
import { observedHabitat } from '../game/observedHabitat';
import { culturalLessons, identity } from '../game/culture';
import { msg, formatText } from '../locales/index.ts';
import { firstContact } from '../game/mindPeriods';
import Neighbours from './Neighbours';
import { ChapterSummary } from './EpisodeSummary';
import { mindMode } from '../game/observation';
import DecisionControls from './DecisionControls';
import { cognition, creatureText, groupText } from './sceneText';
import { ObservationTabs } from './Feedback';
import GamePanels from './GamePanels';
import { createMemo, createSignal, Show } from 'solid-js';
import { mindOptions } from '../game/scoreRecovery';
import { faculties, lessons, paths, relations, target } from '../game/mind';
import type { Game } from '../game/createGame';
import Planet, { createWeather } from '../Planet';
import Specimen from '../Specimen';
import { SceneView, SceneDetails } from './SceneView';
import StoryPanel from './StoryPanel';
import Community from './Community';
import './awakening.css';

export default function Awakening({ game: g }: { game: Game }) {
  const initial = g.mind() ?? g.initialMind();
  const mind = () => g.mind() ?? initial;
  const icons = ['M7 0h2v3H7zM3 5h10v6H3zM6 12h4v3H6z','M1 2h14v9H8l-4 4v-4H1z','M3 2h3v4H3zM10 2h3v4h-3zM1 8h14v5H1z','M1 2h6v12H1zM9 2h6v12H9z'];
  const path = mind().path;
  const expanded = !!mind().expanded;
  const original = g.mindCurriculum(mind());
  const steps = createMemo(() => culturalLessons(original, mind()));
  const contactStart = expanded ? firstContact : 3;
  const index = () => mind().choices.length;
  const skill = () => {
    const key = expanded && mind().habitat ? foragingSkill(mind().choices) : undefined;
    return key && msg.mindLife[key];
  };
  const finished = () => index() === steps().length;
  const step = () => steps()[Math.min(index(), steps().length - 1)];
  const weather = createWeather(() => {
    const event = step().event;
    return event === 'freeze' || event === 'flood' ? event : 'clear';
  });
  const source = () => step().event ? msg.tabs.planet : step().scarcity ? msg.tabs.group : undefined;
  const [view, setView] = createSignal<string>(source() ?? mindMode(index(), step().scarcity));
  const options = createMemo(() => mindOptions(mind(), steps(), mind().expanded ? g.rewardWindow(4, mind().choices.length) : Infinity));
  const views = [msg.tabs.system, msg.tabs.planet, msg.tabs.creature, msg.tabs.group];
  function applyChoice(i: number) {
    const turn = options()[i];
    if (turn) g.applyMind({ state: mind(), step: step(), turn, length: steps().length });
  }
  return (
    <Show
      when={!finished()}
      fallback={
        <ChapterSummary game={g} label={msg.awakening.completed} title={msg.awakening.firstGroup}
          description={<>{msg.awakening.summary} {relations(mind())}</>}
          artwork={<Community victory={4} game={g} mind={mind()} />}
          next={msg.awakening.next} advance={() => g.beginCommunity(mind())}>
          <p>{identity(mind()).join(' · ') || paths[path][0]}</p>
          <Show when={skill()}><p>{skill()}</p></Show>
          <p>{msg.awakening.sharedLanguage}</p>
        </ChapterSummary>
      }
    >
      <section class="play-screen awakening" data-chapter="4">
        <GamePanels turn={g.last()}>
          <section class="world-panel">
            <ObservationTabs tabs={views} sound={step().event === 'flood' || step().event === 'current' ? 'flood' : step().event === 'visitors' ? 'contact' : undefined}
              subject={mindMode(index(), step().scarcity)} selected={view()} select={setView} source={source()} turn={g.last()}
            />
            <SceneView
              game={g}
              planet={view() === msg.tabs.planet}
              creature={view() === msg.tabs.creature}
              system={view() === msg.tabs.system}
              caption={view() === msg.tabs.group ? [identity(mind())[0] ?? paths[path][0], formatText(msg.awakening.advantage, { skill: faculties[paths[path][5]].toLowerCase() })]
                : undefined}
            >
              <Show when={view() === msg.tabs.planet || view() === msg.tabs.system}>
                <Planet
                  world={g.planet()} life={g.surface()}
                  decisions={g.decisions()}
                  stats={g.stats()}
                  mindEvent={view() === source() ? step().event : undefined}
                  weather={weather()}
                  era={step().event === 'freeze' ? 'ice' : 'biosphere'}
                  onHome={() => setView(msg.tabs.planet)} star={view() === msg.tabs.system}
                  live
                />
              </Show>
              <Show when={view() === msg.tabs.creature}>
                <Specimen
                  home={g.origin()}
                  kind="creature"
                  wildlife={observedHabitat(g, 10, step().event ?? (step().scarcity ? 'hunger' : undefined), mind())}
                  solitary
                  title={paths[path][0]}
                  chemistry={g.decisions()}
                  biology={g.biology()}
                  stage={10}
                  phase={4}
                  intellect={g.stats().intellect}
                />
              </Show>
              <Show when={view() === msg.tabs.group}>
                <Community game={g} mind={mind()} scarcity={step().scarcity} />
              </Show>
            </SceneView>
            <SceneDetails life={g.surface()} event={view() === source() ? step() : undefined}
              world={g.planet()}
              mode={view()}
              sceneStory={!source() && mindMode(index()) === view() ? step().story : undefined}
              infoTitle={view() === msg.tabs.group ? msg.sceneView.aboutGroup : msg.sceneView.aboutCreature}
              turn={g.last()}
              planet={view() === msg.tabs.planet}
              system={view() === msg.tabs.system}
              chemistry={g.decisions()}
            >
              {view() === msg.tabs.creature
                ? creatureText(g.origin(), g.biology()) + ' ' + cognition[path]
                : [groupText(mind()), skill()].filter(Boolean).join(' ')}
            </SceneDetails>
            <Show when={!mind().isolated && view() === msg.tabs.creature}>
              <Neighbours game={g} stage={10} mind={mind()} />
            </Show>
            <Show when={!mind().isolated && view() === msg.tabs.group &&
              (index() === contactStart || index() === contactStart + 1)}>
              <Neighbours game={g} stage={10} mind={mind()} contact={index() - contactStart} />
            </Show>
          </section>
          <StoryPanel title={step().title} legacy={step().legacy?.note} prompts={steps()} question={step().question}>
            <p class="stage-copy"><ScienceText text={step().story} /></p>
          </StoryPanel>
          <DecisionControls game={g} remaining={steps().length - index()} episode={4} step={step()} options={options()} scores={mind().scores} labels={faculties}
            descriptions={lessons} icons={icons} target={target} apply={applyChoice} />
        </GamePanels>
      </section>
    </Show>
  );
}
