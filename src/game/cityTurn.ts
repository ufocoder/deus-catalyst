import { legacyNote } from './formLegacy.ts';
import { formatText, msg } from '../locales/index.ts';
import { domains, repairs, type Decision, type Society, type LostCity } from '../society.ts';
import type { Alternate } from './alternateEndings.ts';
import type { Future } from './heritage.ts';
import { outcome, projects } from './horizons.ts';
import { cityDisaster, losses, type JournalRecord } from './journal.ts';
import { report, type Report } from './turnReport.ts';
import type { projectForecast } from './projectRecovery.ts';

export type City = { society: Society; reserves: number; launch: boolean };
export type CivilizationResult =
  | { success: true; reason: string; society?: Society; alternate?: Alternate; future?: Future }
  | { success: false; reason: string; lost?: LostCity };

type Forecast = ReturnType<typeof projectForecast>;
export type CityAction =
  | { kind: 'decision'; label: string; step: Decision; index: number; forecast: Forecast }
  | { kind: 'repair'; label: string; domain: number; forecast: Forecast }
  | { kind: 'shortfall'; label: string; title: string; missing: number[] }
  | { kind: 'finish'; label: string; title: string; alternate?: Alternate }
  | { kind: 'future'; label: string; future: Future };

// The choice carries its ending. Unlocking an extra option must never shift
// the meaning of the other buttons, including keyboard shortcuts.
export function endingActions(primary: { action: string; title: string }, alternate: Alternate | undefined, futures: Future[]): CityAction[] {
  const actions: CityAction[] = [{ kind: 'finish', label: primary.action, title: primary.title }];
  if (alternate) {
    const { action, title } = msg.alternate[alternate];
    actions.push({ kind: 'finish', label: action, title, alternate });
  }
  for (const future of futures) actions.push({ kind: 'future', label: msg.futures[future].action, future });
  return actions;
}

export type CityTurn = {
  record?: JournalRecord;
  last?: Report;
  city?: City;
  ending?: CivilizationResult;
};

function impact(next: number[], before: number[]) {
  return next.flatMap((value, i) => {
    const delta = value - before[i];
    return delta ? [domains[i] + ' ' + (delta > 0 ? '+' : '') + delta] : [];
  }).join(' · ') || msg.spaceView.unchanged;
}

function collapse(society: Society, step: Decision): LostCity['incident'] {
  if (society.events.war === 2) return 'war';
  const [science, unity, cities] = society.levels;
  if (!cities) return step.event ?? 'grounded';
  if (!science || !unity) return 'coalition';
  return 'blackout';
}

function shortfall(society: Society, missing: number[]) {
  const { title, goals } = projects[society.horizon!];
  const resources = missing.map(i => formatText(msg.spaceView.progress, {
    domain: domains[i], current: society.levels[i], target: goals[i],
  })).join(', ');
  return formatText(msg.spaceView.projectFailed, { project: title, resources });
}

const repairStories = msg.spaceView.repair;
const repairNotes = [repairStories.science, repairStories.unity, repairStories.cities, repairStories.communication, repairStories.energy];
const shortfallIncidents: LostCity['incident'][] = ['coalition', 'coalition', 'grounded', 'signal', 'blackout'];

type FinalAction = Extract<CityAction, { kind: 'finish' | 'shortfall' | 'future' }>;

function finishProject(city: City, action: FinalAction, duration: number): CityTurn {
  const { society } = city;
  const { label } = action;
  if (action.kind === 'future') {
    const { future } = action;
    return { ending: { success: true, society, future, reason: msg.futures[future].text } };
  }
  const record: JournalRecord = {
    text: formatText(msg.journal.finale, { action: label, title: action.title }),
    milestone: 'decision',
  };
  if (action.kind === 'shortfall') {
    const incident = shortfallIncidents[action.missing[0]];
    const last = report({
      label, note: '', duration, advice: msg.spaceView.advice.repair, event: action.title,
    }, domains, society.levels, society.levels);
    const reason = shortfall(society, action.missing);
    return { record, last, ending: { success: false, reason, lost: { society, incident } } };
  }
  const { alternate } = action;
  if (!alternate && society.horizon === 'flight') return { record, city: { ...city, launch: true } };
  const reason = alternate ? msg.alternate[alternate].text : outcome(society);
  return { record, ending: { success: true, society, alternate, reason } };
}

// Use the exact state that produced the warning and the animated deltas.
// The controller commits it only if the star survives this turn.
export function resolveCityTurn(city: City, action: CityAction, duration: number, mode: string): CityTurn {
  if (!('forecast' in action)) return finishProject(city, action, duration);
  const { society, reserves } = city;
  const { label } = action;
  const title = society.horizon && projects[society.horizon].title;
  const advice = msg.spaceView.advice;

  const { next, failure, risks } = action.forecast;
  let record: JournalRecord;
  let note = '';
  if (action.kind === 'decision') {
    const { step, index } = action;
    note = [step.options[index][2], legacyNote(society, next, 'city', domains)].filter(Boolean).join(' ');
    const disaster = cityDisaster(step.event, step.blackout);
    record = {
      text: step.title + ' · ' + label + ' — ' + (note || impact(next.levels, society.levels)),
      disaster,
      milestone: step.project || step.vote || (step.mandate && index === 3) ? 'decision' : undefined,
      ...(disaster && { loss: losses(society.levels, next.levels) }),
    };
  } else {
    record = { text: formatText(msg.journal.preparation, { repair: repairs[action.domain] }) };
  }

  if (failure && !next.failure) {
    const incident = next.horizon && risks[0] === 3 ? 'signal' : 'grounded';
    const event = action.kind === 'decision' ? action.step.title : title;
    return {
      record,
      last: report({ label, note, duration, advice: advice.repair, event }, domains, society.levels, next.levels),
      ending: { success: false, reason: failure, lost: { society: next, incident } },
    };
  }
  if (action.kind === 'repair') {
    return {
      record,
      last: report({ label, note: repairNotes[action.domain], duration, mode: msg.tabs.cities }, domains, society.levels, next.levels),
      city: { ...city, society: next, reserves: reserves - 1 },
    };
  }

  const lost = next.levels.findIndex((value, i) => !value && i !== 3);
  const tip = lost < 0 ? advice.unity : formatText(advice.reserve, { domain: domains[lost] });
  const last = report({ label, note, duration, advice: tip, event: action.step.title, mode }, domains, society.levels, next.levels);
  if (next.failure) {
    const incident = collapse(next, action.step);
    return { record, last, ending: { success: false, reason: next.failure, lost: { society: next, incident } } };
  }
  const updated = { ...city, society: next };
  if (action.step.vote?.[action.index] === 'surrender') {
    return { record, last, city: updated,
      ending: { success: true, society: next, alternate: 'lastOrder', reason: msg.alternate.lastOrder.text } };
  }
  return { record, last, city: updated };
}
