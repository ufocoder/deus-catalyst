import { settlementPlan } from '../../game/settlements';
import { appearance } from '../appearance';
import { biome } from '../biomes';
import { settlementArt } from '../settlement';
import type { SpecimenState } from '../specimen';
import { filmArt, layer, H, W } from './landscape';

const { sin } = Math;

// Render the same terrain as the observation tab, with overscan for camera motion.
export function filmStage(output: CanvasRenderingContext2D, p: SpecimenState) {
  const look = appearance(p);
  const plan = settlementPlan(p.home, p.biology, look.env);
  const sea = look.env === 'water',
    land = look.env === 'land';
  // Zoom the complete action layer, keeping the backdrop and foreground independent.
  const c = layer();
  const art = filmArt(c);
  const overlay = filmArt(output);
  let zoom = 0;
  const { rand, smooth, pixel, oval, box, alpha, line } = overlay;
  const back = layer(W + 36, H + 12);
  back.imageSmoothingEnabled = false;
  const sky = filmArt(back);
  if (sea) {
    sky.grad(
      0,
      H + 12,
      [
        [0, '#0f526e'],
        [0.45, '#103456'],
        [1, '#040d24'],
      ],
      W + 36,
    );
  } else {
    const atmosphere = layer();
    filmArt(atmosphere).sky(!land);
    back.drawImage(atmosphere.canvas, 0, 0, W + 36, H + 12);
  }
  const habitat = layer(260, 180);
  biome(habitat, plan);
  back.drawImage(habitat.canvas, 0, 0, W + 36, H + 12);
  if (land) {
    sky.glow(288, 99, 85, '#ffb4629e');
    sky.oval(288, 99, 28, 28, '#ffe4a2');
  }
  sky.grad(
    65,
    H + 12,
    [
      [0, '#04051a00'],
      [0.5, '#04051a58'],
      [1, '#030617cc'],
    ],
    W + 36,
  );

  const edge = layer(W + 64, H);
  const front = filmArt(edge);
  const terrain = settlementArt(edge, plan, p.home.terrainSeed, W + 64, H);
  if (land) {
    const floor = settlementArt(back, plan, p.home.terrainSeed, W + 36, H + 12);
    floor.ledge(218, 186, 218);
  }
  for (let i = 0; i < 27; i++) {
    const x = rand(i + 11) * (W + 64);
    const depth = Math.abs(x - 232) / 232;
    const h = (16 + rand(i + 49) * 81) * depth ** 3;
    if (sea) terrain.coral(x, 245, 12 + h);
    else if (land) front.grass(x, 249, 1 + h / 20, i, true);
    else front.cloud(x - 78, 243, 163, 18 + h, '#251739', '#77395a', i);
  }

  function start(t: number, push = 0) {
    // Filter fractional sprite transforms before the final pixelated display.
    c.imageSmoothingEnabled = true;
    const pan = smooth(0, 6.5, t);
    output.imageSmoothingEnabled = true;
    output.drawImage(back.canvas, -6 - 17 * pan, -6);
    if (sea) {
      for (let i = 0; i < 8; i++) {
        const x = 70 * i + 23 * sin(t * 0.5 + i);
        for (let j = 0; j < 166; j++) {
          box(x - j * 0.6, j, 4 + rand(i) * 22 + j * 0.1, 1, '#9dffff09');
        }
      }
    }
    zoom = push;
    c.clearRect(0, 0, W, H);
    c.save();
    art.glow(200, 130, 125, sea ? '#317ac746' : '#f57f5742');
  }
  function finish(t: number) {
    c.restore();
    output.drawImage(c.canvas, -200 * zoom, -125 * zoom, W * (1 + zoom), H * (1 + zoom));
    const pan = smooth(0, 6.5, t);
    output.drawImage(edge.canvas, -6 - 46 * pan, 0);
    for (let i = 0; i < 80; i++) {
      const x = ((rand(i + 13) * 480 + 480 - t * (3 + 9 * rand(i))) % 480) - 40;
      const y = H - ((rand(i) * H + t * (2 + 9 * rand(i + 11))) % H);
      alpha(0.42 + 0.33 * sin(i + t * 1.8), () => {
        if (sea && i % 8 === 0) {
          oval(x, y, 2, 2, '#63e8ff48');
          pixel(x, y - 1, '#b8fbff');
        } else if (!land && !sea && i % 5 === 0) line(x, y, x + 12, y - 1, '#ffc98e87');
        else pixel(x, y, sea ? '#aefbff' : '#ffe9ac');
      });
    }
    overlay.vignette((t * 10) / 6.5);
  }
  return { ...art, c, start, finish, plan, look, land };
}
