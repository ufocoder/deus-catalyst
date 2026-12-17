import { cityDisaster, type JournalRecord } from './journal.ts';
import { advance, campaign, founding, nextCityDecision, readiness, repair, repairs } from '../society.ts';
import type { System } from '../world.ts';
import { projects, projectStory, routes, type Horizon } from './horizons.ts';
import type { Mind } from './mind.ts';
import { cityPlan } from './settlements.ts';
import type { Stats } from './types.ts';

export const mindStrategy = '2213111121211131232112211';
export const episodeNumbers = [1, 2, 3, 4, 5] as const;
export type EpisodeNumber = typeof episodeNumbers[number];
export type PreviewResult = 'complete' | Horizon;

export type Preview = { episode?: EpisodeNumber; result?: PreviewResult };

export function readPreview(params: URLSearchParams): Preview {
  const episode = episodeNumbers.find(n => String(n) === params.get('episode'));
  const value = params.get('result');
  const result: PreviewResult | undefined = episode === 5
    ? routes.flat().find(route => route === value)
    : episode && value === 'complete' ? 'complete' : undefined;
  return { episode, result };
}

// Follow the same decisions as a player so the journal, elapsed time and turn count agree.
export function previewVictory(world: System, stats: Stats, biology: readonly number[], mind: Mind, horizon: Horizon) {
  const field = routes.findIndex(pair => pair.some(route => route === horizon));
  const proposal = routes[field].findIndex(route => route === horizon);
  const story = projectStory(campaign(world, mind, 'union', cityPlan(world, biology).site), horizon);
  let society = founding(stats.intellect, stats.ecosystem, biology[17] === 0, mind);
  const entries: JournalRecord[] = [];
  while (true) {
    const step = nextCityDecision(world, society, story);
    if (!step) break;
    const index = step.project === 'direction' ? field : step.project === 'horizon' ? proposal : 0;
    const [label, , note] = step.options[index];
    entries.push({ text: step.title + ' · ' + label + ' — ' + note, disaster: cityDisaster(step.event) });
    society = advance(society, step, index);
    if (society.failure) throw new Error(society.failure);
  }
  const project = projects[horizon];
  for (let n = 0; n < 2; n++) {
    const [missing] = readiness(society.levels, project.goals);
    if (missing === undefined) break;
    entries.push({ text: 'Подготовка · ' + repairs[missing] });
    society = repair(society, missing);
  }
  if (readiness(society.levels, project.goals).length) throw new Error('Unfinished preview: ' + horizon);
  entries.push({ text: 'Финал · ' + project.action + ' — ' + project.caption });
  return { society, entries };
}
