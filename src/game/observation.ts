// These choices trigger an impact or a debris shower on the young planet.
export function hasImpact(choices: readonly number[]) {
  return (choices.length === 1 && choices[0] === 2) ||
    (choices.length === 4 && (choices[3] === 0 || choices[3] === 1));
}

import type { Era } from './types';
import type { Report } from './progress';

export function eventMode(era: Era | undefined, impact: boolean, systemNews: boolean, danger: boolean, tidal: boolean) {
  if (era === 'radiation') return 'star';
  if (era || impact || (tidal && danger)) return 'planet';
  if (systemNews || danger) return 'star';
}

export function crisisMode(event?: string) {
  switch (event) {
    case 'disaster': return 'Планета';
    case 'storm': return 'Система';
    case 'coalition':
    case 'council': return 'Виды';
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
