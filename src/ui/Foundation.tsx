import { createMemo, createSignal, For, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { foundationBonuses, foundationGoal, resources, settle, treaties } from '../game/foundation';
import { settlementPlan } from '../game/settlements';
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
  'Запасы кормят семьи во время неурожая и позволяют строить новые кварталы.',
  'Мастера создают инструменты и учат других. Их открытия станут основой науки.',
  'Торговые пути связывают поселения. Позже по ним пройдут линии связи.',
  'Доверие помогает делить запасы и разрешать споры. От него зависит единство будущих городов.',
];
const phases = ['Первые мастерские', 'Дальние пути', 'Рождение города', 'Союз поселений'];

export default function Foundation({ game: g }: { game: Game }) {
  const state = () => g.foundation()!;
  const steps = g.settlements();
  const index = () => state().choices.length;
  const step = () => steps[Math.min(index(), steps.length - 1)];
  const phase = () => Math.min(3, Math.floor(index() / 4));
  const options = createMemo(() => index() < steps.length ? [0, 1, 2, 3].map(i => settle(state(), steps, i)) : []);
  const [view, setView] = createSignal('Поселения');
  const plan = settlementPlan(g.origin(), g.biology());
  const settlement = () => view() === 'Поселения';
  const planet = () => view() === 'Планета';
  const system = () => view() === 'Система';
  const people = () => view() === 'Жители';
  return (
    <Show when={index() < steps.length || g.deathCause()} fallback={
      <ChapterSummary game={g} label="Пятый эпизод завершён" title="Первая цивилизация"
        description={g.last()?.note} artwork={<Settlement game={g} turns={index()} />}
        next="К шестому эпизоду" advance={g.beginCivilization}>
        <p>Основа союза — {treaties[state().choices.at(-1)!].toLowerCase()}.</p>
        <For each={foundationBonuses(state())}>{(bonus, i) =>
          <Show when={bonus > 0}><p class="trait-effect"><b>+{bonus}</b> {domains[i()]}</p></Show>
        }</For>
      </ChapterSummary>
    }>
      <section class="play-screen awakening">
        <GamePanels turn={g.last()}>
          <section class="world-panel">
            <ObservationTabs tabs={['Система', 'Планета', 'Жители', 'Поселения']} selected={view()} select={setView}
              source={step().danger ? 'Поселения' : undefined} turn={g.last()} />
            <SceneView game={g} system={system()} planet={planet()} creature={people()}
              caption={[phases[phase()]]} threat={settlement() && step().danger ? step().title : undefined}>
              <Show when={system() || planet()}>
                <Planet world={g.planet()} decisions={g.decisions()} stats={g.stats()} era="biosphere"
                  star={system()} onHome={() => setView('Планета')} live />
              </Show>
              <Show when={people()}>
                <Specimen home={g.origin()} kind="creature" chemistry={g.decisions()} biology={g.biology()}
                  title="Жители поселений" stage={10} phase={4} intellect={g.stats().intellect} />
              </Show>
              <Show when={settlement()}><Settlement game={g} turns={index()} danger={step().danger} /></Show>
            </SceneView>
            <SceneDetails world={g.planet()} mode={view()} turn={g.last()} planet={planet()} system={system()}
              chemistry={g.decisions()} facts={settlement() ? [plan.place, plan.architecture] : undefined}>
              {people() ? 'Семьи делят работу между хранителями запасов, мастерами и проводниками.'
                : index() === 0 ? 'Первые семьи обосновались здесь надолго. Теперь им нужно кормить и тех, кто занят строительством.' : ''}
            </SceneDetails>
          </section>
          <StoryPanel prompts={steps} question={step().question}>
            <p class="stage-copy">{step().story}</p>
          </StoryPanel>
          <DecisionControls game={g} options={options()} scores={state().scores} labels={resources}
            descriptions={descriptions} icons={icons} target={foundationGoal} apply={g.applySettlement} />
        </GamePanels>
      </section>
    </Show>
  );
}
