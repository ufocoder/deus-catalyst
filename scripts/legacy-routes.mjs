import { cityDuration } from '../src/game/civilizationLegacy.ts';
import { replayCommunity } from '../src/game/flightCheck.ts';
import { firstSettlement, foundationStory, settle } from '../src/game/foundation.ts';
import { ambitions, civilizationStory, fateStory, startFate } from '../src/game/civilizations.ts';
import { livingStrategies, foundationStrategy, fateStrategies, previewVictory } from '../src/game/preview.ts';
import { settlementPlan } from '../src/game/settlements.ts';
import { routes } from '../src/game/horizons.ts';
import { systemAt } from '../src/world.ts';

export function checkPaths({ id, name, home, cell, path }) {
  const start = replayCommunity(home, cell, path, name);
  if (!start) throw Error(id);
  const { mind, community, body, stats, age, index } = start;
  const results = [];
  for (const [way, strategy] of Object.entries({ ...livingStrategies, engineer: foundationStrategy })) {
    let town = firstSettlement(mind, community);
    const story = foundationStory(settlementPlan(home, body).medium, mind, town.charter, name);
    let elapsed = age;
    for (const key of strategy) {
      const turn = settle(town, civilizationStory(story, mind, town), Number(key) - 1);
      if (turn.failure) throw Error([id, way, town.choices.length, turn.next.scores, turn.failure].join(' '));
      town = turn.next;
      elapsed += turn.duration;
    }
    if (town.way !== way) throw Error(id + ' ' + way);
    if (way === 'engineer') {
      for (const horizon of routes.flat()) {
        const { society, entries } = previewVictory(systemAt(home, index, elapsed), stats, body, mind, horizon, town);
        if (elapsed + entries.length * cityDuration(town) >= home.lifetime) throw Error(id + horizon);
        results.push({ way, goal: horizon, mind, community, town, final: society });
      }
    } else {
      for (const [i, goal] of ambitions[way].entries()) {
        let fate = startFate(town, way, mind);
        for (const key of fateStrategies[i]) {
          const turn = settle(fate, fateStory(fate, mind), Number(key) - 1);
          if (turn.failure) throw Error([id, way, goal, fate.choices.length, turn.next.scores, turn.failure].join(' '));
          fate = { ...turn.next, path: way };
        }
        if (elapsed + fate.choices.length * cityDuration(town) >= home.lifetime) throw Error(id + goal);
        results.push({ way, goal, mind, community, town, final: fate });
      }
    }
  }
  return results;
}
