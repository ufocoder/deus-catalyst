import { msg } from '../locales/index.ts';
import type { Era, Step, View, Stats, Stat } from './types';
import type { Report } from './turnReport';

import type { World } from '../world';
import type { hazard } from '../crises';

export type Impact = 'comet' | 'meteor' | 'fragments';

export function impactFor(kind: World['kind'], episode: 1 | 2, step: number, era: Era | undefined, choice: number): Impact | undefined {
  if (episode === 2) {
    if (era !== 'comet') return;
    if (choice === 1) return 'fragments';
    if (choice === 2) return 'comet';
    return;
  }
  if (step === 0 && choice === 2 && kind !== 'giant') return 'meteor';
  if (step === 3 && choice === 0) return 'comet';
  if (step === 3 && choice === 1 && kind === 'rocky') return 'fragments';
}

type ObservationMode = View | 'star';

export function hasCellScene(step?: Step) {
  return step?.scene === 'cell' || step?.scene === 'lineage';
}

// A newly mounted episode already starts on the subject of its first question.
export function turnFocus<T extends string>(
  tabs: readonly T[], subject: T, threat?: T, previousTabs?: readonly T[],
): T {
  if (threat && tabs.includes(threat)) return threat;
  const unlocked = previousTabs && tabs.find(tab => !previousTabs.includes(tab));
  return unlocked ?? subject;
}

const hazards = {
  debris: { tab: 'star', title: msg.hazards.debris },
  escape: { tab: 'planet', title: msg.hazards.escape },
  freeze: { tab: 'planet', title: msg.hazards.freeze },
  impurities: { tab: 'cell', title: msg.hazards.impurities },
  competition: { tab: 'cell', title: msg.hazards.competition },
  predator: { tab: 'cell', title: msg.hazards.predator },
  tear: { tab: 'cell', title: msg.hazards.tear },
  epidemic: { tab: 'creature', title: msg.hazards.epidemic },
} as const;

// Use the same event for the warning, focus and animation, even if
// a neighbouring planet also affects the current decision.
export function observationHazard(
  step: Step,
  influence?: { danger: boolean; debris?: boolean },
  warning?: { title: string; escape?: boolean; freeze?: boolean },
) {
  const effect = step.hazard ?? (warning?.escape ? 'escape' : warning?.freeze ? 'freeze'
    : influence?.debris ? 'debris' : undefined);
  if (!effect) return;
  const {tab,title} = hazards[effect];
  return {effect, tab, title: step.hazard === 'freeze' ? step.title : title};
}

export function lifeStage(steps: readonly Step[], index: number) {
  // Environmental events temporarily change the subject, not the organism.
  for (let i = index; i >= 0; i--) {
    const mode = steps[i]?.view;
    if (mode === 'cell' || mode === 'creature') return mode;
  }
  return 'cell' as const;
}

// The next prompt may concern a different subject even though nothing happened to it.
export function animationSubject(completed: View, life: 'cell' | 'creature', era: Era): View | undefined {
  // A new hazard belongs to its observation tab, never to the preceding choice's cutscene.
  if (era === 'comet' || era === 'eruption' || era === 'radiation') return undefined;
  return completed === 'planet' ? 'planet' : life;
}

export function canBlendFrames(previous: View, next: View) {
  // Every frame has planet data, but only matching life stages can crossfade.
  return next === 'planet' || previous === next;
}

export function eventMode(era?: Era): ObservationMode | undefined {
  if (era === 'radiation') return 'star';
  if (era) return 'planet';
}

// A flare or eruption is observed at its source, but the response changes the species.
export function decisionMode(episode: 1 | 2, era: Era | undefined, subject: View): ObservationMode {
  if (episode === 2 && (era === 'radiation' || era === 'eruption')) return 'creature';
  return eventMode(era) ?? subject;
}

export function observationEra(era: Era, view: ObservationMode): Era {
  if (era === 'comet' || era === 'eruption' || era === 'radiation') {
    return view === eventMode(era) ? era : 'biosphere';
  }
  return era;
}

export function eventSource(era?: Era, influence?: { danger: boolean }, planetWarning?: boolean) {
  const event = eventMode(era);
  if (event) return event;
  if (influence?.danger) return 'tidal' in influence ? 'planet' : 'star';
  if (planetWarning) return 'planet';
}

export function mindMode(index: number, scarcity?: boolean) {
  if (scarcity) return msg.tabs.group;
  return index >= 2 ? msg.tabs.group : msg.tabs.creature;
}

export function cityMode(completed: number) {
  return completed < 3 ? msg.tabs.communities : msg.tabs.cities;
}

export function crisisMode(event?: string, disaster?: ReturnType<typeof hazard>) {
  switch (event) {
    case 'disaster':
      // Plumes are drawn on the globe. Waves, fractures and storms cross the skyline.
      return !disaster || disaster === 'eruption' ? msg.tabs.planet : msg.tabs.cities;
    case 'storm': return msg.tabs.system;
    case 'migration':
    case 'coalition':
    case 'council': return msg.tabs.communities;
    case 'shortage':
    case 'war':
    case 'blackout': return msg.tabs.cities;
  }
}

// A skipped turn has no authored outcome. Describe the largest actual change,
// including the effects of the environment and limits on each stat.
const drift: Record<Stat, [string, string]> = {
  energy: [msg.observation.drift.energy.decrease, msg.observation.drift.energy.increase],
  concentration: [msg.observation.drift.concentration.decrease, msg.observation.drift.concentration.increase],
  complexity: [msg.observation.drift.complexity.decrease, msg.observation.drift.complexity.increase],
  stability: [msg.observation.drift.stability.decrease, msg.observation.drift.stability.increase],
  vitality: [msg.observation.drift.vitality.decrease, msg.observation.drift.vitality.increase],
  mutability: [msg.observation.drift.mutability.decrease, msg.observation.drift.mutability.increase],
  ecosystem: [msg.observation.drift.ecosystem.decrease, msg.observation.drift.ecosystem.increase],
  intellect: [msg.observation.drift.intellect.decrease, msg.observation.drift.intellect.increase],
};

export function driftText(before: Stats, after: Stats, visible: readonly { id: Stat }[]) {
  let largest = 0;
  let text = msg.observation.unchanged;
  for (const { id } of visible) {
    const delta = after[id] - before[id];
    if (Math.abs(delta) <= largest) continue;
    largest = Math.abs(delta);
    text = drift[id][delta > 0 ? 1 : 0];
  }
  return text;
}

export function decisionText(turn: Pick<Report, 'note'>) {
  // Older saves can include numerical bonuses after the narrative.
  const sentences = turn.note.match(/[^.!?。！？]+[.!?。！？]*/g) ?? [];
  return sentences.filter(sentence => !/\d/.test(sentence)).join('').trim();
}
