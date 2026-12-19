import { formatText, msg } from '../locales/index.ts';

// Each key in a proof is a meter that prevents at least one continuation.
// No proof (including an exhausted work budget) must always leave play open.
export function proveLoss<K>(search: (visit: () => boolean) => K[] | undefined, budget = 512) {
  let left = budget;
  return search(() => --left >= 0);
}

// A single surviving response disproves a loss. Empty arrays are story-only
// dead ends and cannot, by themselves, justify a warning on a meter.
export function allBlocked<K>(count: number, check: (choice: number) => K[] | undefined) {
  const failures: K[][] = [];
  for (let i = 0; i < count; i++) {
    const risks = check(i);
    if (!risks) return;
    if (risks.length) failures.push(risks);
  }
  // Prefer one shared cause. A worse option (often waiting) may also
  // deplete unrelated meters that don't belong in the explanation.
  const common = failures[0]?.filter(key => failures.every(risks => risks.includes(key)));
  if (common?.length) return common;
  const minimal = failures.filter(risks => !failures.some(other =>
    other.length < risks.length && other.every(key => risks.includes(key))));
  return [...new Set(minimal.reduce<K[]>((keys, risks) => keys.concat(risks), []))];
}

export function unreachable(labels: string[]) {
  return formatText(labels.length === 1 ? msg.statMeter.unreachable : msg.statMeter.incompatible, { stats: labels.join('», «') });
}

export function decisive<T>(options: readonly T[], lost: (option: T) => boolean, risk: (option: T) => boolean) {
  return options.some(option => !lost(option)) && options.some(option => lost(option) && risk(option));
}
