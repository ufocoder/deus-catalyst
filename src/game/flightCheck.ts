import { culturalLessons, inheritedSense } from './culture.ts';
import { civilizationStory } from './civilizations.ts';
import { creatureHabitat, creatureForm, hasPhotosynthesis, rockShelters } from '../morphology.ts';
import { projects, projectStory } from './horizons.ts';
import { advance, campaign, founding, nextCityDecision, readiness, repair } from '../society.ts';
import { anatomyPath, evolutionFor, feedingGrounds, successionTurn, survivorChoices } from '../scenarios/evolution.ts';
import { movementStep } from '../scenarios/movement.ts';
import { systemAt, type World } from '../world.ts';
import { awaken, curriculum, learn, mindPath } from './mind.ts';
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
const strategies = [
  cellStrategy + creatureStrategy,
  '2113232121211321122211211' + creatureStrategy,
];

export function canLaunch(home: World, cell: FirstCell) {
  return strategies.some(strategy => {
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
    }

    const body = anatomyPath(biology);
    const alone = changed || isolated(home) || route[feedingGrounds].neighbourPlan === 'single';
    const affinity = alone ? undefined : neighbourHistory(route, lineage);
    let mind = awaken(stats, mindPath(home, body), affinity);
    mind.habitat = creatureHabitat(home, body);
    mind.sense = inheritedSense(body);
    mind.isolated = alone;
    mind.displacedRivals = body[17] === 2;
    mind.photosynthesis = hasPhotosynthesis(home, body);
    mind.shelters = rockShelters(home, body);
    const lessons = curriculum(mind.path, home.kind, alone);
    for (const i of lessons.keys()) {
      const lesson = culturalLessons(lessons, mind)[i];
      const turn = learn(mind, lesson, Number(cultureStrategy[i]) - 1, i === lessons.length - 1);
      age = Math.round((age + turn.duration) * 1e6) / 1e6;
      if (turn.failure || age >= home.lifetime) return false;
      mind = turn.next;
    }
    let community = meet(mind, home.terrainSeed & 3);
    for (const key of societyStrategy) {
      const turn = organize(community, socialStory(community, mind), Number(key) - 1);
      age = Math.round((age + turn.duration) * 1e6) / 1e6;
      if (turn.failure || age >= home.lifetime) return false;
      community = turn.next;
    }
    let foundation = firstSettlement(mind, community);
    const settlements = foundationStory(settlementPlan(home, body).medium, mind, foundation.charter, creatureForm(home, body));
    for (const key of foundationStrategy) {
      const turn = settle(foundation, civilizationStory(settlements, mind, foundation), Number(key) - 1);
      age = Math.round((age + turn.duration) * 1e6) / 1e6;
      if (turn.failure || age >= home.lifetime) return false;
      foundation = turn.next;
    }

    const index = cell.chemistry.length + route.length - 1;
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
      if (decision) {
        society = advance(society, decision, cityStrategy(decision, society.path.length, 'flight'));
        if (society.failure) return false;
      } else {
        const [missing] = readiness(society.levels, projects.flight.goals);
        if (missing === undefined) return true;
        if (!reserves) return false;
        society = repair(society, missing);
        reserves--;
      }
    }
    return false;
  });
}
