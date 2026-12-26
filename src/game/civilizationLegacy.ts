import { msg, formatText } from '../locales/index.ts';
import { tradition, type Foundation } from './foundation.ts';
import type { Mind } from './mind.ts';
import type { Horizon } from './horizons.ts';

// Age is measured in millions of years. Earlier saves keep their original clock.
export function cityDuration(state?: Foundation) {
  if (!state?.charter) return 0.01;
  const { kind, value } = state.charter;
  const treaty = state.choices.at(-1);
  const coordination = ['collective','crown','experts','guild'].includes(kind) ? 9
    : ['league','vote','solitary'].includes(kind) ? 11 : 10;
  const prepared = state.scores.filter(n => n >= 65).length;
  const agreement = treaty === [0,2,1][value];
  return (coordination - Math.floor(prepared / 2) - Number(agreement)) / 1000;
}

// A treaty opens two possible epilogues. Earlier traditions can open another path.
export function legacyEnding(state: Foundation | undefined, route: Horizon) {
  if (!state?.charter) return;
  const { kind, way, home } = state.charter;
  const treaty = state.choices.at(-1);
  switch (route) {
    case 'flight':
      if (treaty === 0 || kind === 'commune' || kind === 'league')
        return msg.endings.flight;
      break;
    case 'machines':
      if (treaty === 1 || kind === 'experts' || kind === 'guild')
        return msg.endings.machines;
      break;
    case 'wanderers':
      if (treaty === 2 || way === 2 || home === 2)
        return msg.endings.wanderers;
      break;
    case 'seeds':
      if (treaty === 0 || kind === 'symbiosis')
        return msg.endings.seeds;
      break;
    case 'digital':
      if (treaty === 1 || kind === 'memory' || kind === 'collective')
        return msg.endings.digital;
      break;
    case 'contact':
      if (treaty === 2 || kind === 'symbiosis' || kind === 'vote')
        return msg.endings.contact;
  }
}

// Preserve the actual outcome, including rare endings and older runs without a charter.
export function epilogue(mind: Mind | undefined, state: Foundation | undefined, ending: string, form?: string) {
  const { origins, mentors, society } = msg.epilogue;
  const opening = state?.choices[2] === 0 ? mentors : origins;
  const id = mind?.formLegacy?.id;
  const memory = id && Object.hasOwn(msg.formTraits, id) && formatText(msg.formLegacy.ending,
    { form: msg.forms[id], good: msg.formTraits[id][0], weak: msg.formTraits[id][1] });
  return [memory, mind?.ice ? msg.iceLineage[mind.ice].legacy : mind && opening[tradition(mind, form)], state?.charter && society[state.charter.kind], ending]
    .filter(Boolean).join(' ');
}
