import Neighbours from './Neighbours';
import ReplayEpisode from './ReplayEpisode';
import { mindMode } from '../game/observation';
import ChoiceEffects from './ChoiceEffects';
import { cognition, creatureText, groupText, shelters } from './sceneText';
import GamePanels from './GamePanels';
import { report } from '../game/progress';
import { settlementPlan } from '../game/settlements';
import Finale from './Finale';
import { createMemo, createSignal, For, Show, onCleanup, onMount } from 'solid-js';
import { curriculum, faculties, learn, lessons, paths, relations, target } from '../game/mind';
import type { Game } from '../game/createGame';
import { founding } from '../society';
import Planet from '../Planet';
import Specimen from '../Specimen';
import { SceneView, SceneScores, SceneDetails } from './SceneView';
import StoryPanel from './StoryPanel';
import StatMeter from './StatMeter';
import Community from './Community';
import './awakening.css';

export default function Awakening({ game: g }: { game: Game }) {
  const [mind, setMind] = createSignal(g.mind() ?? g.initialMind());
  const [hint, setHint] = createSignal<number>();
  const icons = ['M7 0h2v3H7zM3 5h10v6H3zM6 12h4v3H6z','M1 2h14v9H8l-4 4v-4H1z','M3 2h3v4H3zM10 2h3v4h-3zM1 8h14v5H1z','M1 2h6v12H1zM9 2h6v12H9z'];
  const path = mind().path;
  const plan = settlementPlan(g.origin(), g.biology());
  const steps = curriculum(path, g.origin().kind, mind().isolated);
  const index = () => mind().choices.length;
  const finished = () => index() === steps.length;
  const step = () => steps[Math.min(index(), steps.length - 1)];
  const [view, setView] = createSignal<string>(mindMode(index(), step().scarcity));
  const options = createMemo(() =>
    [0, 1, 2, 3].map((i) => learn(mind(), step(), i, index() === steps.length - 1)),
  );
  const atRisk = (i: number) => options().some(o => o.risks.includes(i));
  const timedOut = (i: number) => options()[i].duration >= g.planet().remaining;
  const colony = () =>
    founding(g.stats().intellect, g.stats().ecosystem, g.biology()[17] === 0, mind()).levels;
  const views = ['Система', 'Планета', 'Существо', 'Группа', 'Поселение'];
  function deltas(i: number) {
    return mind().scores.map((v, j) => timedOut(i) ? 0 : options()[i].next.scores[j] - v);
  }
  function choose(i: number) {
    if (finished() || g.panel() || g.deathCause()) return;
    setHint(undefined);
    g.motion.play(i, deltas(i), () => applyChoice(i));
  }
  function applyChoice(i: number) {
    const result = options()[i];
    if (!result || !g.spendMindTime(result.duration, result.label)) return;
    const best = faculties.map((_, j) => result.next.scores[j] - mind().scores[j]);
    const lead = best.indexOf(Math.max(...best));
    const mode = mindMode(index(), step().scarcity);
    g.setLast({ ...report(result.label, i === 3 ? 'Без практики навыки ослабли.' :
      ['Группа проверила новую догадку.', 'Вид научился лучше общаться.', 'Группа стала сплочённее.', 'Молодые переняли опыт старших.'][lead],
      result.duration, faculties, mind().scores, result.next.scores,
      result.extinct && result.risks.includes(2) ? 'Поддерживай сплочённость на уровне 20 или выше, чтобы группа могла добывать пищу.' :
      'Развивай ' + ['познание', 'общение', 'сплочённость', 'знания'][result.risks[0] ?? lead] + ' заранее, чтобы к концу эпизода набрать хотя бы 50 по каждой шкале.', step().title),
      mode });
    const delta = result.next.scores.map((n, j) => n - mind().scores[j]);
    const note = delta.flatMap((n, j) => (n ? [faculties[j] + ' ' + (n > 0 ? '+' : '') + n] : [])).join(', ');
    const contact = result.next.singers !== mind().singers || result.next.weavers !== mind().weavers;
    g.log(
      step().title + ' · ' + result.label + ' — ' + note + (contact ? '. ' + relations(result.next) : ''),
    );
    if (result.failure && result.ending) return g.loseMind(result.failure, result.extinct, result.ending);
    setHint(undefined);

    g.setMind(result.next);
    setMind(result.next);
    setView(step().scarcity ? 'Группа' : mode);
    if (finished()) window.scrollTo(0, 0);
  }
  onMount(() => {
    function key(e: KeyboardEvent) {
      if (!document.querySelector('.control-panel')?.getClientRects().length) return;
      if (!document.querySelector('dialog[open]') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing && /^[1-4]$/.test(e.key))
        choose(+e.key - 1);
    }
    window.addEventListener('keydown', key);
    onCleanup(() => {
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
              В начале следующего эпизода наука — {colony()[0]}, единство — {colony()[1]}. Знания
              помогут строить города, общение — наладить связь, а познание — освоить источники энергии.
            </div>
            <button class="primary-action" onClick={() => g.beginCivilization(mind())}>
              К четвёртому эпизоду →
            </button>
            <ReplayEpisode game={g} />
          </div>
        </section>
      }
    >
      <section class="play-screen awakening">
        <GamePanels turn={g.last()}>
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
            <SceneView game={g} planet={view() === 'Планета'} creature={view() === 'Существо'} system={view() === 'Система'}>
              <Show when={view() === 'Планета' || view() === 'Система'}>
                <Planet
                  world={g.planet()}
                  decisions={g.decisions()}
                  stats={g.stats()}
                  era="biosphere"
                  onHome={() => setView('Планета')} star={view() === 'Система'}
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
              turn={view() === g.last()?.mode ? g.last() : undefined}
              eventTitle="Нехватка пищи"
              threat={step().scarcity && view() === 'Группа' ? 'сплочённость и запасы пищи' : undefined}
              planet={view() === 'Планета'}
              system={view() === 'Система'}
              facts={view() === 'Поселение' ? [plan.place, plan.architecture]
                : view() === 'Группа' ? [paths[path][0], 'Преимущество: ' + faculties[paths[path][5]].toLowerCase()]
                : []}
              chemistry={g.decisions()}
            >
              {view() === 'Существо'
                ? creatureText(g.origin(), g.biology()) + ' ' + cognition[path]
                : view() === 'Поселение' ? shelters[plan.medium] + ' ' + relations(mind()) : groupText(mind())}
              <Show when={view() === 'Группа'}>
                <SceneScores labels={faculties} values={mind().scores} />
              </Show>
            </SceneDetails>
            <Show when={!mind().isolated && (index() === 3 || index() === 4) && view() === 'Группа'} keyed>
              <Neighbours game={g} stage={10} contact={index() - 3} />
            </Show>
          </section>
          <StoryPanel prompts={steps} question={step().question}>
            <p class="stage-copy">{step().story}</p>
          </StoryPanel>
          <aside class="control-panel">
            <section class="decision-area choices">
              <For each={options()}>
                {(o, i) => (
                  <button
                    class="choice"
                    classList={{ selected: g.motion.pending()?.index === i(), 'choice--wait': i() === 3, hazardous: !!o.failure || timedOut(i()) }}
                    onClick={() => choose(i())}
                    aria-keyshortcuts={String(i() + 1)}
                  >
                    <span class="choice-index">{i() + 1}</span>
                    <span>
                      {o.label}
                      <Show when={o.warning || timedOut(i())}>
                        <small class="choice-risk">{timedOut(i()) ? 'Не хватит времени' : o.warning}</small>
                      </Show>
                    </span>
                    <ChoiceEffects icons={icons} labels={faculties} deltas={deltas(i())} wait={i() === 3} />
                  </button>
                )}
              </For>
            </section>
            <div class="stats-row">
              <For each={faculties}>
                {(name, i) => (
                  <StatMeter
                    icon={icons[i()]}
                    label={name}
                    goal={target}
                    value={mind().scores[i()]}
                    color={['cyan', 'blue', 'orange', 'ice'][i()]}
                    atRisk={atRisk(i())}
                    critical={mind().scores[i()] < 15}
                    motion={g.motion} index={i()}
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
                {index() >= 4
                    ? relations(mind()) + ' Цель — по 50 на каждой шкале.'
                    : 'К концу десятого этапа набери по 50 на каждой шкале.'}
              </p>
            </div>
          </aside>
        </GamePanels>
      </section>
    </Show>
  );
}
