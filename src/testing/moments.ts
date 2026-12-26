import { createRoot, untrack } from 'solid-js';
import { createGame, type Game } from '../game/createGame';
import { chemistryStrategy } from '../game/lifeChance';
import { cellTurns } from '../scenarios/evolution';
import { culturalLessons } from '../game/culture';
import { mindOptions } from '../game/scoreRecovery';
import { inheritedScores, nextDiscovery, nextQuest } from '../game/rareEvents';
import { cityStrategy, cultureStrategy, societyStrategy, foundationStrategy, livingStrategies, fateStrategies, type TestRoute } from '../game/preview';
import type { Way } from '../game/civilizations';
import type { EpisodeNumber } from '../game/types';
import { msg } from '../locales/index';
import { advance, campaign, founding, nextCityDecision } from '../society';
import { cityPlan } from '../game/settlements';
import { cityDuration } from '../game/civilizationLegacy';
import { projectStory, type Horizon } from '../game/horizons';
import { projectForecast } from '../game/projectRecovery';
import { resolveCityTurn } from '../game/cityTurn';
import { cityMode } from '../game/observation';

export type Scenario = { episode: EpisodeNumber; route: TestRoute; way: Way; project: Horizon; ambition?: number; branch: number; mindRoll?: number };
export type Moment = { kind: 'event' | 'mini'; label: string; turn: number; id: string };

// Stop before committing the selected decision. Encounters can share a turn
// with both a trial and an ordinary question, in GameScreen's display order.
export function walk(g: Game, scenario: Scenario, target?: Moment, observe?: (moment: Moment) => void) {
  const { episode, route, way, project, branch } = scenario;
  const moments: Moment[] = [];
  let chapter = 1, turn = 0;
  function stop(id: string, label: string, kind: Moment['kind'] = 'event') {
    if (chapter !== episode) return false;
    moments.push({ id, label, turn, kind });
    observe?.(moments[moments.length - 1]);
    return target?.id === id && target.turn === turn && target.label === label;
  }
  function interrupts() {
    const trial = g.trial();
    if (trial) {
      if (stop(trial, msg.trials[trial].title, 'mini')) return true;
      g.finishTrial(0);
    }
    const event = g.rare();
    if (event) {
      if (stop('rare-' + event.id, event.copy.title)) return true;
      const available = event.options.map((_, i) => i).filter(i => !event.blocked[i]);
      const choice = chapter === episode && available.includes(branch) ? branch : available[0];
      g.acceptDiscovery(choice);
      if (g.rare()) throw Error('Недоступный ответ на встречу');
    }
    const tradition = g.tradition();
    if (tradition) {
      if (stop(tradition, msg.tradition[tradition], 'mini')) return true;
      // Remember the call so that the sixth chapter can answer it.
      g.finishTradition(tradition === 'call' ? { kind: 'call', rhythm: '010' } : undefined);
    }
    return false;
  }
  function play(keys: string, title: () => string, act: (index: number) => void) {
    g.startEpisode();
    for (turn = 0; turn < keys.length; turn++) {
      if (g.deathCause() || g.catastrophe()) {
        if (chapter === episode) return true;
        throw Error(g.deathCause() || 'Смена вида');
      }
      if (interrupts() || stop('step', title())) return true;
      act(Number(keys[turn]) - 1);
    }
    return chapter === episode;
  }
  function run() {
    for (const keys of [chemistryStrategy, route.path.slice(0, cellTurns), route.path.slice(cellTurns)]) {
      if (chapter === 2) g.beginEpisodeTwo();
      if (chapter === 3) g.beginCreatures();
      if (play(keys, () => g.current().title, i => {
        const choice = g.current().choices[i];
        if (!choice) throw Error('Недоступный выбор');
        g.choose(choice);
      })) return;
      if (g.screen() !== ['','legacy','organism','ending'][chapter]) throw Error('Эволюция не завершена');
      chapter++;
    }
    if (g.currentForm() !== route.form) throw Error('Форма изменилась');
    g.beginMind();
    const initial = g.initialMind();
    const lessons = g.mindCurriculum(initial);
    const mind = () => g.mind() ?? initial;
    const steps = () => culturalLessons(lessons, mind());
    if (play(cultureStrategy, () => steps()[turn].title, i => {
      const state = mind(), list = steps();
      const option = mindOptions(state, list, g.rewardWindow(4, turn))[i];
      g.applyMind({ state, step: list[turn], turn: option, length: list.length });
    })) return;
    if (mind().choices.length !== lessons.length || g.deathCause()) throw Error('Разум не развит');
    chapter = 5;
    g.beginCommunity(mind());
    if (play(episode === 5 && branch === 3 ? '3' + societyStrategy.slice(1) : societyStrategy, () => g.meetings()[turn].title, g.applyCommunity)) return;
    if (g.community()?.choices.length !== g.meetings().length || g.deathCause()) throw Error('Общество не сформировано');
    chapter = 6;
    g.beginFoundation();
    if (play(way === 'engineer' ? foundationStrategy : livingStrategies[way],
      () => g.settlements()[turn].title, g.applySettlement)) return;
    if (g.foundation()?.choices.length !== g.settlements().length || g.foundation()?.way !== way || g.deathCause())
      throw Error('Путь цивилизации недоступен');
    chapter = 7;
    g.beginCivilization();
    if (way !== 'engineer') {
      play(fateStrategies[scenario.ambition ?? 0], () => g.finalStory()[turn].title, g.applyFate);
      return;
    }
    g.startEpisode();
    const foundation = g.foundation();
    const site = cityPlan(g.planet(), g.biology()).site;
    const start = founding(g.stats().intellect, g.stats().ecosystem, g.biology()[17] === 0, g.heritage(), foundation);
    for (turn = 0; turn < 40; turn++) {
      if (interrupts()) return;
      const city = g.city() ?? { society: { ...start, levels: inheritedScores(start.levels, g.history(), 7) }, reserves: 2, launch: false };
      const { society, reserves } = city;
      const world = g.planet();
      const base = campaign(world, g.heritage(), society.course, site, foundation);
      const story = society.horizon ? projectStory(base, society.horizon) : base.slice(0, 10);
      const step = nextCityDecision(world, society, story, site);
      if (!step || stop('step', step.blackout ?? step.title) || step.vote) return;
      const index = cityStrategy(step, society.path.length, project);
      const label = step.options[index][0];
      const next = advance(society, step, index);
      const routeBase = next.horizon ? base : campaign({ ...world, sunlight: 2 }, g.heritage(), next.course, site, foundation);
      const forecast = projectForecast(world, routeBase, next, reserves, g.rewardWindow(7, turn), turn + 1);
      const result = resolveCityTurn(city, { kind: 'decision', label, step, index, forecast },
        cityDuration(foundation), cityMode(society.path.length));
      if (!g.applyCityTurn(label, result) || result.ending) return;
    }
  }
  run();
  if (target && !moments.some(m => m.id === target.id && m.turn === target.turn && m.label === target.label))
    throw Error('Событие недоступно на этом маршруте');
  return moments;
}

