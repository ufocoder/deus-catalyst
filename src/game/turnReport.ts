export type Report = {
  label: string;
  note: string;
  changes: string[];
  duration: number;
  early?: boolean;
  deltas?: number[];
  advice?: string;
  event?: string;
  mode?: string;
};

export function report(
  details: Omit<Report, 'changes' | 'deltas'>,
  labels: readonly string[],
  before: readonly number[],
  after: readonly number[],
): Report {
  const changes = labels.flatMap((name, i) => before[i] === after[i] ? [] : [name + ' ' + before[i] + ' → ' + after[i]]);
  const deltas = labels.map((_, i) => after[i] - before[i]);
  return { ...details, changes, deltas };
}
