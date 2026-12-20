// Only the portion of a gain above the threshold is harder to earn.
// Losses stay intact, and a positive choice always earns at least one point.
export function diminishingGain(value: number, delta: number, threshold: number) {
  if (delta <= 0) return delta;
  const full = Math.min(delta, Math.max(0, threshold - value));
  return full + Math.ceil((delta - full) / 2);
}

// Keep early gains intact. As a meter fills up, the same investment
// yields less, without rounding away the last point or softening losses.
export function saturationGain(value: number, delta: number, threshold: number) {
  if (delta <= 0) return delta;
  const full = Math.min(delta, Math.max(0, threshold - value));
  const room = 100 - Math.max(value, threshold);
  return full + Math.ceil((delta - full) * Math.max(0, room) / (100 - threshold));
}
