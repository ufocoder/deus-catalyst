import type { Era, Step, View } from './types';
import type { Report } from './progress';

// These choices trigger an impact or a debris shower on the young planet.
export function hasImpact(choices: readonly number[]) {
  return (choices.length === 1 && choices[0] === 2) ||
    (choices.length === 4 && (choices[3] === 0 || choices[3] === 1));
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
  const event = eventMode(next.era);
  if (event) return event;
  if (next.impact) return 'planet';
  if (next.influence?.danger) return 'tidal' in next.influence ? 'planet' : 'star';
  if (next.planetWarning) return 'planet';
  return next.stellarWarning ? 'star' : action;
}

export function mindMode(index: number, scarcity?: boolean) {
  if (scarcity) return 'Группа';
  return index >= 8 ? 'Поселение' : index >= 2 ? 'Группа' : 'Существо';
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
  const action = 'Решено ' + label.charAt(0).toLowerCase() + label.slice(1).replace(/[.!?]+$/, '') + '.';
  return sentence && !/\d/.test(sentence) && action.length + sentence.length < 82
    ? action + ' ' + sentence : action;
}
