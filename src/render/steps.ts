// One complete cycle spans 48 sprite pixels. During stance the foot moves
// backwards at ground speed, while the other knee lifts for the swing.
export function legPose(side: number, phase?: number) {
  if (phase === undefined) return { shift: 0, lift: 0, bend: 0 };
  const f = ((phase + (side < 0 ? .5 : 0)) % 1 + 1) % 1;
  const swing = Math.max(0, 2 * f - 1);
  const lift = Math.round(11 * Math.sin(Math.PI * swing) + 1e-9);
  const shift = Math.round((f < .5 ? 12 - 48 * f : -12 * Math.cos(Math.PI * swing)) + 1e-9) || 0;
  return { shift, lift, bend: Math.round(.55 * shift + .65 * lift) };
}

export function trackSteps() {
  const tracks = new Map<number, { x: number; phase: number }>();
  return (id: number, x: number, scale: number, facing: number) => {
    const prev = tracks.get(id);
    const distance = prev ? (x - prev.x) * facing / scale : 0;
    const phase = ((prev?.phase ?? .25) + distance / 48) % 1;
    tracks.set(id, { x, phase });
    if (Math.abs(distance) > .001 && Math.abs(distance) < 80) return phase;
  };
}
