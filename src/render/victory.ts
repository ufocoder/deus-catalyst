import { hash } from './noise.ts';
import { pixelBrush } from './specimen.ts';
import { scenery } from './scenery.ts';

type Medium = 'water' | 'air' | 'land';
type Scene = 'cell' | 'growth' | 'teaching' | 4 | 5 | 6 | 'city';
const layers = new WeakMap<CanvasRenderingContext2D, { key: string; canvas: HTMLCanvasElement }>();

// Keep terrain on the logical pixel grid even on supersampled group portraits.
export function victoryLight(c: CanvasRenderingContext2D, scene: Scene, medium: Medium, seed: number) {
  const key = [scene, medium, seed].join('/');
  let layer = layers.get(c);
  if (layer?.key !== key) {
    const canvas = document.createElement('canvas');
    canvas.width = scene === 'cell' || scene === 'growth' ? 180 : typeof scene === 'number' ? 240 : 260;
    canvas.height = typeof scene === 'number' ? 168 : 180;
    illuminate(canvas.getContext('2d')!, scene, medium, seed);
    layer = { key, canvas };
    layers.set(c, layer);
  }
  c.drawImage(layer.canvas, scene === 'teaching' ? 70 : 0, 0);
}

function illuminate(c: CanvasRenderingContext2D, scene: Scene, medium: Medium, seed: number) {
  const { box, oval } = pixelBrush(c);
  const { halo, field, shade } = scenery(c, seed);
  const w = c.canvas.width, mid = w / 2;
  const sea = medium === 'water';
  const light = sea ? '#86fff1' : '#ffcc83';
  if (scene === 'cell') {
    box(0, 0, w, 180, '#041127');
    halo(96, 95, 98, '#095971');
    halo(39, 130, 75, '#583c955e');
    for (let k = 0; k < 13; k++) {
      for (let x = 0; x < w; x++) {
        const y = 16 + 13 * k + 9 * Math.sin(x / 32 + k * .34) + 10 * field(x / 34, k / 3);
        box(x, y, 1, 1 + hash(k, x), light + '13');
        if (hash(k, x) > .94) box(x, y, 2, 1, light + '56');
      }
    }
  }
  if (sea) {
    halo(mid, 9, 130, '#45fff74a');
    for (let i = 0; i < 27; i++) {
      const start = hash(seed, i) * (w + 60), length = 50 + 97 * hash(i, 2);
      for (let y = 0; y < length; y++)
        box(start - y * .49, y, (4 + 16 * hash(i, 3)) * (1 - y / length), 1, '#93fffb0c');
    }
    for (let i = 0; i < 92; i++) {
      const x = hash(i, 31) * w, y = hash(i, seed) * 157;
      if (i % 7) box(x, y, 1, 1, light + '88');
      else {
        const r = 2 + i % 5;
        oval(x, y, r, r, '#8bf6fd16');
        box(x - 1, y - r + 1, 2, 1, '#ceffff88');
      }
    }
  } else {
    const sun = scene === 'city' ? 168 : w === 240 ? 158 : mid;
    halo(sun, 56, 95, scene === 5 ? '#f989b26b' : '#ff944870');
    for (let y = 18; y < 93; y++) {
      for (let x = 0; x < w; x++) {
        const f = field(x / 58, (y + x * .09) / 9);
        if (f > .56) box(x, y, 1, 1, f > .64 ? '#72377050' : f > .59 ? '#ff906544' : '#ffd28340');
      }
    }
  }
  halo(mid, 116, 75, light + '36');
  if (scene === 'cell') return;
  if (scene === 'city' || scene === 6 || scene === 5) {
    const base = scene === 'city' ? 72 : 106;
    for (let i = 0; i < 125; i++) {
      const x = hash(i, seed) * w, y = base + 9 * Math.sin(x / 25) + hash(i, 7) ** 2 * 15;
      if (!(i % 5)) halo(x, y, 7, light + '70');
      box(x, y, i % 4 ? 1 : 2, 1, i % 3 ? light : '#fffed7');
    }
  }
  if (scene === 'city') return;
  // Overlapping ridges with small rim-lit shoots frame the gathering.
  const rock = sea ? ['#050f29','#0c2442','#16415a','#21767e','#5adaba']
    : ['#120d26','#2d1635','#572448','#963b56','#f38962'];
  for (let x = 0; x < w; x++) {
    const edge = Math.abs(x - mid) / mid;
    const top = Math.round(158 - 32 * edge ** 3 + 15 * (field(x / 28, 1) - .5));
    for (let y = top; y < c.canvas.height; y++) {
      const d = y - top;
      const tone = field(x / 11, (y + .24 * x) / 5) * 3.6 - d / 8 + (d < 2 ? 1.4 : 0);
      box(x, y, 1, 1, shade(x, y, rock, tone));
    }
    if (hash(x, 14) > .2 || edge < .52) continue;
    const height = 4 + Math.floor(hash(x, 9) * 21 * edge);
    for (let j = 0; j <= height; j++) {
      const u = x + (x < mid ? 1 : -1) * j * j / 60;
      box(u, top - j, 1, 1, rock[3]);
      if (j % 4 === 1) oval(u + (j % 8 === 1 ? 2 : -2), top - j, 2, 1, rock[2]);
      if (j === height) {
        halo(u, top - j, 6, light + '66');
        box(u, top - j, 2, 2, light);
      }
    }
  }
}

