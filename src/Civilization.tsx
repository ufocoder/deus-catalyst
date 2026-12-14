import { chooseCourse, endings, technology, research, repairGain } from './game/paths';
import type { Mind } from './game/mind';
import StoryPanel from './ui/StoryPanel';
import { SceneView, SceneDetails } from './ui/SceneView';
import { orbitalClimate } from './game/orbitalClimate';
import { moonSummary } from './game/satellites';
import type { LostCity } from './render/incident';
import { crisis } from './crises';
import StatMeter from './ui/StatMeter';
import { createMemo, createSignal, For, Show, onMount, onCleanup } from 'solid-js';
import { advance, campaign, domains, founding, goals, readiness, repair, repairs, setbacks } from './society';
import type { System } from './world';
import Planet from './Planet';
import { forms, bodyForm, specialization } from './morphology';

const explanations = [
  'Певцы передают маршруты в песнях. Им нужны тихие места для обучения молодых и свободный проход по старым путям.',
  'Ткачам нужны мастерские и возможность передавать световые узоры.',
  'Показывает, смогут ли города снабжать жителей и строить корабль.',
  'Показывает, насколько надёжно три вида могут обмениваться сообщениями.',
  'Запас для полёта и работы городов после отлёта экипажа.',
];
import Specimen from './Specimen';
import Skyline from './Skyline';