export function initialPreview(scenario: Scenario) {
  return { episode: 1 as const, route: scenario.route, mindRoll: scenario.mindRoll };
}

export function availableMoments(scenario: Scenario) {
  return untrack(() => createRoot(dispose => {
    try {
      return walk(createGame(initialPreview(scenario), undefined, 'normal', true), scenario);
    } finally { dispose(); }
  }));
}

export function catalogue(config: Omit<Scenario, 'branch'>) {
  const { episode, route, way } = config;
  const branches: { branch?: number; mindRoll?: number }[] = [{}];
  // Each roll is possible in rollMindEvents. Include visitors and both alternative disasters.
  if (episode === 4) branches.push({ mindRoll: .1 }, { mindRoll: .9 });
  if (Number.isFinite(nextQuest(route.home, episode, 0))) branches.push({ branch: 1 });
  const first = nextDiscovery(route.home, episode, 0);
  if ((episode !== 7 || way === 'engineer') && Number.isFinite(nextDiscovery(route.home, episode, first))) branches.push({ branch: 2 });
  // A different opening can prevent an earlier discovery occupying the memory slot.
  if (episode === 5) branches.push({ branch: 3 });
  const options = new Map<string, { scenario: Scenario; moment: Moment }>();
  for (const branch of branches) {
    const scenario = { ...config, branch: 0, ...branch };
    for (const moment of availableMoments(scenario)) {
      const key = [moment.turn, moment.id, moment.label].join('/');
      if (!options.has(key)) options.set(key, { scenario, moment });
    }
  }
  return [...options.values()].sort((a,b) => a.moment.turn - b.moment.turn);
}
