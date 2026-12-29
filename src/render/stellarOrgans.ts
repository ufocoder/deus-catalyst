import type { FormId } from '../game/formTraits.ts';

const { abs, sin, cos, hypot, atan2, PI, max, min, round, floor } = Math;
type Tissue = 'whorl' | 'chambers' | 'sacs' | 'facets' | 'cords' | 'nodes' | 'rays' | 'lamellae' | 'pulse' | 'fronds' | 'rings';
// Density and orientation follow the inherited organ, independently of sail colour.
const organs: Record<FormId, [Tissue, number, ('vertical' | 'reverse')?]> = {
  spiral: ['whorl', 1], webbedOctopus: ['chambers', 9], vortex: ['whorl', 6],
  balloon: ['sacs', 24, 'vertical'], bubbles: ['sacs', 19], cloudWhale: ['sacs', 30],
  amoeba: ['sacs', 16, 'vertical'], skyReef: ['sacs', 21, 'vertical'], iceSeal: ['sacs', 24, 'reverse'],
  crystalCrab: ['facets', 19], iceWalker: ['facets', 23, 'reverse'], armoured: ['facets', 26],
  braid: ['cords', 3], ribbon: ['cords', 2], flipper: ['cords', 3, 'reverse'], glider: ['cords', 4],
  fanWing: ['cords', 2, 'vertical'], upright: ['nodes', 18, 'vertical'], sixLegged: ['nodes', 15],
  segmented: ['nodes', 12], combTail: ['nodes', 13], climber: ['nodes', 14, 'vertical'],
  octopus: ['rays', 8], star: ['rays', 5], rosette: ['rays', 10], crown: ['rays', 12],
  polyp: ['rays', 7], spider: ['rays', 8], network: ['rings', 6], halo: ['rings', 12],
  rayDisc: ['rings', 10], jellyfish: ['rings', 4], lightSail: ['rings', 8],
  flapper: ['lamellae', 14, 'vertical'], fourWinged: ['lamellae', 19, 'vertical'],
  sail: ['lamellae', 16], wing: ['lamellae', 13], leaf: ['lamellae', 21],
  thunder: ['pulse', 4], deepSinger: ['pulse', 3, 'reverse'], lightWeaver: ['pulse', 5, 'vertical'],
  lightTrap: ['fronds', 6, 'vertical'], fan: ['fronds', 8, 'vertical'], yeti: ['fronds', 5, 'vertical'],
  spindle: ['fronds', 4], iceBorer: ['fronds', 3, 'reverse'],
  kamnezvon: ['facets', 15], echolov: ['rings', 9, 'vertical'],
};

export function stellarOrgans(id: FormId, t: number, pixels: Uint8ClampedArray) {
  const [kind, n, orientation] = organs[id];
  const phase = t * 1.65;
  // Follow the moving centre of long, sinuous bodies. Average neighbouring
  // columns so an isolated filament doesn't pull the whole channel sideways.
  let axis: Float32Array | undefined;
  if (id === 'deepSinger' || id === 'ribbon' || id === 'thunder' || id === 'combTail') {
    const mass = new Float32Array(180), moment = new Float32Array(180);
    axis = new Float32Array(180);
    for (let k = 3; k < pixels.length; k += 4) {
      if (pixels[k] < 128) continue;
      const column = floor(k / 4) % 180;
      mass[column]++;
      moment[column] += floor(k / 720) - 90;
    }
    for (let x = 0; x < 180; x++) {
      let sum = 0, count = 0;
      for (let j = max(0, x - 6); j <= min(179, x + 6); j++) {
        const weight = 7 - abs(j - x);
        sum += moment[j] * weight;
        count += mass[j] * weight;
      }
      axis[x] = sum / max(1, count);
    }
  }
  // A soft translucent bed around each narrow luminous channel.
  function channel(d: number, travel: number) {
    return (.65 + .35 * cos(phase - travel)) * (.68 * max(0, 1 - d / 2.4) + .32 * max(0, 1 - d / 8));
  }
  return (source: number) => {
    const x = (source / 4) % 180 - 90, y = Math.floor(source / 720) - 90;
    const u = orientation === 'vertical' ? y : orientation === 'reverse' ? -x : x;
    const v = orientation === 'vertical' ? x : y;
    const w = v - (axis ? axis[x + 90] : 4 * sin(u / 16));
    switch (kind) {
      case 'whorl': {
        if (id === 'spiral') {
          const r = hypot(x + 4, y - 4);
          const f = (Math.sqrt(361 + 120 * max(0, r - 3)) - 19) / 60;
          const curl = .13 * sin(6 * 1.55);
          const a = atan2(y - 4, x + 4) - .34 - (f - 1) * 2 * PI * 1.44 - curl * f * f;
          return channel(abs(sin(a / 2)) * (5 + 13 * f), f * 13);
        }
        const r = hypot(x, y);
        return channel(abs(sin(n * (atan2(y, x) + .031 * r) / 2)) * r / n, r / 9);
      }
      case 'chambers': {
        const r = hypot(x - 15, y + 6), a = atan2(y + 6, x - 15);
        const ring = r / 13 - a / (2 * PI);
        return channel(min(abs(ring - round(ring)) * 13, abs(sin(a * n / 2)) * r / n * 2), r / 7);
      }
      case 'sacs': {
        const row = round(w / (n * .77));
        const s = u / n + row * .5;
        const r = hypot((s - round(s)) * n, (w - row * n * .77) * 1.2);
        const pulse = sin(phase - row - round(s));
        return channel(abs(r - n * (.32 + .035 * pulse)), u / 13) + .27 * max(0, 1 - r / (n * .31));
      }
      case 'facets': {
        const cell = abs(u / n - round(u / n)) + abs(v / (n * .8) - round(v / (n * .8)));
        return channel(abs(cell - .5) * n, u / 11) + .29 * max(0, 1 - cell * 2);
      }
      case 'nodes': {
        const along = u - n * round(u / n);
        const d = hypot(along, w + (id === 'combTail' ? 8 : 0));
        return channel(min(abs(w), abs(d - 4)), u / 10) + .48 * max(0, 1 - d / 4);
      }
      case 'cords':
      case 'pulse': {
        let d = 100;
        for (let i = 0; i < n; i++) {
          const bend = sin(u / 10 + i * 2 * PI / n);
          const offset = kind === 'pulse' ? 7 * (i - (n - 1) / 2) + 2 * bend : 8 * bend;
          d = min(d, abs(w - offset));
        }
        return channel(d, u / 9) * (kind === 'pulse' ? .77 + .85 * max(0, cos(u / 6 - 2 * phase)) ** 4 : 1);
      }
      case 'lamellae':
      case 'fronds': {
        const a = abs(w);
        const fold = kind === 'fronds' ? a / (10 + .14 * abs(u)) * n / 6 : (u + a * .72 + .005 * a * a) / n;
        return channel(min(abs(fold - round(fold)) * 13, a), (u + a) / 11);
      }
      case 'rays':
      case 'rings': {
        const r = hypot(x, y), a = atan2(y, x);
        const ray = abs(sin(n * a / 2)) * r * 2 / n;
        const ring = r + 2 * cos(n * a) - 1.5 * sin(phase - r / 9);
        const d = kind === 'rings' ? abs(ring - 16 * round(ring / 16)) : min(ray, abs(r - 13));
        return channel(d, r / 8) + .45 * max(0, 1 - hypot(ray, r - 24) / 6);
      }
    }
  };
}
