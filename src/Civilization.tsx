import { createStrategicWarning } from './ui/StrategicWarning';
import { playEffect } from './soundEffects.ts';
import Neighbours from './ui/Neighbours';
import { msg, formatText } from './locales/index.ts';
import { possibleFutures, type Future } from './game/heritage';
import { alternateEnding, type Alternate } from './game/alternateEndings';
import { inheritedScores } from './game/rareEvents';
import { projectForecast } from './game/projectRecovery';
import { decisive } from './game/recovery';
import { losses, cityDisaster } from './game/journal';
import ChoiceEffects from './ui/ChoiceEffects';
import { defeatWarning, strategicRisk } from './game/warnings';
import { choiceContext, turnContext } from './game/choiceContext';
import { ObservationTabs } from './ui/Feedback';
import GamePanels from './ui/GamePanels';
import { cityName, cityPlan } from './game/settlements';
import { cityMode, crisisMode } from './game/observation';
import type { Game } from './game/createGame';
import { report } from './game/progress';
import { cityDuration, legacyEnding } from './game/civilizationLegacy';
import { projectFit, routes, projects, proposals, direction, projectStory, outcome, type Horizon } from './game/horizons';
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
import Planet, { createWeather } from './Planet';

const repairStories = [
  msg.spaceView.repair.science,
  msg.spaceView.repair.unity,
  msg.spaceView.repair.cities,
  msg.spaceView.repair.communication,
  msg.spaceView.repair.energy,
];

