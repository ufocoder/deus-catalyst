import ChoiceEffects from './ui/ChoiceEffects';
import GamePanels from './ui/GamePanels';
import { crisisMode } from './game/observation';
import type { Game } from './game/createGame';
import { report } from './game/progress';
import { projects, proposals, direction, projectStory, outcome, type Horizon } from './game/horizons';
import { type Course, chooseCourse, technology, research, repairGain } from './game/paths';
import type { Mind } from './game/mind';
import StoryPanel from './ui/StoryPanel';
import { SceneView, SceneScores, SceneDetails } from './ui/SceneView';
import type { LostCity } from './render/incident';
import { crisis, hazard } from './crises';
import StatMeter from './ui/StatMeter';
import { createMemo, createSignal, For, Show, onMount, onCleanup } from 'solid-js';
import { advance, campaign, domains, founding, goals as defaultGoals, readiness, repair, repairs } from './society';
import type { System } from './world';
import Planet from './Planet';
import { forms, bodyForm, specialization } from './morphology';

const explanations = [
  'Певцы передают маршруты в песнях. Им нужны тихие места для обучения молодых и свободный проход по старым путям.',
  'Ткачам нужны мастерские и возможность передавать световые узоры.',
  'Показывает, смогут ли города снабжать жителей и выполнять проекты.',
  'Показывает, насколько надёжно три вида могут обмениваться сообщениями.',
  'Запас энергии для городов и исследований.',
];
import Specimen from './Specimen';
import Skyline from './Skyline';

