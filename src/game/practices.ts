import { formatText, msg } from '../locales/index.ts';
import type { LivingWay } from './civilizations.ts';
import type { Dilemma } from './foundation.ts';

const copy = msg.practices;
export type Practice =
  | { kind: 'bio'; crop: number; left: number }
  | { kind: 'eco'; resting: number }
  | { kind: 'nomad'; stops: number[] }
  | { kind: 'sym'; colonies: number }
  | { kind: 'info'; backup: number };

const effects: Record<LivingWay, Dilemma['options'][number][1][]> = {
  bio: [[9,2,-7,0],[-8,10,0,2],[-6,0,9,3]],
  eco: [[12,-7,0,0],[-6,11,0,2],[-5,0,9,4]],
  nomad: [[11,0,-8,2],[-7,10,0,2],[0,-7,11,2]],
  sym: [[12,0,-8,0],[-8,11,0,2],[-7,0,8,6]],
  info: [[10,2,-8,0],[-8,12,0,1],[0,-7,10,2]],
};

export function practiceStep(path: LivingWay, round: number): Dilemma {
  const script = copy[path];
  const [title, story] = script.scenes[round];
  function option(i: number): Dilemma['options'][number] {
    return [script.actions[i], effects[path][i], script.outcomes[i]];
  }
  return { title, story, question: script.question, practice: path,
    options: [option(0), option(1), option(2)], why: script.hints };
}

// The same location or partner can have a different value on a later visit.
export function practiceHints(step: Dilemma, current?: Practice) {
  if (!step.practice || !current || current.kind !== step.practice) return step;
  const why = [...copy[current.kind].hints];
  switch (current.kind) {
    case 'eco':
      why[current.resting] = copy.eco.depleted[current.resting];
      break;
    case 'nomad':
      why.forEach((_, i) => {
        if (current.stops.includes(i)) why[i] = copy.nomad.restart;
        else if (current.stops.length === 2) why[i] = copy.nomad.close;
      });
      break;
    case 'sym':
      if (current.colonies) why[0] = copy.sym.depart;
      if (current.colonies === 3) why[1] = why[2] = copy.sym.full;
      else if (current.colonies === 2) why[2] = copy.sym.one;
      break;
    case 'info':
      why[current.backup] = copy.info.refresh;
      break;
  }
  return { ...step, why };
}

export function practiceStatus(p?: Practice) {
  if (!p) return;
  const script = copy[p.kind];
  switch (p.kind) {
    case 'bio': return formatText(script.status, { name: copy.bio.names[p.crop], turns: copy.bio.time[p.left - 1] });
    case 'eco': return formatText(script.status, { name: copy.eco.names[p.resting] });
    case 'nomad': return p.stops.map(i => copy.nomad.names[i]).join(' → ') + ' · ' + script.status;
    case 'sym': return p.colonies ? formatText(script.status, { count: p.colonies }) : copy.sym.empty;
    case 'info': return formatText(script.status, { name: copy.info.names[p.backup] });
  }
}

// Work on a copy of the provisional scores. Forecasts and saved turns use
// exactly the same state transitions, including a season spent waiting.
export function practiceTurn(current: Practice | undefined, step: Dilemma, choice: number, before: number[], scores: number[]) {
  let practice = current;
  const notes: string[] = [];
  if (current?.kind === 'bio') {
    if (current.left > 1) practice = { ...current, left: current.left - 1 };
    else {
      scores[current.crop] += 9;
      notes.push(copy.bio.events[current.crop]);
      practice = undefined;
    }
  }
  if (current?.kind === 'sym' && current.colonies && step.danger) {
    const worst = scores.indexOf(Math.min(...scores));
    scores[worst] += 8;
    practice = { ...current, colonies: current.colonies - 1 };
    notes.push(copy.sym.complete);
  }
  if (current?.kind === 'info' && scores[current.backup] < before[current.backup]) {
    scores[current.backup] = Math.min(before[current.backup], scores[current.backup] + 9);
    notes.push(copy.info.events[current.backup]);
    practice = undefined;
  }
  if (choice < 3) switch (step.practice) {
    case 'bio':
      practice = { kind: 'bio', crop: choice, left: 2 };
      break;
    case 'eco':
      if (current?.kind === 'eco' && current.resting === choice) {
        scores[choice] -= 8;
        notes.push(copy.eco.complete);
      } else {
        scores[0] += 4;
        notes.push(copy.eco.events[choice]);
      }
      practice = { kind: 'eco', resting: choice };
      break;
    case 'nomad': {
      const stops = current?.kind === 'nomad' ? current.stops : [];
      const next = stops.includes(choice) ? [choice] : [...stops, choice];
      if (next.length === 3) {
        scores[2] += 9;
        scores[3] += 6;
        notes.push(copy.nomad.complete);
      } else if (stops.includes(choice)) notes.push(copy.nomad.repeat);
      practice = { kind: 'nomad', stops: next.length === 3 ? [choice] : next };
      break;
    }
    case 'sym': {
      const n = current?.kind === 'sym' ? current.colonies : 0;
      practice = { kind: 'sym', colonies: Math.max(0, Math.min(3, n + [-1, 1, 2][choice])) };
      break;
    }
    case 'info':
      practice = { kind: 'info', backup: choice };
      break;
  }
  return { practice, notes };
}
