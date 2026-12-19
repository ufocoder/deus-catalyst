import { cityDisaster } from './game/journal';
import ChoiceEffects from './ui/ChoiceEffects';
import { ObservationTabs } from './ui/Feedback';
import GamePanels from './ui/GamePanels';
import { cityName, cityPlan } from './game/settlements';
import { crisisMode } from './game/observation';
import type { Game } from './game/createGame';
import { report } from './game/progress';
import { projects, proposals, direction, projectStory, outcome, type Horizon } from './game/horizons';
import { type Course, governments, chooseCourse, technology, research, repairGain } from './game/paths';
import type { Mind } from './game/mind';
import StoryPanel from './ui/StoryPanel';
import { SceneView, SceneDetails } from './ui/SceneView';
import type { LostCity } from './render/incident';
import { hazard } from './crises';
import StatMeter from './ui/StatMeter';
import { createMemo, createSignal, For, Show, onMount, onCleanup } from 'solid-js';
import { advance, campaign, domains, founding, goals as defaultGoals, nextCityDecision, readiness, repair, repairs } from './society';
import type { System } from './world';
import Planet from './Planet';

const repairStories = [
  'В новых школах исследователи готовят помощников для лабораторий.',
  'Представители общин собрались за одним столом и согласовали расходы.',
  'После расширения мастерских городу хватает деталей и для домов, и для проекта.',
  'Когда основная линия замолчала, резервные передатчики подхватили сигнал.',
  'В накопителях снова есть запас на случай перебоев.',
];

