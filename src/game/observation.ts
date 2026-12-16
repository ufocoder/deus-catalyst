import { settlementStart } from './mindPeriods.ts';
import type { Era, Step, View } from './types';
import type { Report } from './progress';

import type { World } from '../world';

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
  if (era === 'comet' || era === 'eruption') return 'planet';
  if (era === 'radiation') return undefined;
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

export function focusAfterTurn(action: ObservationMode, next: {
  era?: Era;
  impact?: boolean;
  stellarWarning?: boolean;
  influence?: { danger: boolean };
  planetWarning?: boolean;
}): ObservationMode {
  if ((action === 'cell' || action === 'creature') && !next.impact) return action;
  const event = eventMode(next.era);
  if (event) return event;
  if (next.impact) return 'planet';
  if (next.influence?.danger) return 'tidal' in next.influence ? 'planet' : 'star';
  if (next.planetWarning) return 'planet';
  return next.stellarWarning ? 'star' : action;
}

export function mindMode(index: number, scarcity?: boolean, expanded = true) {
  if (scarcity) return 'Группа';
  return index >= (expanded ? settlementStart : 8) ? 'Поселение' : index >= 2 ? 'Группа' : 'Существо';
}

export function crisisMode(event?: string) {
  switch (event) {
    case 'disaster': return 'Планета';
    case 'storm': return 'Система';
    case 'coalition':
    case 'council': return 'Общины';
    case 'war': return 'Города';
  }
}

export function decisionText(turn: Pick<Report, 'label' | 'note'>) {
  const label = turn.label.trim();
  if (/^(Ожидать|Не вмешиваться)/i.test(label)) return 'На этот раз всё шло своим чередом.';
  const sentence = turn.note.match(/^[^.!?]+[.!?]/)?.[0];
  if (/\d/.test(label)) return sentence && !/\d/.test(sentence) ? sentence : 'Решение принято.';
  const action = 'Твой выбор — «' + label.replace(/\.+$/, '') + '».';
  return sentence && !/\d/.test(sentence) && action.length + sentence.length < 82
    ? action + ' ' + sentence : action;
}
