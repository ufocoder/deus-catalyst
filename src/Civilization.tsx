import { ScienceText } from './ui/Glossary';
import { legacyNote } from './game/formLegacy.ts';
import { ChoiceLabel, createStrategicWarning } from './ui/StrategicWarning';
import { playEffect } from './soundEffects.ts';
import Neighbours from './ui/Neighbours';
import { msg, formatText } from './locales/index.ts';
import { possibleFutures } from './game/heritage';
import { alternateEnding } from './game/alternateEndings';
import { inheritedScores } from './game/rareEvents';
import { projectForecast } from './game/projectRecovery';
import { decisive } from './game/recovery';
import { endingActions, resolveCityTurn, type CityAction } from './game/cityTurn';
import ChoiceEffects from './ui/ChoiceEffects';
import { defeatWarning, strategicRisk } from './game/warnings';
import { choiceContext, turnContext } from './game/choiceContext';
import { ObservationTabs } from './ui/Feedback';
import GamePanels from './ui/GamePanels';
import { cityName, cityPlan } from './game/settlements';
import { cityMode, crisisMode } from './game/observation';
import type { Game } from './game/createGame';
import { cityDuration, legacyEnding } from './game/civilizationLegacy';
import { projectFit, routes, projects, proposals, direction, projectStory, outcome } from './game/horizons';
import { governments, chooseCourse, technology, research, repairGain } from './game/paths';
import StoryPanel from './ui/StoryPanel';
import { SceneView, SceneDetails } from './ui/SceneView';
import { hazard } from './crises';
import StatMeter from './ui/StatMeter';
import { createMemo, createSignal, For, Show, onMount, onCleanup } from 'solid-js';
import { advance, campaign, domains, founding, goals as defaultGoals, nextCityDecision, readiness, repair, repairs } from './society';
import Planet, { createWeather } from './Planet';
import Specimen from './Specimen';
import Skyline from './Skyline';

const explanations = [
  msg.spaceView.description.science,
  msg.spaceView.description.unity,
  msg.spaceView.description.cities,
  msg.spaceView.description.communication,
  msg.spaceView.description.energy,
];