const explanations = [
  'Лаборатории и школы помогают проверять идеи, готовиться к катастрофам и создавать новые технологии.',
  'Общины охотнее делятся ресурсами, когда их интересы учитывают. Если единство исчезнет, города разорвут соглашение.',
  'Показывает, смогут ли города снабжать жителей и выполнять проекты.',
  'Показывает, насколько надёжно города могут обмениваться сообщениями.',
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
  end: (success: boolean, reason: string, lost?: LostCity, route?: Horizon, course?: Course) => void;
};
export default function Civilization(p: Props) {
  const opening = chooseCourse();
  const [society, setSociety] = createSignal(
    p.game.city()?.society ?? founding(p.stats.intellect, p.stats.ecosystem, p.biology[17] === 0, p.heritage, p.game.foundation()),
  );
  const route = () => society().horizon;
  const project = () => route() && projects[route()!];
  const goals = () => project()?.goals ?? defaultGoals;
  const story = createMemo(() => {
    const base = campaign(p.world, p.heritage, society().course, cityPlan(p.world, p.biology).site);
    return route() ? projectStory(base, route()!) : base.slice(0, 10);
  });
  const [launch, setLaunch] = createSignal(p.game.city()?.launch ?? false);
  const [reserves, setReserves] = createSignal(p.game.city()?.reserves ?? 2);
  const [changes, setChanges] = createSignal<number[]>([]);
  const [hint, setHint] = createSignal<number>();
  let timer = 0;
  const path = () => society().path;
  const step = createMemo(() => nextCityDecision(p.world, society(), story()));
  const incident = () => step()?.event ?? (step()?.blackout ? 'blackout' : undefined);
  const eventMode = () => crisisMode(incident());
  const eventTitle = () => step()?.blackout ?? step()?.title;
  const eruption = () => step()?.event === 'disaster' && hazard(p.world) === 'eruption';
  const [view, setView] = createSignal<string>(eventMode() ?? (path().length >= 3 ? 'Города' : 'Общины'));
  const missing = createMemo(() => readiness(society().levels, goals()));
  const icons = [
    'M1 6h2v4H1zM4 3h2v10H4zM7 1h2v14H7zM10 4h2v8h-2zM13 6h2v4h-2z',
    'M8 0l8 8-8 8-8-8zm0 3L3 8l5 5 5-5zm0 3 2 2-2 2-2-2z',
    'M1 6h4v9H1zM6 1h4v14H6zM11 8h4v7h-4z',
    'M1 3h2v10H1zM4 5h2v6H4zM7 7h2v2H7zM10 5h2v6h-2zM13 3h2v10h-2z',
    'M8 0h6L9 6h5L3 16l3-7H2z',
  ];
  const actions = createMemo(() => {
    const decision = step();
    if (decision) return decision.options.map((o) => o[0]);
    if (!missing().length) return [project()!.action];
    if (!reserves()) return ['Завершить проект'];
    return missing().map((i) => p.game.showForecasts ? repairs[i] + ' (+' + repairGain(society(), i) + ')' : repairs[i]);
  });
  const forecasts = createMemo(() => {
    const decision = step();
    return decision ? decision.options.map((_, i) => advance(society(), decision, i)) : [];
  });
  function impact(next: number[], before: number[]) {
    return next.flatMap((v, k) => {
      const d = v - before[k];
      return d ? [domains[k] + ' ' + (d > 0 ? '+' : '') + d] : [];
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
      v - before.levels[j]);
  }
  function act(i: number) {
    if (launch() || p.paused || p.game.scene() || !actions()[i]) return;
    setHint(undefined);
    p.game.motion.play(i, deltas(i), () => applyChoice(i));
  }
  function applyChoice(i: number) {
    const before = society();
    const decision = step();
    const label = actions()[i];
    const next = forecasts()[i];
    const note = decision?.options[i][2] ?? '';
    if (decision) {
      p.game.log(decision.title + ' · ' + label + ' — ' + (note || impact(next.levels, before.levels)), cityDisaster(decision.event));
    } else if (missing().length && reserves()) {
      p.game.log('Подготовка · ' + repairs[missing()[i]]);
    } else {
      p.game.log('Финал · ' + label + ' — ' + project()!.title);
    }
    if (!p.spendTime(label)) return;
    if (decision) {
      const lost = next.levels.findIndex((v,k) => !v && k !== 3);
      const mode = eventMode() ?? (before.path.length < 3 || decision.project === 'course' ? 'Общины' : 'Города');
      p.game.setLast({ ...report(label, note, .01, domains, before.levels, next.levels,
        lost < 0 ? 'Сохраняй связи между общинами и ищи способы остановить конфликт.' :
        'Оставь запас по шкале «' + domains[lost] + '» перед кризисом, чтобы проект не остановился.', decision.title),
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
      if (step()?.event === 'disaster' && hazard(p.world) === 'meteor') p.game.playImpact('meteor');
    } else if (!missing().length) {
      if (route() !== 'flight') {
        p.end(true, outcome(before), undefined, route(), before.course);
        return;
      }
      setLaunch(true);
    } else if (!reserves()) {
      p.game.setLast(report(label, '', .01, domains, before.levels, before.levels,
        'Заранее выдели ресурсы на отстающие направления, пока ещё есть время на подготовку.', project()?.title));
      p.end(
        false,
        'Проект «' + project()!.title + '» остановлен. Не хватило ресурсов — ' +
          missing().map(k => domains[k] + ' ' + before.levels[k] + ' из ' + goals()[k]).join(', ') + '.',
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
      setSociety(repair(before, k));
      p.game.setLast({ ...report(label, repairStories[k], .01, domains, before.levels, society().levels), mode: 'Города' });
      setReserves((v) => v - 1);
    }
    p.game.setCity({society: society(), reserves: reserves(), launch: launch()});
    clearTimeout(timer);
    setChanges(
      society().levels.map((n, j) =>
        n - before.levels[j],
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
      incident={eruption() || eventMode() === 'Общины' || step()?.event === 'storm' ? undefined
        : incident()}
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
            <ObservationTabs tabs={['Система', 'Планета', 'Общины', 'Города']} selected={view()} select={setView}
              source={eventMode()} turn={p.game.last()}
            />
            <SceneView game={p.game} planet={view() === 'Планета'} creature={view() === 'Общины'} system={view() === 'Система'}
              threat={view() === eventMode() ? eventTitle() : undefined}
              detail={eventMode() && 'Под угрозой ' + (domains.filter((_, k) =>
                forecasts().some(f => f.levels[k] < society().levels[k])).join(', ').toLowerCase() || 'города')}
              emergency={view() === eventMode() && (step()?.event === 'war' || (step()?.event === 'disaster' && !eruption()))}
              caption={view() === 'Города' ? [cityName(cityPlan(p.world, p.biology).site, path())] : undefined}>
              <Show when={view() === 'Общины'}>
                <Specimen home={p.world} kind="creature" chemistry={p.chemistry}
                  hazard={eventMode() === 'Общины' ? 'split' : undefined}
                  biology={p.biology} title="Жители планеты" stage={10} phase={4}
                  intellect={p.stats.intellect} />
              </Show>
              <Show when={view() === 'Города'}>{city()}</Show>
              <Show when={view() === 'Система' || view() === 'Планета'}>
                <Planet
                  world={p.world}
                  decisions={p.chemistry}
                  stats={p.stats}
                  live
                  onHome={() => setView('Планета')} star={view() === 'Система'}
                  era={step()?.event === 'storm' && view() === 'Система' ? 'radiation'
                    : eruption() && view() === 'Планета' ? 'eruption'
                    : path().length >= 4 ? 'city' : 'biosphere'}
                />
              </Show>
            </SceneView>
            <SceneDetails
              world={p.world}
              mode={view()}
              turn={p.game.last()}
              planet={view() === 'Планета'}
              system={view() === 'Система'}
              facts={view() === 'Общины'
                ? [society().course ? governments[society().course!] : 'Совет общин']
                : undefined}
              chemistry={p.chemistry}
            >
              <Show when={view() === 'Общины'}>
                {society().levels[1] < 45
                  ? 'Окраины сомневаются, что получат помощь в беде. Дай общинам голос в совете и обеспечь семьи жильём.'
                  : 'Общины поддерживают друг друга. Вместе они могут защитить города от катастроф и подготовить экспедицию.'}
              </Show>
              <Show when={view() === 'Города'}>
                {society().levels[2] < goals()[2]
                  ? 'Мастерские заняты повседневными нуждами жителей. Для большого проекта придётся расширить производство. '
                  : 'Города уже могут снабжать жителей и одновременно выпускать детали для проекта. '}
                {society().levels[3] < goals()[3]
                  ? 'Сообщения между городами запаздывают, и мастерам трудно согласовать работу.'
                  : 'По общей сети мастера сверяют чертежи и сразу сообщают об ошибках.'}
                {society().technology !== undefined && ' Направление исследований — ' + research[society().technology!].toLowerCase() + '.'}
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
                  .map((i) => domains[i] + ' — не хватает ' + (goals()[i] - society().levels[i]))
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
                    classList={{ selected: p.game.motion.pending()?.index === i(), hazardous: p.game.showForecasts && !!forecasts()[i()]?.failure }}
                    onClick={() => act(i())}
                    aria-keyshortcuts={String(i() + 1)}
                  >
                    <span class="choice-index">{i() + 1}</span>
                    <span>
                      {action}
                      <Show when={p.game.showForecasts && forecasts()[i()]?.failure}>
                        <small class="choice-risk">
                          {domains
                            .filter((_, j) => risks(j).includes(i() + 1))
                            .join(', ') || 'Срыв экспедиции'}
                        </small>
                      </Show>
                    </span>
                    <Show when={p.game.showForecasts}><ChoiceEffects icons={icons} labels={domains} deltas={deltas(i())} /></Show>
                  </button>
                )}
              </For>
            </section>
            <div class="stats-row">
              <For each={domains}>
                {(domain, i) => (
                  <StatMeter
                    motion={p.game.motion} index={i()}
                    label={domain}
                    icon={icons[i()]}
                    target={goals()[i()]}
                    value={society().levels[i()]}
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
                      {domains[hint()!]} · {society().levels[hint()!]}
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
                    {explanations[hint()!]}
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