type Props = {
  heritage?: Mind;
  world: System;
  biology: number[];
  chemistry: number[];
  stats: Record<'intellect' | 'ecosystem' | 'energy' | 'concentration' | 'complexity' | 'stability', number>;
  paused: boolean;
  spendTime: (label: string) => boolean;
  log: (text: string) => void;
  end: (success: boolean, reason: string, lost?: LostCity) => void;
};
export default function Civilization(p: Props) {
  const opening = chooseCourse(p.heritage);
  const [society, setSociety] = createSignal(
    founding(p.stats.intellect, p.stats.ecosystem, p.biology[17] === 0, p.heritage),
  );
  const alone = () => society().course === 'alone';
  const story = createMemo(() => campaign(p.world, p.heritage, society().course));
  const names = createMemo(() => (alone() ? ['Наука', 'Единство', ...domains.slice(2)] : domains));
  const help = () =>
    alone()
      ? [
          'Собственные исследования заменяют утраченные знания соседей.',
          'Готовность общин работать вместе.',
          explanations[2],
          'Связь между городами и кораблём.',
          explanations[4],
        ]
      : explanations;
  const fix = (i: number) =>
    alone() && i < 2 ? ['Открыть научные школы', 'Созвать совет общин'][i] : repairs[i];
  const [view, setView] = createSignal('Виды');
  const [launch, setLaunch] = createSignal(false);
  const [reserves, setReserves] = createSignal(2);
  const [changes, setChanges] = createSignal<number[]>([]);
  const [hint, setHint] = createSignal<number>();
  let timer = 0;
  const path = () => society().path;
  const step = createMemo(() => {
    if (!society().course) return opening;
    if (path().length === 4 && society().technology === undefined) return technology;
    return crisis(p.world, society()) ?? story()[path().length];
  });
  const missing = createMemo(() => readiness(society().levels));
  const family = forms.findIndex((group) => group.some((form) => form === bodyForm(p.world, p.biology)));
  const neighbours = [1, 2].map((n) => {
    const route = p.biology.slice();
    route[3] = (family + n) % 3;
    route[12] = n === 1 ? 2 : 0;
    route[17] = 2;
    return route;
  });
  const icons = [
    'M1 6h2v4H1zM4 3h2v10H4zM7 1h2v14H7zM10 4h2v8h-2zM13 6h2v4h-2z',
    'M8 0l8 8-8 8-8-8zm0 3L3 8l5 5 5-5zm0 3 2 2-2 2-2-2z',
    'M1 6h4v9H1zM6 1h4v14H6zM11 8h4v7h-4z',
    'M1 3h2v10H1zM4 5h2v6H4zM7 7h2v2H7zM10 5h2v6h-2zM13 3h2v10h-2z',
    'M8 0h6L9 6h5L3 16l3-7H2z',
  ];
  const labels = [specialization(p.world, p.biology) ?? 'Ваш вид', 'Певцы', 'Ткачи'];
  const actions = createMemo(() => {
    if (step()) return step().options.map((o) => o[0]);
    if (!missing().length) return ['Покинуть планету'];
    if (!reserves()) return ['Завершить экспедицию'];
    return missing().map((i) => fix(i) + ' (+' + repairGain(society(), i) + ')');
  });
  const forecasts = createMemo(() => {
    const decision = step();
    return decision ? decision.options.map((_, i) => advance(society(), decision, i)) : [];
  });
  const risks = (domain: number) =>
    forecasts().flatMap((next, i) => (domain !== 3 && next.levels[domain] === 0 ? [i + 1] : []));
  function act(i: number) {
    if (launch() || p.paused || !actions()[i]) return;
    setHint(undefined);
    if (!p.spendTime(actions()[i])) return;
    const before = society();
    const decision = step();
    if (decision) {
      const next = advance(before, decision, i);
      const [label, , note] = decision.options[i];
      p.log(decision.title + ' · ' + label + ' — ' + note);
      if (next.failure) {
        p.end(false, next.failure, {
          society: next,
          incident:
            next.events.war === 2
              ? 'war'
              : next.levels[2] === 0
                ? decision.event ?? 'grounded'
                : next.levels[0] === 0 || next.levels[1] === 0
                  ? 'coalition'
                  : 'blackout',
        });
        return;
      }
      setSociety(next);
      if (next.course === 'alone' && decision.project === 'course') setView('Города');
      if (next.path.length === 3 || next.path.length === 11) setView('Города');
      if (next.path.length === 10) setView('Виды');
      const event = step()?.event;
      if (event) setView(event === 'coalition' || event === 'council' ? 'Виды' : 'Города');
    } else if (!missing().length) {
      setLaunch(true);
    } else if (!reserves()) {
      p.end(
        false,
        alone() && missing()[0] < 2
          ? 'Для полёта не хватило ресурсов по шкале «' + names()[missing()[0]] + '».'
          : setbacks[missing()[0]],
        {
          society: before,
          incident:
            missing()[0] < 2
              ? 'coalition'
              : missing()[0] === 4
                ? 'blackout'
                : missing()[0] === 3
                  ? 'signal'
                  : 'grounded',
        },
      );
      return;
    } else {
      const k = missing()[i];
      p.log('Подготовка к полёту · ' + fix(k));
      setSociety(repair(before, k));
      setReserves((v) => v - 1);
    }
    clearTimeout(timer);
    setChanges(
      society().levels.map((n, j) =>
        decision?.project === 'course' && alone() && j < 2 ? 0 : n - before.levels[j],
      ),
    );
    timer = window.setTimeout(() => setChanges([]), 2500);
    if (launch()) window.scrollTo(0, 0);
  }
  onMount(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') setHint(undefined);
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || !/^\d$/.test(e.key)) return;
      act(Number(e.key) - 1);
    }
    window.addEventListener('keydown', key);
    onCleanup(() => {
      window.removeEventListener('keydown', key);
      clearTimeout(timer);
    });
  });
  const city = () => (
    <Skyline
      biology={p.biology}
      incident={step()?.event ?? (path().length === 9 ? 'blackout' : undefined)}
      world={p.world}
      levels={society().levels}
      path={path()}
    />
  );
  return (
    <Show
      when={!launch()}
      fallback={
        <div class="departure">
          <Skyline
            biology={p.biology}
            world={p.world}
            levels={society().levels}
            path={path()}
            launch={() => p.end(true, endings[society().course!])}
          />
        </div>
      }
    >
      <section class="play-screen civilization">
        <div class="game-panels">
          <section class="world-panel">
            <div class="world-head">
              <div class="view-switch" role="group" aria-label="Объект наблюдения">
                <For each={['Звезда', 'Планета', 'Виды', 'Города']}>
                  {(name) => (
                    <button aria-pressed={view() === name} onClick={() => setView(name)}>
                      {name}
                    </button>
                  )}
                </For>
              </div>
            </div>
            <SceneView emergency={!!step()?.event && view() === 'Города'} system={view() === 'Звезда'}>
              <Show when={view() === 'Виды'}>
                <Show
                  when={alone()}
                  fallback={
                    <div class="delegates" classList={{ divided: !!step()?.event }}>
                      <For each={[p.biology, ...neighbours]}>
                        {(route, i) => (
                          <figure>
                            <Specimen
                              home={p.world}
                              kind="creature"
                              chemistry={p.chemistry}
                              biology={route}
                              title={labels[i()]}
                              stage={10}
                              phase={4}
                              intellect={p.stats.intellect}
                            />
                            <figcaption>{labels[i()]}</figcaption>
                          </figure>
                        )}
                      </For>
                    </div>
                  }
                >
                  <Specimen
                    home={p.world}
                    kind="creature"
                    chemistry={p.chemistry}
                    biology={p.biology}
                    title="Единственный оставшийся вид"
                    stage={10}
                    phase={4}
                    intellect={p.stats.intellect}
                  />
                </Show>
              </Show>
              <Show when={view() === 'Города'}>{city()}</Show>
              <Show when={view() === 'Звезда' || view() === 'Планета'}>
                <Planet
                  world={p.world}
                  decisions={p.chemistry}
                  stats={p.stats}
                  live
                  star={view() === 'Звезда'}
                  era={path().length >= 4 ? 'city' : 'biosphere'}
                />
              </Show>
            </SceneView>
            <SceneDetails
              world={p.world}
              system={view() === 'Звезда'}
              label={
                view() === 'Планета'
                  ? 'Климат и спутники'
                  : view() === 'Виды'
                    ? alone()
                      ? 'Твой вид'
                      : 'Разумные виды'
                    : 'Развитие городов'
              }
            >
              <p aria-hidden={view() !== 'Планета'}>
                {orbitalClimate(p.world, p.chemistry).hint} {moonSummary(p.world)}
              </p>
              <p aria-hidden={view() !== 'Виды'}>
                {help()[0]} {help()[1]}
              </p>
              <p aria-hidden={view() !== 'Города'}>
                {society().technology !== undefined && research[society().technology!] + '. '}Для полёта нужно
                набрать минимум {goals[2]} по шкале городов, {goals[3]} по шкале связи и {goals[4]} по шкале
                энергии.
              </p>
            </SceneDetails>
          </section>
          <StoryPanel
            prompts={[opening, technology, ...story()]}
            question={
              step()?.question ??
              (missing().length ? 'Что ещё нужно для полёта?' : 'Готовы покинуть планету?')
            }
          >
            <Show when={step()?.event || step()?.project}>
              <div class="crisis-title">{step()?.title}</div>
            </Show>
            <p class="stage-copy">
              {step()?.story ??
                (!missing().length
                  ? 'Города обеспечены энергией, связь проверена. Экипаж ждёт вашего решения.'
                  : reserves()
                    ? (reserves() === 2
                        ? 'Есть время на два срочных проекта.'
                        : 'Осталось время на один проект.') + ' Прибавка указана рядом с проектом.'
                    : 'Окно запуска закрылось. Совет отменил полёт.')}
            </p>
            <Show when={path().length === 9 && (path()[7] === 1 || path()[4] === 2)}>
              <p class="world-risk">
                {path()[7] === 1 ? 'Единственное хранилище теряет часть заряда. ' : ''}
                {path()[4] === 2 ? 'Без центрального порта связь между городами прерывается.' : ''}
              </p>
            </Show>
            <Show when={!step() && missing().length}>
              <p class="world-risk">
                {missing()
                  .map((i) => names()[i] + ' — не хватает ' + (goals[i] - society().levels[i]))
                  .join(' · ')}
              </p>
            </Show>
          </StoryPanel>
          <aside class="control-panel">
            <section class="decision-area choices">
              <For each={actions()}>
                {(action, i) => (
                  <button
                    class="choice"
                    classList={{ hazardous: !!forecasts()[i()]?.failure }}
                    onClick={() => act(i())}
                    aria-keyshortcuts={String(i() + 1)}
                  >
                    <span class="choice-index">{i() + 1}</span>
                    <span>
                      {action}
                      <Show when={forecasts()[i()]?.failure}>
                        <small class="choice-risk">
                          {names()
                            .filter((_, j) => risks(j).includes(i() + 1))
                            .join(', ') || 'Срыв экспедиции'}
                        </small>
                      </Show>
                    </span>
                  </button>
                )}
              </For>
            </section>
            <div class="stats-row">
              <For each={names()}>
                {(domain, i) => (
                  <StatMeter
                    delta={changes()[i()]}
                    label={domain}
                    icon={icons[i()]}
                    goal={goals[i()]}
                    color={['cyan', 'orange', 'ice', 'blue', 'cyan'][i()]}
                    value={society().levels[i()]}
                    risks={risks(i())}
                    critical={society().levels[i()] < 15 || risks(i()).length > 0}
                    open={hint() === i()}
                    onToggle={() => setHint(hint() === i() ? undefined : i())}
                    onClose={() => setHint(undefined)}
                  />
                )}
              </For>
              <div id="stat-description" aria-live="polite">
                <Show when={hint() !== undefined}>
                  <span>
                    <strong>
                      {domains[hint()!]} · {society().levels[hint()!]} из 100
                    </strong>
                    <Show when={changes()[hint()!]} keyed>
                      {(delta) => (
                        <span>
                          {' '}
                          ({delta > 0 ? '+' : ''}
                          {delta})
                        </span>
                      )}
                    </Show>
                    <br />
                    {help()[hint()!]} <b>Для полёта нужно не меньше {goals[hint()!]} из 100.</b>
                  </span>
                </Show>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </Show>
  );
}