type Props = {
  game: Game;
  heritage?: Mind;
  world: System;
  biology: number[];
  chemistry: number[];
  stats: Record<'intellect' | 'ecosystem' | 'energy' | 'concentration' | 'complexity' | 'stability', number>;
  paused: boolean;
  spendTime: (label: string) => boolean;
  log: (text: string) => void;
  end: (success: boolean, reason: string, lost?: LostCity, route?: Horizon, course?: Course) => void;
};
export default function Civilization(p: Props) {
  const opening = chooseCourse(p.heritage);
  const [society, setSociety] = createSignal(
    p.game.city()?.society ?? founding(p.stats.intellect, p.stats.ecosystem, p.biology[17] === 0, p.heritage),
  );
  const alone = () => society().course === 'alone';
  const route = () => society().horizon;
  const project = () => route() && projects[route()!];
  const goals = () => project()?.goals ?? defaultGoals;
  const story = createMemo(() => {
    const base = campaign(p.world, p.heritage, society().course);
    return route() ? projectStory(base, route()!) : base.slice(0, 10);
  });
  const names = createMemo(() => (alone() ? ['Наука', 'Единство', ...domains.slice(2)] : domains));
  const help = () =>
    alone()
      ? [
          'Собственные исследования заменяют утраченные знания соседей.',
          'Готовность общин работать вместе.',
          explanations[2],
          'Связь между городами и станциями.',
          explanations[4],
        ]
      : explanations;
  const fix = (i: number) =>
    alone() && i < 2 ? ['Открыть научные школы', 'Созвать совет общин'][i] : repairs[i];
  const [launch, setLaunch] = createSignal(p.game.city()?.launch ?? false);
  const [reserves, setReserves] = createSignal(p.game.city()?.reserves ?? 2);
  const [changes, setChanges] = createSignal<number[]>([]);
  const [hint, setHint] = createSignal<number>();
  let timer = 0;
  const path = () => society().path;
  const step = createMemo(() => {
    if (!society().course) return opening;
    if (path().length === 4 && society().technology === undefined) return technology;
    if (path().length === 10 && !route()) {
      const field = society().direction;
      return field === undefined ? direction : proposals[field];
    }
    return crisis(p.world, society()) ?? story()[path().length];
  });
  const eventMode = () => crisisMode(step()?.event);
  const [view, setView] = createSignal<string>(eventMode() ?? (path().length >= 3 ? 'Города' : 'Виды'));
  const missing = createMemo(() => readiness(society().levels, goals()));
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
    if (!missing().length) return [project()!.action];
    if (!reserves()) return ['Завершить проект'];
    return missing().map((i) => fix(i) + ' (+' + repairGain(society(), i) + ')');
  });
  const forecasts = createMemo(() => {
    const decision = step();
    return decision ? decision.options.map((_, i) => advance(society(), decision, i)) : [];
  });
  function impact(next: number[], before: number[]) {
    const labels = alone() ? names() : ['Певцы', 'Ткачи', ...domains.slice(2)];
    return next.flatMap((v, k) => {
      const d = v - before[k];
      return d ? [labels[k] + ' ' + (d > 0 ? '+' : '') + d] : [];
    }).join(' · ') || 'Шкалы не изменятся';
  }
  const risks = (domain: number) =>
    forecasts().flatMap((next, i) => (domain !== 3 && next.levels[domain] === 0 ? [i + 1] : []));
  function deltas(i: number) {
    if (p.world.remaining <= 0.01) return [];
    const before = society();
    const next = forecasts()[i] ?? (!step() && reserves() && missing()[i] !== undefined
      ? repair(before, missing()[i]) : before);
    return next.levels.map((v, j) =>
      step()?.project === 'course' && next.course === 'alone' && j < 2 ? 0 : v - before.levels[j]);
  }
  function act(i: number) {
    if (launch() || p.paused || !actions()[i]) return;
    setHint(undefined);
    p.game.motion.play(i, deltas(i), () => applyChoice(i));
  }
  function applyChoice(i: number) {
    if (!p.spendTime(actions()[i])) return;
    const before = society();
    const decision = step();
    const labelBefore = actions()[i];
    if (decision) {
      const next = advance(before, decision, i);
      const [label, , note] = decision.options[i];
      p.log(decision.title + ' · ' + label + ' — ' + (note || impact(next.levels, before.levels)));
      const lost = next.levels.findIndex((v,k) => !v && k !== 3);
      const solo = next.course === 'alone' && decision.project === 'course';
      const mode = crisisMode(decision.event) ?? (before.path.length < 3 || decision.project === 'course' ? 'Виды' : 'Города');
      p.game.setLast({ ...report(label, note, .01, solo ? ['Наука','Единство',...domains.slice(2)] : names(),
        solo ? [...next.levels.slice(0,2), ...before.levels.slice(2)] : before.levels, next.levels,
        lost < 0 ? 'Сохраняй связи между общинами и ищи способы остановить конфликт.' :
        'Оставь запас по шкале «' + names()[lost] + '» перед кризисом, чтобы проект не остановился.', decision.title),
        mode });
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
      setView(eventMode() ?? mode);
    } else if (!missing().length) {
      if (route() !== 'flight') {
        p.end(true, outcome(before), undefined, route(), before.course);
        return;
      }
      setLaunch(true);
    } else if (!reserves()) {
      p.game.setLast(report(labelBefore, '', .01, names(), before.levels, before.levels,
        'Заранее выдели ресурсы на отстающие направления, пока ещё есть время на подготовку.', project()?.title));
      p.end(
        false,
        'Проект «' + project()!.title + '» остановлен. Не хватило ресурсов — ' +
          missing().map(k => names()[k] + ' ' + before.levels[k] + ' из ' + goals()[k]).join(', ') + '.',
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
      p.log('Подготовка · ' + fix(k));
      setSociety(repair(before, k));
      p.game.setLast({ ...report(labelBefore, 'Подготовка продвинулась.', .01, names(), before.levels, society().levels), mode: 'Города' });
      setView(eventMode() ?? 'Города');
      setReserves((v) => v - 1);
    }
    p.game.setCity({society: society(), reserves: reserves(), launch: launch()});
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
      if (!document.querySelector('.control-panel')?.getClientRects().length) return;
      if (e.key === 'Escape') setHint(undefined);
      if (document.querySelector('dialog[open]') || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || !/^\d$/.test(e.key)) return;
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
      rocket={route() === 'flight'}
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
            launch={() => p.end(true, outcome(society()), undefined, 'flight', society().course)}
          />
        </div>
      }
    >
      <section class="play-screen civilization">
        <GamePanels turn={p.game.last()}>
          <section class="world-panel">
            <div class="world-head">
              <div class="view-switch" role="group" aria-label="Объект наблюдения">
                <For each={['Система', 'Планета', 'Виды', 'Города']}>
                  {(name) => (
                    <button aria-pressed={view() === name} onClick={() => setView(name)}>
                      {name}
                    </button>
                  )}
                </For>
              </div>
            </div>
            <SceneView game={p.game} creature={view() === 'Виды'} emergency={view() === eventMode()} system={view() === 'Система'}>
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
              <Show when={view() === 'Система' || view() === 'Планета'}>
                <Planet
                  world={p.world}
                  decisions={p.chemistry}
                  stats={p.stats}
                  live
                  onHome={() => setView('Планета')} star={view() === 'Система'}
                  era={step()?.event === 'disaster' && hazard(p.world) === 'meteor' ? 'comet' : path().length >= 4 ? 'city' : 'biosphere'}
                />
              </Show>
            </SceneView>
            <SceneDetails
              world={p.world}
              turn={view() === p.game.last()?.mode ? p.game.last() : undefined}
              eventTitle={step()?.title}
              threat={view() === eventMode() ? names().filter((_, k) =>
                forecasts().some(f => f.levels[k] < society().levels[k])).join(', ') || 'города' : undefined}
              planet={view() === 'Планета'}
              system={view() === 'Система'}
              facts={view() === 'Города'
                ? ['Города: ' + society().levels[2] + ' / ' + goals()[2], 'Связь: ' + society().levels[3] + ' / ' + goals()[3]]
                : ['Разумных видов: ' + (alone() ? 1 : labels.length),
                  alone() ? 'Самостоятельное развитие' : society().course === 'union' ? 'Союз' : society().course === 'partners' ? 'Сотрудничество' : 'Курс не выбран']}
              chemistry={p.chemistry}
            >
              <Show when={view() === 'Города'} fallback={<>
                {alone() ? 'После исчезновения соседей общины сами восстанавливают утраченные технологии. Их поддержка помогает учёным делиться открытиями с другими городами.'
                  : 'Певцы учат молодых находить дорогу по песням, а Ткачи передают знания световыми узорами. Одним нужны тихие места вдоль старых путей, другим — мастерские.'}
                <SceneScores labels={names().slice(0, 2)} values={society().levels} />
              </>}>
                {society().levels[2] < goals()[2]
                  ? 'Мастерские заняты повседневными нуждами жителей. Для большого проекта придётся расширить производство. '
                  : 'Города уже могут снабжать жителей и одновременно выпускать детали для проекта. '}
                {society().levels[3] < goals()[3]
                  ? 'Сообщения между городами запаздывают, и мастерам трудно согласовать работу.'
                  : 'По общей сети мастера сверяют чертежи и сразу сообщают об ошибках.'}
                {society().technology !== undefined && ' Направление исследований — ' + research[society().technology!].toLowerCase() + '.'}
                <span class="scene-note">Энергия · {society().levels[4]} / {goals()[4]}</span>
              </Show>
            </SceneDetails>
          </section>
          <StoryPanel
            prompts={[opening, technology, direction, ...proposals, ...story()]}
            question={
              step()?.question ??
              (missing().length ? 'Чего ещё не хватает?' : 'Всё готово. Начинаем?')
            }
          >
            <Show when={project() && !step()?.event}>
              <div class="crisis-title">{project()?.title} · {step() ? 'Этап ' + (path().length - 9) + ' из 6' : 'Подготовка'}</div>
            </Show>
            <Show when={step()?.event || step()?.project}>
              <div class="crisis-title">{step()?.title}</div>
            </Show>
            <p class="stage-copy">
              {step()?.story ??
                (!missing().length
                  ? 'Все пять целей достигнуты. Совет ждёт твоего решения.'
                  : reserves()
                    ? (reserves() === 2
                        ? 'Есть время на два срочных проекта.'
                        : 'Осталось время на один проект.') + ' Прибавка указана рядом с проектом.'
                    : 'Время на подготовку вышло. Совет остановил проект.')}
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
                  .map((i) => names()[i] + ' — не хватает ' + (goals()[i] - society().levels[i]))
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
                    classList={{ selected: p.game.motion.pending()?.index === i(), hazardous: !!forecasts()[i()]?.failure }}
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
                    <ChoiceEffects icons={icons} labels={names()} deltas={deltas(i())} />
                  </button>
                )}
              </For>
            </section>
            <div class="stats-row">
              <For each={names()}>
                {(domain, i) => (
                  <StatMeter
                    motion={p.game.motion} index={i()}
                    label={domain}
                    icon={icons[i()]}
                    goal={goals()[i()]}
                    color={['cyan', 'orange', 'ice', 'blue', 'cyan'][i()]}
                    value={society().levels[i()]}
                    atRisk={risks(i()).length > 0}
                    critical={society().levels[i()] < 15}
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
                      {names()[hint()!]} · {society().levels[hint()!]} из 100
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
                    {help()[hint()!]} <b>Для проекта нужно не меньше {goals()[hint()!]} из 100.</b>
                  </span>
                </Show>
              </div>
            </div>
          </aside>
        </GamePanels>
      </section>
    </Show>
  );
}
