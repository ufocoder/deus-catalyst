// Only the portion of a gain above the threshold is harder to earn.
// Losses stay intact, and a positive choice always earns at least one point.
export function diminishingGain(value: number, delta: number, threshold: number) {
  if (delta <= 0) return delta;
  const full = Math.min(delta, Math.max(0, threshold - value));
  return full + Math.ceil((delta - full) / 2);
}
