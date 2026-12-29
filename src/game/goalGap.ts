// Keep the first meter in display order on a tie.
export function goalGap(values: readonly number[], targets: readonly (number | undefined)[]) {
  let gap: { index: number; missing: number; target: number } | undefined;
  targets.forEach((target, index) => {
    if (target === undefined) return;
    const missing = target - values[index];
    if (missing > (gap?.missing ?? 0)) gap = { index, missing, target };
  });
  return gap;
}
