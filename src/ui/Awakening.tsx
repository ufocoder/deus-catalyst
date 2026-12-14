import { settlementPlan } from '../game/settlements';
import Finale from './Finale';
import { createMemo, createSignal, For, Show, onCleanup, onMount } from 'solid-js';
import { curriculum, faculties, learn, lessons, paths, relations, target } from '../game/mind';
import type { Game } from '../game/createGame';
import { founding } from '../society';
import Planet from '../Planet';
import Specimen from '../Specimen';
import { SceneView, SceneDetails } from './SceneView';
import StoryPanel from './StoryPanel';
import StatMeter from './StatMeter';
import Community from './Community';
import './awakening.css';

export default function Awakening({ game: g }: { game: Game }) {
  const [mind, setMind] = createSignal(g.initialMind());
  const [view, setView] = createSignal('Существо');
  const [hint, setHint] = createSignal<number>();
  const [changes, setChanges] = createSignal<number[]>([]);
  const path = mind().path;
  const plan = settlementPlan(g.origin(), g.biology());
  const steps = curriculum(path, g.origin().kind);
  const index = () => mind().choices.length;
  const finished = () => index() === steps.length;
  const step = () => steps[Math.min(index(), steps.length - 1)];
  const options = createMemo(() =>
    [0, 1, 2, 3].map((i) => learn(mind(), step(), i, index() === steps.length - 1)),
  );
  const risks = (i: number) => options().flatMap((o, j) => (o.risks.includes(i) ? [j + 1] : []));
  const timedOut = (i: number) => options()[i].duration >= g.planet().remaining;
  const colony = () =>
    founding(g.stats().intellect, g.stats().ecosystem, g.biology()[17] === 0, mind()).levels;
  const views = ['Звезда', 'Планета', 'Существо', 'Группа', 'Поселение'];
  let timer = 0;
  function choose(i: number) {
    if (finished() || g.panel() || g.deathCause()) return;
    const result = options()[i];
    if (!result || !g.spendMindTime(result.duration, result.label)) return;
    const delta = result.next.scores.map((n, j) => n - mind().scores[j]);
    const note = delta.flatMap((n, j) => (n ? [faculties[j] + ' ' + (n > 0 ? '+' : '') + n] : [])).join(', ');
    const contact = result.next.singers !== mind().singers || result.next.weavers !== mind().weavers;
    g.log(
      step().title + ' · ' + result.label + ' — ' + note + (contact ? '. ' + relations(result.next) : ''),
    );
    if (result.failure && result.ending) return g.loseMind(result.failure, result.extinct, result.ending);
    setHint(undefined);
    setChanges(delta);
    clearTimeout(timer);
    timer = window.setTimeout(() => setChanges([]), 2200);
    setMind(result.next);
    if (index() === 2) setView('Группа');
    if (index() === 8) setView('Поселение');
    if (finished()) window.scrollTo(0, 0);
  }
  onMount(() => {
    function key(e: KeyboardEvent) {
      if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing && /^[1-4]$/.test(e.key))
        choose(+e.key - 1);
    }
    window.addEventListener('keydown', key);
    onCleanup(() => {
      clearTimeout(timer);
      window.removeEventListener('keydown', key);
    });
  });
  return (
    <Show
      when={!finished()}
      fallback={
        <section class="mission">
          <div class="mission-art">
            <Finale game={g} scene="village" />
          </div>
          <div>
            <div class="eyebrow">Третий эпизод завершён</div>
            <h1>Первое поселение</h1>
            <p>Теперь молодые учатся у разных семей и дополняют открытия предков. {relations(mind())}</p>
            <div class="time-rule">
              В начале следующего эпизода доверие певцов — {colony()[0]}, ткачей — {colony()[1]}. Знания
              помогут строить города, общение — наладить связь, а познание — освоить источники энергии.
            </div>
            <button class="primary-action" onClick={() => g.beginCivilization(mind())}>
              К четвёртому эпизоду →
            </button>
          </div>
        </section>
      }
    >
      <section class="play-screen awakening">
        <div class="game-panels">
          <section class="world-panel">
            <div class="world-head">
              <div class="view-switch" role="group" aria-label="Объект наблюдения">
                <For each={views}>
                  {(name, i) => (
                    <button
                      disabled={i() === 4 && index() < 8}
                      aria-pressed={view() === name}
                      onClick={() => setView(name)}
                    >
                      {name}
                    </button>
                  )}
                </For>
              </div>
            </div>
            <SceneView system={view() === 'Звезда'}>
              <Show when={view() === 'Планета' || view() === 'Звезда'}>
                <Planet
                  world={g.planet()}
                  decisions={g.decisions()}
                  stats={g.stats()}
                  era="biosphere"
                  star={view() === 'Звезда'}
                  live
                />
              </Show>
              <Show when={view() === 'Существо'}>
                <Specimen
                  home={g.origin()}
                  kind="creature"
                  solitary
                  title={paths[path][0]}
                  chemistry={g.decisions()}
                  biology={g.biology()}
                  stage={10}
                  phase={4}
                  intellect={g.stats().intellect}
                />
              </Show>
              <Show when={view() === 'Группа'}>
                <Community game={g} mind={mind()} />
              </Show>
              <Show when={view() === 'Поселение' && index()} keyed>
                {(stage) => <Finale game={g} scene="village" stage={stage} />}
              </Show>
            </SceneView>
            <SceneDetails
              world={g.planet()}
              system={view() === 'Звезда'}
              label={view() === 'Поселение' ? plan.place : paths[path][0]}
            >
              <p aria-hidden={view() === 'Звезда'}>
                <Show when={view() === 'Поселение'}>{plan.architecture}. </Show>
                Преимущество вида — {faculties[paths[path][5]].toLowerCase()}.{' '}
                {index() >= 8 ? relations(mind()) : 'Поселение откроется после этапа «Культура».'}
              </p>
            </SceneDetails>
          </section>
          <StoryPanel prompts={steps} question={step().question}>
            <div class="mind-stage">
              {index() + 1} / {steps.length} · {step().title}
            </div>
            <p class="stage-copy">{step().story}</p>
          </StoryPanel>
          <aside class="control-panel">
            <section class="decision-area choices">
              <For each={options()}>
                {(o, i) => (
                  <button
                    class="choice"
                    classList={{ 'choice--wait': i() === 3, hazardous: !!o.failure || timedOut(i()) }}
                    onClick={() => choose(i())}
                    aria-keyshortcuts={String(i() + 1)}
                  >
                    <span class="choice-index">{i() + 1}</span>
                    <span>
                      {o.label}
                      <Show when={o.failure || timedOut(i())}>
                        <small class="choice-risk">{timedOut(i()) ? 'Не хватит времени' : o.warning}</small>
                      </Show>
                    </span>
                  </button>
                )}
              </For>
            </section>
            <div class="stats-row">
              <For each={faculties}>
                {(name, i) => (
                  <StatMeter
                    label={name}
                    goal={target}
                    value={mind().scores[i()]}
                    color={['cyan', 'blue', 'orange', 'ice'][i()]}
                    risks={risks(i())}
                    critical={mind().scores[i()] < 15 || !!risks(i()).length}
                    delta={changes()[i()]}
                    open={hint() === i()}
                    onToggle={() => setHint(hint() === i() ? undefined : i())}
                    onClose={() => setHint(undefined)}
                  />
                )}
              </For>
              <div id="stat-description">
                <Show when={hint() !== undefined}>{lessons[hint()!]}</Show>
              </div>
              <p class="risk-guide" aria-live="polite">
                {options().some((o, i) => o.failure || timedOut(i))
                  ? '⚠ Опасный выбор завершит эпизод.'
                  : index() >= 4
                    ? relations(mind()) + ' Цель — по 50 на каждой шкале.'
                    : 'К концу десятого этапа набери по 50 на каждой шкале.'}
              </p>
            </div>
          </aside>
        </div>
      </section>
    </Show>
  );
}