const explanations = [
  msg.spaceView.description.science,
  msg.spaceView.description.unity,
  msg.spaceView.description.cities,
  msg.spaceView.description.communication,
  msg.spaceView.description.energy,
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
  end: (success: boolean, reason: string, lost?: LostCity, route?: Horizon, course?: Course, variant?: Alternate, future?: Future) => void;
};
export default function Civilization(p: Props) {
  const opening = chooseCourse();
  const foundation = p.game.foundation();
  const duration = cityDuration(foundation);
  const ending = (route: Horizon) => legacyEnding(foundation, route);
  function initialSociety() {
    const state = founding(p.stats.intellect, p.stats.ecosystem, p.biology[17] === 0, p.heritage, foundation);
    return { ...state, levels: inheritedScores(state.levels, p.game.history(), 7) };
  }
  const [society, setSociety] = createSignal(p.game.city()?.society ?? initialSociety());
  const route = () => society().horizon;
  const project = () => route() && projects[route()!];
  const goals = () => project()?.goals ?? defaultGoals;
  const site = cityPlan(p.world, p.biology).site;
  const base = createMemo(() => campaign(p.world, p.heritage, society().course, site, foundation));
  const story = createMemo(() => route() ? projectStory(base(), route()!) : base().slice(0, 10));
  const [launch, setLaunch] = createSignal(p.game.city()?.launch ?? false);
  const [reserves, setReserves] = createSignal(p.game.city()?.reserves ?? 2);
  const [hint, setHint] = createSignal<number>();
  const path = () => society().path;
  const step = createMemo(() => nextCityDecision(p.world, society(), story(), site));
  const incident = () => step()?.event ?? (step()?.blackout ? 'blackout' : undefined);
  const disaster = () => step()?.event === 'disaster' ? hazard(p.world, site) : undefined;
  const eventMode = () => crisisMode(incident(), disaster());
  const eventTitle = () => step()?.blackout ?? step()?.title;
  const eruption = () => disaster() === 'eruption';
  const weather = createWeather(() => eruption() ? 'eruption' : 'clear');
  const [view, setView] = createSignal<string>(eventMode() ?? cityMode(path().length));
  const missing = createMemo(() => readiness(society().levels, goals()));
  const icons = [
    'M1 6h2v4H1zM4 3h2v10H4zM7 1h2v14H7zM10 4h2v8h-2zM13 6h2v4h-2z',
    'M8 0l8 8-8 8-8-8zm0 3L3 8l5 5 5-5zm0 3 2 2-2 2-2-2z',
    'M1 6h4v9H1zM6 1h4v14H6zM11 8h4v7h-4z',
    'M1 3h2v10H1zM4 5h2v6H4zM7 7h2v2H7zM10 5h2v6h-2zM13 3h2v10h-2z',
    'M8 0h6L9 6h5L3 16l3-7H2z',
  ];
  const alternate = createMemo(() => !step() && !missing().length
    ? alternateEnding(society(), p.stats.ecosystem, foundation, p.game.history()) : undefined);
  const futures = createMemo(() => !step() && !missing().length ? possibleFutures(p.game.history(), route()) : []);
  const futureAt = (i: number) => futures()[i - (alternate() ? 2 : 1)];
  const actions = createMemo(() => {
    const decision = step();
    if (decision) return decision.options.map((o) => o[0]);
    if (!missing().length) {
      const first = ending(route()!)?.action ?? project()!.action;
      const extra = alternate();
      return [first, ...(extra ? [msg.alternate[extra].action] : []), ...futures().map(id => msg.futures[id].action)];
    }
    if (!reserves()) return [msg.spaceView.finish];
    return missing().map((i) => p.game.showForecasts ? repairs[i] + ' (+' + repairGain(society(), i) + ')' : repairs[i]);
  });
  const comparison = createMemo(() => step()?.project === 'horizon'
    ? routes[society().direction!].map(route => projectFit(route, society().levels)) : []);
  const forecasts = createMemo(() => {
    const decision = step();
    const turns = p.game.civilTurns();
    const window = p.game.rewardWindow(7, turns);
    if (decision) return decision.options.map((_, i) => {
      const next = advance(society(), decision, i);
      // The star can brighten before the solar power decision. Allow its
      // maximum possible output until all common decisions are complete.
      const routeBase = next.horizon ? base() :
        campaign({ ...p.world, sunlight: 2 }, p.heritage, next.course, site, foundation);
      return projectForecast(p.world, routeBase, next, reserves(), window, turns + 1);
    });
    return reserves() ? missing().map(k =>
      projectForecast(p.world, base(), repair(society(), k), reserves() - 1)) : [];
  });
  function impact(next: number[], before: number[]) {
    return next.flatMap((v, k) => {
      const d = v - before[k];
      return d ? [domains[k] + ' ' + (d > 0 ? '+' : '') + d] : [];
    }).join(' · ') || msg.spaceView.unchanged;
  }
  const critical = (j: number) => society().levels[j] < goals()[j] &&
    decisive(forecasts(), o => !!o.failure, o => o.risks.includes(j));
  const timedOut = () => p.world.remaining <= duration;
  const { risk, Warning, grouped } = createStrategicWarning(p.game.showForecasts, () => !step() || comparison().length || timedOut()
    ? undefined : strategicRisk(domains, forecasts().map((o, i) => ({
      lost: !!o.failure, early: !o.next.failure, risks: o.risks, deltas: deltas(i),
    })), p.game.showForecasts));
  function warning(i: number) {
    if (timedOut()) return defeatWarning(p.game.showForecasts, [], msg.decisions.timeout);
    if (grouped(i)) return;
    const forecast = forecasts()[i];
    const risks = forecast?.failure ? forecast.risks : !step() && !reserves() ? missing() : [];
    if (forecast?.failure || risks.length) return defeatWarning(p.game.showForecasts, risks.map(j => domains[j]));
  }
  function deltas(i: number) {
    if (timedOut()) return [];
    const before = society();
    const next = forecasts()[i]?.next ?? before;
    return next.levels.map((v, j) =>
      v - before.levels[j]);
  }
  function explanation(i: number) {
    const decision = step();
    if (warning(i) || comparison().length) return;
    if (!decision) return missing().length ? choiceContext(7, deltas(i)) : undefined;
    if (decision.project === 'technology' && i === 2) return;
    if (decision.vote || (decision.mandate && i === 3)) return decision.why?.[i];
    const option = decision.options[i];
    if (option) return turnContext(7, decision.why?.[i], option[1], deltas(i)) ?? msg.choiceContext.unchanged;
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
    const future = futureAt(i);
    const variant = i === 1 ? alternate() : undefined;
    const forecast = forecasts()[i];
    const next = forecast?.next;
    const note = decision?.options[i][2] ?? '';
    if (decision) {
      p.game.log(decision.title + ' · ' + label + ' — ' + (note || impact(next.levels, before.levels)), cityDisaster(decision.event, decision.blackout),
        decision.project || decision.vote || (decision.mandate && i === 3) ? 'decision' : undefined, losses(before.levels, next.levels));
    } else if (missing().length && reserves()) {
      p.game.log(formatText(msg.journal.preparation, { repair: repairs[missing()[i]] }));
    } else if (!future) {
      p.game.log(formatText(msg.journal.finale, { action: label, title: variant ? msg.alternate[variant].title : (ending(route()!)?.title ?? project()!.title) }), undefined, 'decision');
    }
    if (!p.spendTime(label)) return;
    if (forecast?.failure && !next.failure) {
      p.game.setLast(report(label, note, duration, domains, before.levels, next.levels,
        msg.spaceView.advice.repair, decision?.title ?? project()?.title));
      const incident = next.horizon && forecast.risks[0] === 3 ? 'signal' : 'grounded';
      p.end(false, forecast.failure, { society: next, incident });
      return;
    }
    if (decision) {
      const lost = next.levels.findIndex((v,k) => !v && k !== 3);
      const mode = eventMode() ?? cityMode(before.path.length);
      p.game.setLast({ ...report(label, note, duration, domains, before.levels, next.levels,
        lost < 0 ? msg.spaceView.advice.unity :
        formatText(msg.spaceView.advice.reserve, { domain: domains[lost] }), decision.title),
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
      if (decision.vote?.[i] === 'surrender') {
        p.game.setCity({ society: next, reserves: reserves(), launch: false });
        return p.end(true, msg.alternate.lastOrder.text, undefined, 'machines', next.course, 'lastOrder');
      }
      if (step()?.event === 'disaster' && hazard(p.world, site) === 'meteor') p.game.playImpact('meteor');
    } else if (!missing().length) {
      if (future) return p.end(true, msg.futures[future].text, undefined, route(), before.course, undefined, future);
      if (variant) return p.end(true, msg.alternate[variant].text, undefined, route(), before.course, variant);
      if (route() !== 'flight') {
        p.end(true, outcome(before), undefined, route(), before.course);
        return;
      }
      playEffect('launch');
      setLaunch(true);
    } else if (!reserves()) {
      p.game.setLast(report(label, '', duration, domains, before.levels, before.levels,
        msg.spaceView.advice.repair, project()?.title));
      p.end(
        false,
        formatText(msg.spaceView.projectFailed, { project: project()!.title, resources: missing().map(k => formatText(msg.spaceView.progress, { domain: domains[k], current: before.levels[k], target: goals()[k] })).join(', ') }),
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
      setSociety(next);
      p.game.setLast({ ...report(label, repairStories[k], duration, domains, before.levels, society().levels), mode: msg.tabs.cities });
      setReserves((v) => v - 1);
    }
    p.game.setCity({society: society(), reserves: reserves(), launch: launch()});
    if (launch()) window.scrollTo(0, 0);
  }
  onMount(() => {
    function key(e: KeyboardEvent) {
      if (!document.querySelector('.control-panel')?.getClientRects().length) return;
      if (document.querySelector('dialog[open]') || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || !/^\d$/.test(e.key)) return;
      act(Number(e.key) - 1);
    }
    window.addEventListener('keydown', key);
    onCleanup(() => window.removeEventListener('keydown', key));
  });
  const city = () => (
    <Skyline
      government={foundation?.charter?.kind}
      biology={p.biology}
      incident={eruption() || eventMode() === msg.tabs.communities || step()?.event === 'storm' ? undefined
        : incident()}
      world={p.world}
      levels={society().levels}
      damage={society().damage}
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
            government={foundation?.charter?.kind}
            biology={p.biology}
            world={p.world}
            levels={society().levels}
            damage={society().damage}
            path={path()}
            launch={() => p.end(true, outcome(society()), undefined, 'flight', society().course)}
          />
        </div>
      }
    >
      <section class="play-screen civilization">
        <GamePanels turn={p.game.last()}>
          <section class="world-panel">
            <ObservationTabs tabs={[msg.tabs.system, msg.tabs.planet, msg.tabs.communities, msg.tabs.cities]} selected={view()} select={setView}
              sound={eruption() ? 'eruption' : disaster() === 'tsunami' || disaster() === 'flood' ? 'flood' : incident() === 'storm' ? 'flare' : undefined}
              subject={cityMode(path().length)} obscured={!!p.game.scene()} source={eventMode()} turn={p.game.last()}
            />
            <SceneView game={p.game} planet={view() === msg.tabs.planet} creature={view() === msg.tabs.communities} system={view() === msg.tabs.system}
              emergency={view() === eventMode() && (step()?.event === 'war' || (step()?.event === 'disaster' && !eruption()))}
              caption={view() === msg.tabs.cities ? [p.game.names().civilization,
                cityName(cityPlan(p.world, p.biology).site, path()),
                ...(route() === 'flight' ? [`${msg.naming.labels.ship} «${p.game.names().ship}»`] : [])] : undefined}>
              <Show when={view() === msg.tabs.communities}>
                <Specimen home={p.world} kind="creature" chemistry={p.chemistry}
                  hazard={eventMode() === msg.tabs.communities ? 'split' : undefined}
                  biology={p.biology} title={msg.spaceView.residents} stage={10} phase={4}
                  intellect={p.stats.intellect} />
              </Show>
              <Show when={view() === msg.tabs.cities}>{city()}</Show>
              <Show when={view() === msg.tabs.system || view() === msg.tabs.planet}>
                <Planet
                  world={p.world} life={p.game.surface()} weather={weather()}
                  decisions={p.chemistry}
                  stats={p.stats}
                  live
                  onHome={() => setView(msg.tabs.planet)} star={view() === msg.tabs.system}
                  era={step()?.event === 'storm' && view() === msg.tabs.system ? 'radiation'
                    : eruption() && view() === msg.tabs.planet ? 'eruption'
                    : path().length >= 4 ? 'city' : 'biosphere'}
                />
              </Show>
            </SceneView>
            <SceneDetails life={p.game.surface()}
              event={view() === eventMode() ? { title: eventTitle()!, story: step()!.story } : undefined}
              sceneStory={!incident() && view() === cityMode(path().length) ? step()?.story : undefined}
              infoTitle={view() === msg.tabs.communities ? msg.sceneView.aboutCommunities : msg.sceneView.aboutCities}
              world={p.world}
              mode={view()}
              turn={p.game.last()}
              planet={view() === msg.tabs.planet}
              system={view() === msg.tabs.system}
              facts={view() === msg.tabs.communities
                ? [society().course ? governments[society().course!] : msg.spaceView.council]
                : undefined}
              chemistry={p.chemistry}
            >
              <Show when={view() === msg.tabs.communities}>
                {society().levels[1] < 45
                  ? msg.spaceView.unityLow
                  : msg.spaceView.unityHigh}
              </Show>
              <Show when={view() === msg.tabs.cities}>
                {society().levels[2] < goals()[2]
                  ? msg.spaceView.workshopsBusy
                  : msg.spaceView.citiesReady}
                {society().levels[3] < goals()[3]
                  ? msg.spaceView.signalsWeak
                  : msg.spaceView.networkReady}
                {society().technology !== undefined && formatText(msg.spaceView.research, { research: research[society().technology!].toLowerCase() })}
              </Show>
            </SceneDetails>
            <Show when={view() === msg.tabs.communities && p.heritage && (!p.heritage?.isolated || p.game.rediscovery())}>
              <Neighbours game={p.game} stage={10} mind={p.heritage} />
            </Show>
          </section>
          <StoryPanel legacy={step()?.legacy} title={eventTitle()}
            prompts={[opening, technology, direction, ...proposals, ...story()]}
            question={
              step()?.question ??
              (alternate() || futures().length ? msg.alternate.question : !missing().length ? msg.spaceView.launchReady : reserves() ? msg.spaceView.missing : msg.spaceView.suspended)
            }
          >
            <p class="stage-copy">
              {step()?.story ??
                (!missing().length
                  ? (alternate() ? msg.alternate[alternate()!].reason : msg.spaceView.goalsReached)
                  : reserves()
                    ? (reserves() === 2 ? msg.spaceView.twoRepairs : msg.spaceView.oneRepair)
                      + (p.game.showForecasts ? ' ' + msg.spaceView.repairHelp : '')
                    : msg.spaceView.outOfTime)}
            </p>
            <Show when={path().length === 9 && (path()[7] === 1 || path()[4] === 2)}>
              <p class="world-risk">
                {path()[7] === 1 ? msg.spaceView.storageWarning : ''}
                {path()[4] === 2 ? msg.spaceView.networkWarning : ''}
              </p>
            </Show>
            <Show when={!step() && missing().length}>
              <p class="world-risk">
                {missing()
                  .map((i) => formatText(msg.spaceView.shortfall, { domain: domains[i], amount: (goals()[i] - society().levels[i]) }))
                  .join(' · ')}
              </p>
            </Show>
          </StoryPanel>
          <aside class="control-panel">
            <Warning />
            <section class="decision-area choices" aria-labelledby="decision-prompt">
              <For each={actions()}>
                {(action, i) => (
                  <button
                    class="choice"
                    classList={{ selected: p.game.motion.pending()?.index === i(), hazardous: !!warning(i()) }}
                    onClick={() => act(i())}
                    aria-keyshortcuts={String(i() + 1)}
                  >
                    <span class="choice-index">{i() + 1}</span>
                    <span>
                      {action}
                      <Show when={explanation(i())}>{text => <small class="choice-why">{text()}</small>}</Show>
                      <Show when={step()?.project === 'technology' && i() === 2}>
                        <small class="technology-benefit">{msg.paths.researchChoice.choice3.benefit}</small>
                      </Show>
                      <Show when={comparison()[i()]}>{fit =>
                        <small class="project-fit">
                          <b>{msg.projectFit[fit().rating]}</b> · {fit().priorities.map(({i, goal}) => domains[i] + ' ' + goal).join(' · ')}
                        </small>
                      }</Show>
                      <Show when={warning(i())}>{risk => <small class="choice-risk">{risk()}</small>}</Show>
                    </span>
                    <Show when={p.game.showForecasts && !comparison().length}><ChoiceEffects icons={icons} labels={domains} highlighted={hint()} deltas={deltas(i())} hazardous={!!warning(i())} /></Show>
                  </button>
                )}
              </For>
            </section>
            <div class="stats-row" aria-label={msg.decisions.indicators}>
              <For each={domains}>
                {(domain, i) => (
                  <StatMeter
                    motion={p.game.motion} index={i()}
                    critical={critical(i())}
                    label={domain}
                    description={explanations[i()]} change={p.game.last()?.deltas?.[i()]}
                    icon={icons[i()]}
                    target={goals()[i()]}
                    value={society().levels[i()]}
                    open={hint() === i()}
                    onToggle={() => setHint(hint() === i() ? undefined : i())}
                    onClose={() => setHint(undefined)}
                  />
                )}
              </For>
              <Show when={!risk() && domains.some((_, j) => critical(j))}>
                <p class="stat-warning" role="status">{msg.statMeter.warning}</p>
              </Show>
            </div>
          </aside>
        </GamePanels>
      </section>
    </Show>
  );
}