export default function Civilization({ game }: { game: Game }) {
  const opening = chooseCourse();
  const foundation = game.foundation();
  const duration = cityDuration(foundation);
  function initialCity() {
    const { intellect, ecosystem } = game.stats();
    const state = founding(intellect, ecosystem, game.biology()[17] === 0, game.heritage(), foundation);
    const society = { ...state, levels: inheritedScores(state.levels, game.history(), 7) };
    return { society, reserves: 2, launch: false };
  }
  // Before the first decision the city has no entry in the save yet.
  const initial = game.city() ?? initialCity();
  const state = () => game.city() ?? initial;
  const society = () => state().society;
  const launch = () => state().launch;
  const reserves = () => state().reserves;
  const route = () => society().horizon;
  const project = () => route() && projects[route()!];
  const goals = () => project()?.goals ?? defaultGoals;
  const site = cityPlan(game.planet(), game.biology()).site;
  const base = createMemo(() => campaign(game.planet(), game.heritage(), society().course, site, foundation));
  const story = createMemo(() => route() ? projectStory(base(), route()!) : base().slice(0, 10));
  const [hint, setHint] = createSignal<number>();
  const path = () => society().path;
  const step = createMemo(() => nextCityDecision(game.planet(), society(), story(), site));
  const incident = () => step()?.event ?? (step()?.blackout ? 'blackout' : undefined);
  const disaster = () => step()?.event === 'disaster' ? hazard(game.planet(), site) : undefined;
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
    ? alternateEnding(society(), game.stats().ecosystem, foundation, game.history()) : undefined);
  const futures = createMemo(() => !step() && !missing().length ? possibleFutures(game.history(), route()) : []);
  const comparison = createMemo(() => step()?.project === 'horizon'
    ? routes[society().direction!].map(route => projectFit(route, society().levels)) : []);
  const actions = createMemo<CityAction[]>(() => {
    const decision = step();
    if (decision) {
      const turns = game.civilTurns();
      const window = game.rewardWindow(7, turns);
      return decision.options.map(([label], index) => {
        const next = advance(society(), decision, index);
        // Allow the star to brighten before the solar power decision.
        const routeBase = next.horizon ? base() :
          campaign({ ...game.planet(), sunlight: 2 }, game.heritage(), next.course, site, foundation);
        const forecast = projectForecast(game.planet(), routeBase, next, reserves(), window, turns + 1);
        return { kind: 'decision', label, step: decision, index, forecast };
      });
    }
    if (!missing().length) {
      const primary = legacyEnding(foundation, route()!) ?? project()!;
      return endingActions(primary, alternate(), futures());
    }
    if (!reserves()) return [{ kind: 'shortfall', label: msg.spaceView.finish, title: project()!.title, missing: missing() }];
    return missing().map(domain => ({
      kind: 'repair', domain,
      label: game.showForecasts ? repairs[domain] + ' (+' + repairGain(society(), domain) + ')' : repairs[domain],
      forecast: projectForecast(game.planet(), base(), repair(society(), domain), reserves() - 1),
    }));
  });
  const forecasts = createMemo(() => actions().flatMap(action => 'forecast' in action ? [action.forecast] : []));
  const critical = (j: number) => society().levels[j] < goals()[j] &&
    decisive(forecasts(), o => !!o.failure, o => o.risks.includes(j));
  const timedOut = () => game.planet().remaining <= duration;
  const { risk, Warning, grouped } = createStrategicWarning(game.showForecasts, () => !step() || comparison().length || timedOut()
    ? undefined : strategicRisk(domains, forecasts().map((o, i) => ({
      lost: !!o.failure, early: !o.next.failure, risks: o.risks, deltas: deltas(i),
    })), game.showForecasts));
  function warning(i: number) {
    if (timedOut()) return defeatWarning(game.showForecasts, [], msg.decisions.timeout);
    if (grouped(i)) return;
    const forecast = forecasts()[i];
    const risks = forecast?.failure ? forecast.risks : !step() && !reserves() ? missing() : [];
    if (forecast?.failure || risks.length) return defeatWarning(game.showForecasts, risks.map(j => domains[j]));
  }
  function deltas(i: number) {
    if (timedOut()) return [];
    const before = society();
    const next = forecasts()[i]?.next ?? before;
    return next.levels.map((v, j) =>
      v - before.levels[j]);
  }
  function explanation(i: number) {
    const why = context(i);
    const next = forecasts()[i]?.next;
    const note = game.showForecasts && step() && next && legacyNote(society(), next, 'city', domains);
    return note ? [why, note].filter(Boolean).join(' · ') : why;
  }
  function context(i: number) {
    const decision = step();
    if (comparison().length) return;
    if (!decision) return missing().length ? choiceContext(7, deltas(i)) : undefined;
    if (decision.project === 'technology' && i === 2) return;
    if (decision.vote || (decision.mandate && i === 3)) return decision.why?.[i];
    const option = decision.options[i];
    if (option) return turnContext(7, decision.why?.[i], option[1], deltas(i)) ?? msg.choiceContext.unchanged;
  }
  function act(i: number) {
    const action = actions()[i];
    if (!action || launch() || game.panel() || game.scene()) return;
    setHint(undefined);
    game.motion.play(i, deltas(i), () => {
      const mode = eventMode() ?? cityMode(path().length);
      const turn = resolveCityTurn(state(), action, duration, mode);
      if (!game.applyCityTurn(action.label, turn) || turn.ending) return;
      if (turn.city?.launch) {
        playEffect('launch');
        window.scrollTo(0, 0);
      } else if (action.kind === 'decision' && disaster() === 'meteor') {
        game.playImpact('meteor');
      }
    });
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
      biology={game.biology()}
      incident={eruption() || eventMode() === msg.tabs.communities || step()?.event === 'storm' ? undefined
        : incident()}
      world={game.planet()}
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
            biology={game.biology()}
            world={game.planet()}
            levels={society().levels}
            damage={society().damage}
            path={path()}
            launch={() => game.finishCivilization({ success: true, reason: outcome(society()), society: society() })}
          />
        </div>
      }
    >
      <section class="play-screen civilization">
        <GamePanels turn={game.last()}>
          <section class="world-panel">
            <ObservationTabs tabs={[msg.tabs.system, msg.tabs.planet, msg.tabs.communities, msg.tabs.cities]} selected={view()} select={setView}
              sound={eruption() ? 'eruption' : disaster() === 'tsunami' || disaster() === 'flood' ? 'flood' : incident() === 'storm' ? 'flare' : undefined}
              subject={cityMode(path().length)} obscured={!!game.scene()} source={eventMode()} turn={game.last()}
            />
            <SceneView game={game} planet={view() === msg.tabs.planet} creature={view() === msg.tabs.communities} system={view() === msg.tabs.system}
              emergency={view() === eventMode() && (step()?.event === 'war' || (step()?.event === 'disaster' && !eruption()))}
              caption={view() === msg.tabs.cities ? [game.names().civilization,
                cityName(site, path()),
                ...(route() === 'flight' ? [`${msg.naming.labels.ship} «${game.names().ship}»`] : [])] : undefined}>
              <Show when={view() === msg.tabs.communities}>
                <Specimen home={game.planet()} kind="creature" chemistry={game.decisions()}
                  hazard={eventMode() === msg.tabs.communities ? 'split' : undefined}
                  biology={game.biology()} title={msg.spaceView.residents} stage={10} phase={4}
                  intellect={game.stats().intellect} />
              </Show>
              <Show when={view() === msg.tabs.cities}>{city()}</Show>
              <Show when={view() === msg.tabs.system || view() === msg.tabs.planet}>
                <Planet
                  world={game.planet()} life={game.surface()} weather={weather()}
                  decisions={game.decisions()}
                  stats={game.stats()}
                  live
                  onHome={() => setView(msg.tabs.planet)} star={view() === msg.tabs.system}
                  era={step()?.event === 'storm' && view() === msg.tabs.system ? 'radiation'
                    : eruption() && view() === msg.tabs.planet ? 'eruption'
                    : path().length >= 4 ? 'city' : 'biosphere'}
                />
              </Show>
            </SceneView>
            <SceneDetails life={game.surface()}
              event={view() === eventMode() ? { title: eventTitle()!, story: step()!.story } : undefined}
              sceneStory={!incident() && view() === cityMode(path().length) ? step()?.story : undefined}
              infoTitle={view() === msg.tabs.communities ? msg.sceneView.aboutCommunities : msg.sceneView.aboutCities}
              world={game.planet()}
              mode={view()}
              turn={game.last()}
              planet={view() === msg.tabs.planet}
              system={view() === msg.tabs.system}
              facts={view() === msg.tabs.communities
                ? [society().course ? governments[society().course!] : msg.spaceView.council]
                : undefined}
              chemistry={game.decisions()}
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
            <Show when={view() === msg.tabs.communities && game.heritage() && (!game.heritage()?.isolated || game.rediscovery())}>
              <Neighbours game={game} stage={10} mind={game.heritage()} />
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
              <ScienceText text={step()?.story ??
                (!missing().length
                  ? (alternate() ? msg.alternate[alternate()!].reason : msg.spaceView.goalsReached)
                  : reserves()
                    ? (reserves() === 2 ? msg.spaceView.twoRepairs : msg.spaceView.oneRepair)
                      + (game.showForecasts ? ' ' + msg.spaceView.repairHelp : '')
                    : msg.spaceView.outOfTime)} />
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
                    classList={{ selected: game.motion.pending()?.index === i(), hazardous: !!warning(i()) }}
                    onClick={() => act(i())}
                    aria-keyshortcuts={String(i() + 1)}
                  >
                    <span class="choice-index">{i() + 1}</span>
                    <span>
                      <ChoiceLabel label={action.label} warning={warning(i())} />
                      <Show when={explanation(i())}>{text => <small class="choice-why">{text()}</small>}</Show>
                      <Show when={step()?.project === 'technology' && i() === 2}>
                        <small class="technology-benefit">{msg.paths.researchChoice.choice3.benefit}</small>
                      </Show>
                      <Show when={comparison()[i()]}>{fit =>
                        <small class="project-fit">
                          <b>{msg.projectFit[fit().rating]}</b> · {fit().priorities.map(({i, goal}) => domains[i] + ' ' + goal).join(' · ')}
                        </small>
                      }</Show>
                    </span>
                    <Show when={game.showForecasts && !comparison().length}><ChoiceEffects icons={icons} labels={domains} highlighted={hint()} deltas={deltas(i())} hazardous={!!warning(i())} /></Show>
                  </button>
                )}
              </For>
            </section>
            <div class="stats-row" aria-label={msg.decisions.indicators}>
              <For each={domains}>
                {(domain, i) => (
                  <StatMeter
                    motion={game.motion} index={i()}
                    critical={critical(i())}
                    label={domain}
                    description={explanations[i()]} change={game.last()?.deltas?.[i()]}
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
