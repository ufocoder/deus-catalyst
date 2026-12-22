import type { Game } from '../game/createGame';
import { drawUniverse } from './universe';
import { draw, drawStar, planetSpin } from './planet';
import { hash } from './noise';
import { ease, light } from './hazardLight';

function surface(width: number, height = width) {
  const plane = document.createElement('canvas');
  plane.width = width;
  plane.height = height;
  return plane.getContext('2d')!;
}

// Follow the home system from the surface to a single light on a spiral arm.
export function homecoming(canvas: HTMLCanvasElement, game: Game) {
  const world = game.planet();
  const galaxy = drawUniverse(canvas);
  const c = canvas.getContext('2d')!;
  const { width: w, height: h } = canvas;
  c.imageSmoothingEnabled = false;
  const disk = surface(w, h);
  disk.drawImage(canvas, 0, 0);
  const star = surface(144);
  const planet = surface(200);
  drawStar(star, 72, 72, 1.65, world, false);
  const unit = Math.min(w, h);
  const cx = w / 2, cy = h / 2;
  const seed = world.starSeed;
  // The galaxy renderer reuses cluster objects as the arms rotate. Keep the
  // camera anchored to the original coordinates, not a changing array slot.
  const { x: tx, y: ty } = galaxy.clusters[Math.floor(hash(seed, 12) * galaxy.clusters.length)] ?? { x: cx, y: cy };
  const layer = (image: HTMLCanvasElement, x: number, y: number, size: number) => {
    c.drawImage(image, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
  };
  return (seconds: number) => {
    const far = ease((seconds - 3.2) / 4.8);
    const near = ease(seconds / 4.2);
    const x = cx + (tx - cx) * far, y = cy + (ty - cy) * far;
    if (far === 1) {
      galaxy.render(.022 * (seconds - 8) * ease((seconds - 8) / 1.5));
    } else {
      c.fillStyle = '#030609';
      c.fillRect(0, 0, w, h);
      if (far > 0) {
        const zoom = 7 ** (1 - far);
        c.globalAlpha = ease(far * 1.7);
        c.drawImage(disk.canvas, x - tx * zoom, y - ty * zoom, w * zoom, h * zoom);
      }
    }
    c.globalAlpha = 1 - far;
    for (let i = 0; far < 1 && i < 520; i++) {
      const depth = 1 + (1 - near) * hash(i, 5) * 1.5 - .7 * far;
      c.fillStyle = i % 9 ? '#35466c' : '#c2ebfd';
      c.fillRect(Math.round(cx + w * (hash(i, seed) - .5) * depth),
        Math.round(cy + h * (hash(i, 28) - .5) * depth), 1, 1);
    }
    c.globalAlpha = 1;
    const distance = unit * (.33 + 1.35 * (1 - near) ** 3) * (1 - far);
    const a = -.55 + seconds * .34;
    const sx = x - Math.cos(a) * distance * (1 - near);
    const sy = y - Math.sin(a) * distance * .51 * (1 - near);
    const size = unit * (.37 + 1.5 * (1 - near) ** 3) * (1 - far) ** 2;
    if (size > 2) {
      light(c, sx, sy, size, '#ffb566', .53);
      layer(star.canvas, sx, sy, size);
    }
    if (far < .9) {
      const px = sx + Math.cos(a) * distance, py = sy + Math.sin(a) * distance * .51;
      const diameter = unit * (.067 + .85 * (1 - near) ** 2) * (1 - far);
      if (diameter > 4) {
        planet.clearRect(0, 0, 200, 200);
        draw(planet, 200, 200, game.decisions(), game.stats(), 'biosphere', world, false, [],
          seconds * planetSpin, 1, true, true, undefined, undefined, game.surface());
        layer(planet.canvas, px, py, diameter);
      }
    }
    if (far > .5) {
      const pulse = .8 + .2 * Math.cos(seconds * 3);
      c.globalAlpha = ease((far - .5) * 2);
      light(c, x, y, 23 * pulse, '#ff9966', .9);
      c.fillStyle = '#ffae69';
      const r = Math.round(6 * pulse);
      c.fillRect(x - r, y, 2 * r + 1, 1);
      c.fillRect(x, y - r, 1, 2 * r + 1);
      c.fillStyle = '#fff6db';
      c.fillRect(x - 1, y - 1, 3, 3);
      c.globalAlpha = 1;
    }
  };
}