// A stepped rock face beneath each landing anchors moving creatures to the ground.
export function outcrop(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const { box, oval } = pixelBrush(c);
  // Widen the base in uneven shelves and catch the sunset on exposed edges.
  for (let j = 3; j < 168 - y; j++) {
    const spread = Math.floor(j / 7) * 3;
    const left = x - r - spread - Math.sin(j * .31 + r) * 2;
    const right = x + r + spread + Math.cos(j * .37) * 2;
    box(left, y + j, right - left, 1, '#1b102d');
    box(left, y + j, 2 + hash(j, r) * 5, 1, '#391839');
    box(right - 3, y + j, 3, 1, j % 7 ? '#522241' : '#903d54');
    if (j % 7 === 0) box(left, y + j, 7, 1, '#77314c');
  }
  for (let i = -r; i <= r; i++) {
    const h = Math.round(hash(i, r) * 4 + (i / r) ** 4 * 3);
    box(x + i, y + 1, 1, h, '#46203b');
    box(x + i, y + h, 1, 3 + hash(i, 8) * 12, i % 5 ? '#532442' : '#371834');
    box(x + i, y + h, 1, 2, '#a24954');
    box(x + i, y - 1 + h * .5, 1, 2, hash(i, 3) > .7 ? '#ffc579' : '#d27858');
  }
  oval(x, y + 1, r * .76, 2, '#33152ac9');
}

// Sample the actual lights of each ending so the glow follows the film and its gallery stills.
export function victoryGlow(c: CanvasRenderingContext2D, draw: (t: number) => void) {
  const { width, height } = c.canvas;
  const glow = document.createElement('canvas');
  glow.width = Math.ceil(width / 6);
  glow.height = Math.ceil(height / 6);
  const small = glow.getContext('2d')!;
  small.imageSmoothingQuality = 'high';
  small.filter = 'contrast(170%) brightness(130%)';
  return (t: number) => {
    draw(t);
    small.clearRect(0, 0, glow.width, glow.height);
    small.drawImage(c.canvas, 0, 0, glow.width, glow.height);
    c.save();
    c.resetTransform();
    c.globalCompositeOperation = 'screen';
    c.imageSmoothingEnabled = true;
    c.globalAlpha = .38;
    c.drawImage(glow, 0, 0, width, height);
    c.restore();
  };
}
