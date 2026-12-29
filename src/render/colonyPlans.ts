import type { FormId } from '../game/formTraits';
import type { Point } from './pixelScene';

const { sin, cos, PI } = Math;
// Chains share junctions, while a closed ring carries its own signal around the rim.
export function colonyPlan(id: FormId) {
  const nodes: Point[] = [],
    edges: Point[] = [];
  function node(x: number, y: number) {
    const found = nodes.findIndex(([u, v]) => Math.hypot(u - x, v - y) < 6);
    return found < 0 ? nodes.push([x, y]) - 1 : found;
  }
  function chain(...points: Point[]) {
    let prev = -1;
    for (const [x, y] of points) {
      const n = node(x, y);
      if (prev >= 0 && prev !== n) edges.push([prev, n]);
      prev = n;
    }
  }
  function series(n: number, fn: (t: number, i: number) => Point) {
    chain(...Array.from({ length: n }, (_, i) => fn(i / (n - 1), i)));
  }
  function ring(n: number, w: number, h: number, cy = 0, cx = 0) {
    series(n + 1, (t) => [cx + w * cos(2 * PI * t), cy + h * sin(2 * PI * t)]);
  }
  function arms(n: number, len: number, twist = 0) {
    for (let j = 0; j < n; j++)
      series(4, (t) => [len * t * sin((2 * PI * j) / n + t * twist), -len * t * cos((2 * PI * j) / n + t * twist)]);
  }
  const sides = [-1, 1];
  switch (id) {
    case 'spiral':
      series(21, (t) => [(6 + 49 * t) * cos(10 * t), (6 + 49 * t) * sin(10 * t)]);
      break;
    case 'halo':
      ring(18, 54, 45);
      break;
    case 'braid':
      for (const s of sides) series(12, (t) => [132 * t - 66, s * 17 * sin(3 * PI * t)]);
      break;
    case 'ribbon':
      series(15, (t) => [134 * t - 67, 22 * sin(2 * PI * t)]);
      break;
    case 'rayDisc':
      ring(12, 38, 38);
      arms(6, 38);
      break;
    case 'polyp':
      for (const s of sides) {
        chain([0, 44], [0, 22], [0, 0], [0, -21], [0, -43]);
        for (const y of [20, -15]) {
          chain([0, y], [s * 22, y - 6], [s * 37, y - 22]);
          chain([s * 22, y - 6], [s * 44, y + 6]);
        }
      }
      break;
    case 'network':
      for (const s of sides) {
        chain([-56, 0], [-32, -22 * s], [0, -38 * s], [32, -22 * s], [56, 0]);
        chain([-32, -22 * s], [0, 0], [32, -22 * s]);
      }
      break;
    case 'rosette':
      series(26, (t) => {
        const r = 35 + 13 * cos(10 * PI * t);
        return [r * sin(2 * PI * t), r * cos(2 * PI * t)];
      });
      break;
    case 'crown':
      series(19, (t, i) => [(37 + 10 * (i % 2)) * cos(2 * PI * t), (37 + 10 * (i % 2)) * sin(2 * PI * t)]);
      ring(6, 16, 16);
      break;
    case 'vortex':
      arms(6, 53, 1.3);
      break;
    case 'star':
      arms(5, 53);
      break;
    case 'amoeba':
      series(17, (t) => [43 * cos(2 * PI * t) + 12 * sin(6 * PI * t), 39 * sin(2 * PI * t) + 10 * cos(8 * PI * t)]);
      break;
    case 'bubbles':
      ring(6, 24, 24);
      for (const s of sides) ring(6, 17, 17, s * 13, s * 39);
      break;
    case 'webbedOctopus':
      ring(11, 32, 31, -6, 19);
      for (const y of [-26, 0, 26]) chain([-13, -6], [-34, y * 0.6], [-55, y]);
      break;
    case 'jellyfish':
      series(9, (t) => [94 * t - 47, -35 * sin(t * PI)]);
      for (const x of [-34, -11, 11, 34]) chain([x, -23], [x, 1], [x + 5, 23], [x - 3, 42]);
      break;
    case 'octopus':
      ring(8, 24, 21, -24);
      for (const x of [-45, -15, 15, 45]) chain([0, -3], [x * 0.5, 17], [x, 37]);
      break;
    case 'fan':
      for (let x = -60; x <= 60; x += 24) series(5, (t) => [x * t, 34 - t * (79 - Math.abs(x) * 0.45)]);
      break;
    case 'lightSail':
      series(11, (t) => [112 * t - 56, 30 - 54 * (2 * t - 1) ** 2]);
      chain([0, 30], [0, 9], [0, -12], [0, -33]);
      break;
    case 'balloon':
      ring(12, 39, 33, -11);
      chain([0, 22], [0, 45]);
      break;
    case 'skyReef':
      for (const x of [-40, 0, 40]) ring(7, 21, 24, x === 0 ? -10 : 8, x);
      break;
    case 'thunder':
      chain([-57, -19], [-31, -29], [-8, -17], [-23, 3], [0, 0], [23, -3], [8, 17], [31, 29], [57, 19]);
      break;
    case 'cloudWhale':
      ring(14, 56, 22);
      chain([-56, 0], [-71, 16]);
      chain([-56, 0], [-71, -16]);
      break;
    case 'leaf':
      for (const s of sides) series(9, (t) => [120 * t - 60, s * 30 * sin(PI * t)]);
      chain([-60, 0], [-30, 0], [0, 0], [30, 0], [60, 0]);
      break;
    case 'wing':
    case 'flapper':
    case 'fourWinged':
      for (const s of sides) {
        chain([0, 21], [s * 25, -2], [s * 44, -29], [s * 60, -39]);
        if (id === 'fourWinged') chain([0, 21], [s * 23, 26], [s * 48, 37]);
        if (id === 'wing') chain([s * 60, -39], [s * 51, -8], [s * 24, 15], [0, 21]);
      }
      if (id === 'flapper') chain([0, -23], [0, 0], [0, 21], [0, 43]);
      break;
    case 'sail':
      chain([-56, 18], [-32, 17], [-8, 16], [16, 15], [40, 14], [61, 12]);
      chain([-32, 17], [-25, -10], [-17, -36], [1, -19], [16, 15]);
      break;
    case 'lightTrap':
      for (const s of sides) for (const x of [12, 35, 58]) series(5, (t) => [s * x * t, 15 - t * (65 - x * 0.25)]);
      chain([0, 15], [0, 36]);
      break;
    case 'segmented':
    case 'spindle':
    case 'iceSeal':
    case 'flipper':
      for (const s of sides)
        series(8, (t) => [
          118 * t - 59,
          s * (id === 'segmented' ? 12 : id === 'iceSeal' ? 21 * (1 - t) : 18 * sin(t * PI)),
        ]);
      if (id === 'flipper') for (const s of sides) chain([-24, s * 15], [-10, s * 37]);
      break;
    case 'deepSinger':
      series(13, (t) => [132 * t - 66, 28 - 62 * (2 * t - 1) ** 2]);
      break;
    case 'iceBorer':
      for (const s of sides) chain([46, 0], [22, s * 14], [0, s * 14], [-22, s * 16], [-42, s * 30], [-60, s * 27]);
      break;
    case 'iceWalker':
    case 'crystalCrab':
    case 'armoured':
    case 'spider':
    case 'sixLegged': {
      const n = id === 'spider' ? 4 : id === 'armoured' ? 2 : 3;
      for (let j = 0; j < n; j++) {
        const x = (j - (n - 1) / 2) * 23;
        if (j) chain([x - 23, 0], [x, 0]);
        for (const s of sides)
          chain(
            [x, 0],
            [x, s * 19],
            [
              x * (id === 'crystalCrab' ? 1.9 : 1.35) + (id === 'iceWalker' ? 10 : 0),
              s * (id === 'sixLegged' ? 31 : 39),
            ],
          );
      }
      if (id === 'crystalCrab') ring(6, 16, 16);
      if (id === 'armoured') for (const s of sides) chain([12, s * 19], [37, s * 23], [56, s * 12]);
      break;
    }
    case 'lightWeaver':
      for (const s of sides) chain([0, -42], [s * 25, -22], [0, 0], [s * 25, 22], [0, 42]);
      break;
    case 'kamnezvon':
      ring(5, 23, 16);
      for (const s of sides) {
        chain([0, 0], [s * 38, -30], [s * 55, 9]);
        chain([0, 0], [s * 40, 8], [s * 49, 42]);
      }
      chain([0, 0], [0, 50]);
      chain([0, 0], [40, -8], [49, -55]);
      break;
    case 'echolov':
      for (const x of [-45, -15, 15, 45]) chain([0, 25], [x, 30], [x * 1.2, 49]);
      for (const [x, y] of [[-44, -3], [-20, -44], [42, -26]])
        chain([0, 25], [x, y], [x - 11, y - 6], [x + 11, y - 6], [x, y]);
      break;
    case 'combTail':
      chain([-62, 22], [-37, 24], [-15, 12], [0, 0], [18, -16], [39, -20], [59, -14]);
      for (const x of [-20, 0, 20]) chain([x, -x * 0.7], [x - 8, -x * 0.7 - 24]);
      break;
    case 'fanWing':
    case 'climber':
    case 'upright':
    case 'yeti': {
      const w = id === 'yeti' ? 40 : id === 'climber' ? 49 : 25;
      chain([0, 20], [0, 0], [0, -21], [0, -43]);
      for (const s of sides) {
        chain([0, 20], [s * 19, 38]);
        chain([0, -21], [s * w * 0.57, -19], [s * w, id === 'climber' ? -36 : 1]);
      }
      if (id === 'fanWing') chain([0, -43], [15, -57], [37, -60]);
      if (id === 'yeti') ring(8, 26, 22);
      break;
    }
    default:
      throw Error('Missing colony ' + id);
  }
  return { nodes, edges };
}
