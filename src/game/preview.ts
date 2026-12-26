import { legacyNote } from './formLegacy.ts';
import { iceForms, type IceForm } from '../morphology.ts';
import { futurePreview, futures, type Future } from './heritage.ts';
import { ambitions, type Destiny, type LivingWay } from './civilizations.ts';
import { msg, formatText } from '../locales/index.ts';
import { alternateRoutes, isAlternate, type Alternate } from './alternateEndings.ts';
import { legacyEnding } from './civilizationLegacy.ts';
import { losses, cityDisaster, type JournalRecord } from './journal.ts';
import { advance, domains, campaign, founding, nextCityDecision, readiness, repair, repairs, type Decision } from '../society.ts';
import type { FormId } from './formTraits.ts';
import type { playableSystem } from './lifeChance.ts';
import type { System } from '../world.ts';
import { projects, projectStory, routes, type Horizon } from './horizons.ts';
import type { Mind } from './mind.ts';
import type { Foundation } from './foundation.ts';
import { cityPlan } from './settlements.ts';
import { episodeNumbers, type EpisodeNumber, type Stats } from './types.ts';

export const societyStrategy = '1333121223313231';
export const cultureStrategy = '2213111121311121232132221';
export const livingStrategies: Record<LivingWay, string> = {
  eco: '1123231211223323', bio: '1222121111223323', nomad: '1322221313223331',
  info: '2312121212121113', sym: '3123231231123333',
};
export const fateStrategies = ['12133112121', '21133312231', '32123212131', '42133112121', '52133112121'];
export const livingPaths = Object.keys(ambitions) as LivingWay[];
export const destinies = Object.keys(msg.culture.destinies) as Destiny[];
export const mindStrategy = '2213111121211131232112211';
export const communityStrategy = '1333122223213231';
export const foundationStrategy = '2232122231321231';
export type PreviewResult = 'complete' | Horizon;

export type TestRoute = {
  home: ReturnType<typeof playableSystem>;
  path: string;
  form: FormId;
};

export type Preview = { mindRoll?: number; route?: TestRoute; ice?: IceForm; future?: Future; way?: LivingWay; destiny?: Destiny; episode?: EpisodeNumber; result?: PreviewResult; alternate?: Alternate };

export function debugEnabled(params: URLSearchParams) {
  return params.get('debug') === '1';
}

export function readPreview(params: URLSearchParams): Preview {
  if (!debugEnabled(params)) return {};
  const preview = previewTarget(params);
  const ice = iceForms.find(id => id === params.get('ice'));
  return preview.episode && ice ? { ...preview, ice } : preview;
}

function previewTarget(params: URLSearchParams): Preview {
  let episode = episodeNumbers.find(n => String(n) === params.get('episode'));
  const value = params.get('result');
  if (episode === 7) {
    const future = futures.find(id => value === id);
    if (future) return { episode, future, result: futurePreview[future] };
    const destiny = destinies.find(id => value === 'nature-' + id);
    const candidates = livingPaths.filter(id => destiny ? ambitions[id].includes(destiny) : !value);
    const way = candidates.find(id => id === params.get('way')) ?? (destiny ? candidates[0] : undefined);
    if (way) return { episode, way, ...(destiny && { destiny }) };
  }
  if (episode === 7 && isAlternate(value)) return { episode, result: alternateRoutes[value], alternate: value };
  const victory = routes.flat().find(route => route === value);
  if ((episode === 5 || episode === 6) && victory) episode = 7; // Preserve links to existing finale previews.
  const result: PreviewResult | undefined = episode === 7
    ? victory
    : episode && value === 'complete' ? 'complete' : undefined;
  return { episode, result };
}

// Offset the energy demand of large cities with local workshops and efficient grids.
export function cityStrategy(step: Decision, turn: number, horizon: Horizon) {
  if (step.event || step.project === 'course') return 0;
  if (step.project === 'technology') return 2;
  if (step.project) {
    const field = routes.findIndex(pair => pair.some(route => route === horizon));
    return step.project === 'direction' ? field : routes[field].findIndex(route => route === horizon);
  }
  if (turn < 10) return turn === 3 || turn === 4 ? 1 : 0;
  const plans = {
    flight: '001000', wanderers: '000101', seeds: '001001',
    digital: '002002', contact: '020201', machines: '010000',
  };
  return Number(plans[horizon][turn - 10]);
}

// Follow the same decisions as a player so the journal, elapsed time and turn count agree.
export function previewVictory(world: System, stats: Stats, biology: readonly number[], mind: Mind, horizon: Horizon, foundation?: Foundation, alternate?: Alternate, future?: Future) {
  const site = cityPlan(world, biology).site;
  const story = projectStory(campaign(world, mind, 'union', site, foundation), horizon);
  let society = founding(stats.intellect, stats.ecosystem, biology[17] === 0, mind, foundation);
  const entries: JournalRecord[] = [];
  const order = alternate === 'lastOrder';
  const plan = '0110000200033032';
  while (true) {
    const step = nextCityDecision(world, society, story, site);
    if (!step || step.vote) break;
    const index = order && step.project === 'technology' ? 1
      : order && !step.project && !step.event ? Number(plan[society.path.length])
      : cityStrategy(step, society.path.length, horizon);
    const [label, , note] = step.options[index];
    const next = advance(society, step, index);
    entries.push({ text: step.title + ' · ' + label + ' — ' + [note, legacyNote(society, next, 'city', domains)].filter(Boolean).join(' '), disaster: cityDisaster(step.event, step.blackout),
      loss: losses(society.levels, next.levels), milestone: step.project ? 'decision' : undefined });
    society = next;
    if (society.failure) throw new Error(society.failure);
  }
  const project = projects[horizon];
  for (let n = 0; n < 2; n++) {
    const [missing] = readiness(society.levels, project.goals);
    if (missing === undefined) break;
    entries.push({ text: formatText(msg.journal.preparation, { repair: repairs[missing] }) });
    society = repair(society, missing);
  }
  if (readiness(society.levels, project.goals).length) throw new Error('Unfinished preview: ' + horizon);
  if (order) {
    const vote = nextCityDecision(world, society, story, site);
    const choice = vote?.vote?.indexOf('surrender') ?? -1;
    if (!vote || choice < 0) throw new Error('Unreachable last order in preview');
    society = advance(society, vote, choice);
  }
  const ending = future ? msg.futures[future] : alternate ? msg.alternate[alternate] : legacyEnding(foundation, horizon);
  entries.push({ text: formatText(msg.journal.finale, { action: (ending?.action ?? project.action), title: (ending?.title ?? project.title) }), milestone: 'decision' });
  return { society, entries };
}
