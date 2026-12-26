import { formatText, msg } from '../locales/index.ts';
import type { LivingWay } from './civilizations.ts';
import type { Dilemma } from './foundation.ts';

const copy = msg.practices;
const actions = msg.practiceActions;
export type Practice =
  | { kind: 'bio'; crop: number; left: number; grafted?: boolean }
  | { kind: 'eco'; resting: number }
  | { kind: 'nomad'; stops: number[]; scouted?: boolean }
  | { kind: 'sym'; colonies: number }
  | { kind: 'info'; backup: number; double?: boolean };

const effects: Record<LivingWay, Dilemma['options'][number][1][]> = {
  bio: [[9,2,-7,0],[-8,10,0,2],[-6,0,9,3]],
  eco: [[12,-7,0,0],[-6,11,0,2],[-5,0,9,4]],
  nomad: [[13,0,-8,2],[-5,12,0,2],[0,-6,11,2]],
  sym: [[12,0,-8,0],[-8,11,0,2],[-8,0,8,6]],
  info: [[12,2,-8,0],[-7,12,0,1],[0,-7,10,2]],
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
        if (current.stops.includes(i)) why[i] = current.scouted ? actions.detour : copy.nomad.restart;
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
    case 'bio': return formatText(script.status, { name: copy.bio.names[p.crop], turns: copy.bio.time[p.left - 1] }) + (p.grafted ? ' · ' + actions.ripe : '');
    case 'eco': return formatText(script.status, { name: copy.eco.names[p.resting] });
    case 'nomad': return p.stops.map(i => copy.nomad.names[i]).join(' → ') + ' · ' + (p.scouted ? actions.scouted : script.status);
    case 'sym': return p.colonies ? formatText(script.status, { count: p.colonies }) : copy.sym.empty;
    case 'info': return formatText(script.status, { name: copy.info.names[p.backup] }) + (p.double ? ' · ' + actions.double : '');
  }
}

// The first two policies after a practice draw on its actual reserves.
// A third policy (or waiting) leaves the normal cycle alone.
function usePractice(p: Practice, choice: number, scores: number[]): { next?: Practice; tactic?: string } {
  const tactic = actions[p.kind][choice];
  switch (p.kind) {
    case 'bio':
      if (choice === 1) return { next: { ...p, grafted: true }, tactic };
      scores[p.crop] += 7;
      return { tactic: formatText(tactic, { name: copy.bio.names[p.crop] }) };
    case 'eco':
      if (choice === 0) return { tactic };
      scores[0] += 4;
      return { next: p, tactic };
    case 'nomad':
      if (choice === 1) return { next: { ...p, scouted: true }, tactic };
      scores[0] += 4 * p.stops.length;
      return { tactic };
    case 'sym': {
      if (choice === 0 && !p.colonies || choice === 1 && p.colonies === 3) return { next: p };
      scores[0] += choice === 0 ? 8 : -3;
      return { next: { ...p, colonies: p.colonies + (choice === 0 ? -1 : 1) }, tactic };
    }
    case 'info':
      if (choice === 1) return { next: { ...p, double: true }, tactic };
      scores[p.backup] += 7;
      return { tactic: formatText(tactic, { name: copy.info.names[p.backup] }) };
  }
}

// Work on a copy of the provisional scores. Forecasts and saved turns use
// exactly the same state transitions, including a season spent waiting.
export function practiceTurn(current: Practice | undefined, step: Dilemma, choice: number, before: number[], scores: number[]) {
  const action = current && step.usePractice === current.kind && choice < 2
    ? usePractice(current, choice, scores) : undefined;
  if (action) current = action.next;
  let practice = current;
  const notes = action?.tactic ? [action.tactic + '.'] : [];
  if (current?.kind === 'bio') {
    if (current.left > 1) practice = { ...current, left: current.left - 1 };
    else {
      scores[current.crop] += current.grafted ? 13 : 9;
      if (current.grafted) notes.push(actions.grafted);
      notes.push(copy.bio.events[current.crop]);
      practice = undefined;
    }
  }
  if (current?.kind === 'sym' && current.colonies && step.danger) {
    const worst = scores.indexOf(Math.min(...scores));
    // Keep ordinary aid small. Below 32, cover up to five extra points
    // without making a worse starting position more profitable.
    const aid = 3 + Math.min(5, Math.max(0, 32 - scores[worst]));
    scores[worst] += aid;
    practice = { ...current, colonies: current.colonies - 1 };
    notes.push(copy.sym.complete);
  }
  if (current?.kind === 'info' && scores[current.backup] < before[current.backup]) {
    scores[current.backup] = Math.min(before[current.backup], scores[current.backup] + 9);
    notes.push(copy.info.events[current.backup]);
    practice = current.double ? { kind: 'info', backup: current.backup } : undefined;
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
      if (current?.kind === 'nomad' && current.scouted && stops.includes(choice)) {
        practice = { kind: 'nomad', stops };
        notes.push(actions.detour);
        break;
      }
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
  return { practice, notes, tactic: action?.tactic };
}
