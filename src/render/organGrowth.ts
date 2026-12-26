import { ease } from './hazardLight.ts';

// Give the growing limbs 48 frames at the wildlife renderer’s 20 fps.
export function adaptationProgress(seconds: number) {
  if (seconds < 1.3) return (0.31 * seconds) / 1.3;
  if (seconds < 3.7) return 0.31 + (0.18 * (seconds - 1.3)) / 2.4;
  if (seconds < 4.7) return 0.49 + 0.19 * (seconds - 3.7);
  return 0.68;
}

// Follow the live silhouettes on the native pixel grid. New limbs extend out
// from shared tissue. Receding tips disappear first. Each pixel has one owner.
export function growOrgans(c: CanvasRenderingContext2D, next: CanvasRenderingContext2D, progress: number) {
  const size = c.canvas.width;
  const before = c.getImageData(0, 0, size, size);
  const from = new Uint32Array(before.data.buffer);
  const to = new Uint32Array(next.getImageData(0, 0, size, size).data.buffer);
  const distance = new Int16Array(from.length);
  const queue = new Int32Array(from.length);
  let count = 0;
  for (let i = 0; i < from.length; i++) {
    if (from[i] && to[i]) queue[count++] = i;
    else if (from[i] || to[i]) distance[i] = -1;
  }
  // Both portraits have a transparent margin. The queue visits the common
  // core, then adjacent rings along each moving arm, fin and antenna.
  for (let j = 0; j < count; j++) {
    const i = queue[j];
    for (let row = i - size; row <= i + size; row += size)
      for (let k = row - 1; k <= row + 1; k++) {
        if (distance[k] === -1) {
          distance[k] = distance[i] + 1;
          queue[count++] = k;
        }
      }
  }
  const u = ease(progress);
  for (let i = 0; i < from.length; i++) {
    if (!from[i] && !to[i]) continue;
    const x = (i % size) - size / 2,
      y = Math.floor(i / size) - size / 2;
    const depth = distance[i] < 0 ? Math.hypot(x, y) : distance[i];
    const phase = depth / (depth + 15);
    const threshold = !from[i]
      ? 0.07 + 0.93 * phase
      : !to[i]
        ? 0.93 * (1 - phase)
        : 0.5 + 0.39 * Math.tanh((y + 0.22 * x) / 22);
    if (u >= threshold) from[i] = to[i];
  }
  c.putImageData(before, 0, 0);
}

// Retained body plans unfold before specialization. Reserve the rest of the
// range for later turns, keeping the previous and next portraits continuous.
export function retainedAge(progress: number, age: number) {
  if (age > 0) return 0.4 + 0.6 * age;
  return (
    0.08 * ease((progress - 0.1) / 0.21) + 0.26 * ease((progress - 0.31) / 0.18) + 0.06 * ease((progress - 0.49) / 0.19)
  );
}
