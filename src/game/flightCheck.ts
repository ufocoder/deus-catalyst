import { freshLegacy } from './formLegacy.ts';
import { evolvedForm } from './formTraits.ts';
import { culturalLessons, inheritedSense } from './culture.ts';
import { civilizationStory } from './civilizations.ts';
import { type IceForm, iceForm, iceNiche, iceForms, creatureHabitat, creatureForm, hasPhotosynthesis, rockShelters } from '../morphology.ts';
import { projects, projectStory } from './horizons.ts';
import { advance, campaign, founding, nextCityDecision, readiness, repair } from '../society.ts';
import { cellTurns, anatomyPath, evolutionFor, feedingGrounds, successionTurn, survivorChoices } from '../scenarios/evolution.ts';
import { movementStep } from '../scenarios/movement.ts';
import { systemAt, type World } from '../world.ts';
import { awaken, curriculum, learn, mindPath, type Mind } from './mind.ts';
import { isolated, neighbourHistory, survivingLineage } from './neighbours.ts';
import { firstSettlement, foundationStory, settle } from './foundation.ts';
import { cityPlan, settlementPlan } from './settlements.ts';
import { cityDuration } from './civilizationLegacy.ts';
import { meet, socialStory, organize } from './community.ts';
import { cityStrategy, societyStrategy, foundationStrategy, cultureStrategy } from './preview.ts';
import { initialPopulation, resolveTurn } from './turn.ts';
import type { Choice, Stats } from './types.ts';

export type FirstCell = { age: number; stats: Stats; chemistry: number[] };

// A successful replay proves reachability. Failed probes do not prove impossibility.
export const cellStrategy = '2113232121211322122211211';
export const creatureStrategy = '2112112112223231221213111111';
// The fixed preview system has an ice ocean on its fifth orbit.
// Keep all choices outside body formation and the ice niche on the reference route.
export function iceStrategy(id: IceForm) {
  const cells = [...cellStrategy];
  const creatures = [...creatureStrategy];
  const index = iceForms.indexOf(id);
  cells[15] = id === 'iceBorer' || id === 'lightWeaver' ? '1' : '3';
  cells[24] = id === 'crystalCrab' || id === 'lightWeaver' ? '2' : '1';
  creatures[12] = String(iceNiche + 1);
  creatures[13] = String(index % 3 + 1);
  return { cells: cells.join(''), creatures: creatures.join('') };
}

const strategies = [
  cellStrategy + creatureStrategy,
  '2113232121211321122211211' + creatureStrategy,
];

// Optional census observer keeps planet selection free of simulation overhead.
type Observer = (chapter: number, world: ReturnType<typeof systemAt>, stats: Stats, body: number[], event?: string) => void;

// Replay the common history before comparing the six civilization paths.
export function replayAwakening(home: World, cell: FirstCell, strategy: string, requiredForm?: string, observe?: Observer) {
  let age = cell.age;
  let stats = { ...cell.stats, ...initialPopulation(cell.stats, home.biosphere) };
  let biology: number[] = [];
  const lineage: Choice[] = [];
  let changed = false;
  let route = evolutionFor(home, stats.ecosystem);
  for (let i = 0; i < route.length; i++) {
    if (i === feedingGrounds) route = evolutionFor(home, stats.ecosystem);
    if (i === successionTurn) {
      const event = survivingLineage(home, anatomyPath(biology), neighbourHistory(route, lineage).known);
      if (event) {
        changed = true;
        biology = survivorChoices(biology, event.successor.path);
        route = evolutionFor(home, stats.ecosystem, { neighbourPlan: 'pair' });
      }
    }
    const base = route[i];
    const world = systemAt(home, cell.chemistry.length + i, age);
    const step = movementStep(base, home, anatomyPath(biology), world, cell.chemistry);
    const choice = step.choices[Number(strategy[i]) - 1];
    if (!choice) return false;
    lineage.push(choice);
    const result = resolveTurn({ world, episode: 2, step, stats, chemistry: cell.chemistry, biology }, choice);
    age = Math.round((age + result.elapsed) * 1e6) / 1e6;
    if (result.reason || age >= home.lifetime) return false;
    stats = result.stats;
    biology = result.biology;
    if (observe && i + 1 >= cellTurns) observe(i + 1 === cellTurns ? 2 : 3,
      systemAt(home, cell.chemistry.length + Math.max(i, cellTurns), age), stats, anatomyPath(biology), step.era ?? step.hazard);
  }
  const body = anatomyPath(biology);
  if (requiredForm && (changed || creatureForm(home, body) !== requiredForm)) return false;
  const alone = changed || isolated(home) || route[feedingGrounds].neighbourPlan === 'single';
  const affinity = alone ? undefined : neighbourHistory(route, lineage);
  const mind: Mind = { ...awaken(stats, mindPath(home, body), affinity), ...freshLegacy(evolvedForm(home, body)) };
  mind.ice = iceForm(home, body);
  mind.habitat = creatureHabitat(home, body);
  mind.sense = inheritedSense(body);
  mind.isolated = alone;
  mind.displacedRivals = body[17] === 2;
  mind.photosynthesis = hasPhotosynthesis(home, body);
  mind.shelters = rockShelters(home, body);
  return { age, stats, body, mind, index: cell.chemistry.length + route.length - 1 };
}

