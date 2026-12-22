import { formatText, msg } from '../locales/index.ts';
import type { AftermathScene } from './aftermath.ts';
import type { resolveTurn } from './turn.ts';

const hazards: Partial<Record<AftermathScene, string>> = {
  heat: msg.decisions.heat, dilute: msg.decisions.dilute, fragments: msg.decisions.fragments,
  energy: msg.decisions.energy, vapor: msg.decisions.vapor, frost: msg.decisions.frost,
  drought: msg.decisions.drought, ice: msg.decisions.ice, greenhouse: msg.decisions.greenhouse,
  escape: msg.decisions.escape, empty: msg.decisions.empty,
  leak: msg.decisions.leak, division: msg.decisions.division, mutation: msg.decisions.mutation,
  starvation: msg.decisions.starvation, rupture: msg.decisions.rupture,
  uniform: msg.decisions.uniform, impact: msg.decisions.impact, radiation: msg.decisions.radiation,
};

// For strategic decisions, name the scarce resources instead of solving a long-term
// trade-off. Direct losses, waiting, timeouts and story traps stay explicit.
export function strategicRisk(labels: string[], options: {
  lost: boolean; early?: boolean; risks: number[]; deltas: number[];
}[], assisted = false) {
  // A single escape is a critical turn. Keep it identifiable in assisted mode.
  if (options.filter(o => !o.lost).length <= (assisted ? 1 : 0)) return;
  const grouped = options.map(o => o.lost && o.early ? o.risks.filter(j => o.deltas[j] < 0) : []);
  const names = labels.filter((_, j) => grouped.some(indices => indices.includes(j)));
  if (names.length) return {
    message: formatText(msg.statMeter.strategic, { stats: names.join(', ') }),
    covers: (i: number) => !!grouped[i]?.length,
  };
}

export function defeatWarning(detailed: boolean, labels: string[], cause?: string) {
  if (!detailed) return msg.status.defeat;
  return cause ?? (labels.length ? formatText(msg.status.defeatRisks, { risks: labels.join(', ') }) : msg.status.defeat);
}

export function turnWarning(next: ReturnType<typeof resolveTurn> | undefined, risks: string[], remaining: number, detailed: boolean) {
  // The supernova route reports threatened meters directly.
  if (!next) return risks.length ? defeatWarning(detailed, risks) : undefined;
  if (next.elapsed >= remaining) return defeatWarning(detailed, [], msg.decisions.timeout);
  if (!next.reason) return;
  if (risks.length) return defeatWarning(detailed, risks);
  if (next.reason === msg.survival.dissolved) return defeatWarning(detailed, [], msg.decisions.noRNA);
  if (next.survived) return defeatWarning(detailed, [],
    next.reason === msg.survival.learning ? msg.decisions.noTeaching : msg.decisions.branch);
  if (next.art === 'dilute' && next.chemistry.slice(-3).every(value => value === -1))
    return defeatWarning(detailed, [], msg.decisions.waitTooLong);
  const hazard = next.art && hazards[next.art];
  return defeatWarning(detailed, [], hazard ? formatText(msg.decisions.risk, { hazard }) : msg.decisions.interrupted);
}
