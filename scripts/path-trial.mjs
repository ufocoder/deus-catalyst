import { firstSettlement, foundationStory, settle } from '../src/game/foundation.ts';
import { ambitions, civilizationStory, fateStory, startFate } from '../src/game/civilizations.ts';
import { livingStrategies, foundationStrategy, fateStrategies, cityStrategy } from '../src/game/preview.ts';
import { settlementPlan, cityPlan } from '../src/game/settlements.ts';
import { routes, projectStory, projects } from '../src/game/horizons.ts';
import { systemAt } from '../src/world.ts';
import { founding, nextCityDecision, campaign, advance, readiness, repair } from '../src/society.ts';

export function pathTrial({ home, name }, start, way, n, changes, encounter) {
  const { mind, community, body, stats } = start;
  const pick = (index, key) => changes[index] ?? Number(key) - 1;
  let town = firstSettlement(mind, community);
  const story = foundationStory(settlementPlan(home, body).medium, mind, town.charter, name);
  for (const [i, key] of [...(livingStrategies[way] ?? foundationStrategy)].entries()) {
    if (encounter) town.scores = encounter(6, i, town.scores, town.choices);
    const choice = i < 2 ? Number(key) - 1 : pick(41 + i, key);
    const turn = settle(town, civilizationStory(story, mind, town), choice);
    if (turn.failure) return { episode: 6, risks: turn.risks };
    town = turn.next;
  }
  if (way !== 'engineer') {
    let fate = startFate(town, way, mind);
    for (const [i, key] of [...fateStrategies[n % ambitions[way].length]].entries()) {
      if (encounter) fate.scores = encounter(7, i, fate.scores, fate.choices);
      const turn = settle(fate, fateStory(fate, mind), i ? pick(57 + i, key) : Number(key) - 1);
      if (turn.failure) return { episode: 7, risks: turn.risks };
      fate = turn.next;
    }
  } else {
    const world = systemAt(home, start.index, start.age);
    const horizon = routes.flat()[n % routes.flat().length];
    const plan = projectStory(campaign(world, mind, 'union', cityPlan(world, body).site, town), horizon);
    let s = founding(stats.intellect, stats.ecosystem, body[17] === 0, mind, town);
    for (;;) {
      if (encounter) s.levels = encounter(7, s.path.length, s.levels, s.path);
      const decision = nextCityDecision(world, s, plan);
      if (!decision) break;
      const fallback = cityStrategy(decision, s.path.length, horizon);
      const altered = changes[57 + s.path.length];
      s = advance(s, decision, !decision.project && !decision.event && decision.options[altered] ? altered : fallback);
      if (s.failure) return { episode: 7, risks: [] };
    }
    for (let i = 0; i < 2; i++) {
      const [missing] = readiness(s.levels, projects[horizon].goals);
      if (missing === undefined) break;
      s = repair(s, missing);
    }
    const risks = readiness(s.levels, projects[horizon].goals);
    if (risks.length) return { episode: 7, risks };
  }
  return { episode: 8, risks: [] };
}