export function replayCommunity(home: World, cell: FirstCell, strategy: string, requiredForm?: string, observe?: Observer) {
  const start = replayAwakening(home, cell, strategy, requiredForm, observe);
  if (!start) return false;
  let { age, mind } = start;
  const lessons = curriculum(mind.path, home.kind, mind.isolated, true, undefined, mind.habitat);
  for (const i of lessons.keys()) {
    const lesson = culturalLessons(lessons, mind)[i];
    const turn = learn(mind, lesson, Number(cultureStrategy[i]) - 1, i === lessons.length - 1);
    age = Math.round((age + turn.duration) * 1e6) / 1e6;
    if (turn.failure || age >= home.lifetime) return false;
    observe?.(4, systemAt(home, start.index, age), start.stats, start.body, lesson.event ?? (lesson.scarcity ? 'hunger' : undefined));
    mind = turn.next;
  }
  let community = meet(mind, home.terrainSeed & 3);
  for (const key of societyStrategy) {
    const turn = organize(community, socialStory(community, mind), Number(key) - 1);
    age = Math.round((age + turn.duration) * 1e6) / 1e6;
    if (turn.failure || age >= home.lifetime) return false;
    observe?.(5, systemAt(home, start.index, age), start.stats, start.body);
    community = turn.next;
  }
  return { ...start, age, mind, community };
}

export function canLaunch(home: World, cell: FirstCell, routes: readonly string[] = strategies, requiredForm?: string, observe?: Observer) {
  return routes.some(strategy => {
    const start = replayCommunity(home, cell, strategy, requiredForm, observe);
    if (!start) return false;
    const { stats, body, mind, community, index } = start;
    let age = start.age;
    let foundation = firstSettlement(mind, community);
    const settlements = foundationStory(settlementPlan(home, body).medium, mind, foundation.charter, creatureForm(home, body));
    for (const key of foundationStrategy) {
      const turn = settle(foundation, civilizationStory(settlements, mind, foundation), Number(key) - 1);
      age = Math.round((age + turn.duration) * 1e6) / 1e6;
      if (turn.failure || age >= home.lifetime) return false;
      observe?.(6, systemAt(home, index, age), stats, body);
      foundation = turn.next;
    }

    const world = systemAt(home, index, age);
    // Pick the first course, research direction and project, including their turns.
    const story = projectStory(campaign(world, mind, 'union', cityPlan(world, body).site, foundation), 'flight');
    let society = founding(stats.intellect, stats.ecosystem, body[17] === 0, mind, foundation);
    const duration = cityDuration(foundation);
    let reserves = 2;
    while (age < home.lifetime) {
      const decision = nextCityDecision(systemAt(home, index, age), society, story);
      age = Math.round((age + duration) * 1e6) / 1e6;
      if (age >= home.lifetime) return false;
      if (decision) observe?.(7, systemAt(home, index, age), stats, body);
      if (decision) {
        society = advance(society, decision, cityStrategy(decision, society.path.length, 'flight'));
        if (society.failure) return false;
      } else {
        const [missing] = readiness(society.levels, projects.flight.goals);
        if (missing === undefined) return true;
        if (!reserves) return false;
        observe?.(7, systemAt(home, index, age), stats, body);
        society = repair(society, missing);
        reserves--;
      }
    }
    return false;
  });
}
