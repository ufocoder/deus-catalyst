import { ease, light } from './hazardLight';
import type { CityPlan } from '../game/settlements';
import { hash, noise } from './noise';
import { scenery } from './scenery';
import { pixelBrush } from './specimen';

const { sin, cos, abs, round, max, min } = Math;

export function cityLayer(width = 320, height = 260) {
  const layer = document.createElement('canvas');
  layer.width = width;
  layer.height = height;
  return layer.getContext('2d')!;
}

// The transparent skyline is a mask for the light from the sky. Shade it only
// when the city changes. Keep the lamp cores bright even on the night side.
export function lightBuildings(c: CanvasRenderingContext2D, cool: boolean, urban: boolean) {
  const pixels = c.getImageData(0, 0, 320, 260);
  const a = pixels.data;
  const lightX = urban ? 218 : 172;
  for (let y = 1; y < 260; y++) {
    for (let x = 1; x < 319; x++) {
      const i = (y * 320 + x) * 4;
      if (a[i + 3] < 128) continue;
      const direction = x < lightX ? 4 : -4;
      const rim = a[i - 1280 + direction + 3] < 96 && y < 191;
      const red = a[i],
        green = a[i + 1],
        blue = a[i + 2];
      const lamp = red > 226 && green > 182 && green > blue * 1.35;
      const emission = min(1, max(0, (max(green, red * 0.85) - 148) / 65)) * (urban || lamp ? 1 : 0.32);
      const cast = 1 - abs(x - lightX) / 310;
      const light = (urban ? 0.79 : 0.48) + cast * 0.28 - max(0, y - 145) * 0.002;
      const brightness = light + ((urban ? 1.12 : 1.04) - light) * emission;
      const edge = rim ? cast * (urban ? 65 : 108) : 0;
      a[i] = red * brightness + edge * (cool ? 0.46 : 1);
      a[i + 1] = green * brightness + edge * 0.86;
      a[i + 2] = blue * (brightness + 0.09) + edge * (cool ? 1 : 0.62) + (1 - emission) * 7;
    }
  }
  c.putImageData(pixels, 0, 0);
  // Downsample just the brightest pixels for a pool of light around each window.
  const buildings = cityLayer();
  buildings.drawImage(c.canvas, 0, 0);
  for (let i = 0; i < a.length; i += 4) a[i + 3] *= max(0, (max(a[i + 1], a[i + 2] * 0.88) - 186) / 69);
  c.putImageData(pixels, 0, 0);
  const glow = cityLayer(64, 52);
  glow.imageSmoothingQuality = 'high';
  glow.drawImage(c.canvas, 0, 0, 64, 52);
  buildings.globalCompositeOperation = 'screen';
  buildings.globalAlpha = 0.6;
  buildings.drawImage(glow.canvas, 0, 0, 320, 260);
  buildings.globalAlpha = 0.28;
  buildings.drawImage(glow.canvas, -5, -5, 330, 270);
  return buildings.canvas;
}

export function cityForeground(
  c: CanvasRenderingContext2D,
  plan: CityPlan,
  urban: boolean,
  ice: boolean,
  towers: boolean,
) {
  const { site, seed } = plan;
  const sea = ice || (!urban && site === 'water');
  const air = !urban && site === 'air';
  const rand = (i: number) => hash(i, seed);
  const front = cityLayer(352);
  const { box, dot } = pixelBrush(front);
  const { halo, field, shade } = scenery(front, seed);
  const near = sea
    ? ['#040d22', '#061b31', '#10314a', '#176479', '#69dac9']
    : site === 'land'
      ? ['#080e20', '#0f2030', '#19414a', '#377763', '#ccde82']
      : ['#0c0c20', '#1c1933', '#472040', '#8a4051', '#f99c5c'];
  // Close plants frame the view. Their silhouettes drift faster than the horizon.
  if (!urban && !air) {
    for (let x = 0; x < 352; x++) {
      const side = abs(x - 176) / 176;
      const top = round(252 - 61 * side ** 4 - 16 * noise(x / 26, seed) - 5 * noise(x / 5, seed));
      for (let y = top; y < 260; y++) {
        const texture = field(x / 11, (y + x * 0.27) / 7) * 3.3 - (y - top) / 4;
        box(x, y, 1, 1, shade(x, y, near, texture + (y === top ? 1 : 0)));
      }
    }
    for (const d of [-1, 1]) {
      for (let i = 0; i < 26; i++) {
        const x = 176 + d * (91 + rand(i + d * 33) * 79);
        const y = 246 - 52 * (abs(x - 176) / 170) ** 4;
        const h = 7 + rand(i + 9) * ((sea ? 88 : 55) * (abs(x - 176) / 170) ** 5 + 10);
        if (ice) {
          for (let j = 0; j < h; j++) {
            const r = (h - j) * 0.12,
              u = x - d * j * 0.28;
            box(u - r, y - j, 2 * r + 1, 1, near[1]);
            box(u - r, y - j, r + 1, 1, near[2]);
            box(u - d * r, y - j, 1, 1, near[4]);
          }
          continue;
        }
        let u = x;
        for (let j = 0; j < h; j++) {
          u = x - d * j * 0.23 + sin(j * 0.1 + i) * j * 0.09;
          box(u, y - j, 2, 2, near[0]);
          if (j % 6 === 0) {
            const sign = j % 12 ? 1 : -1;
            const r = min(9, (h - j) * 0.55);
            for (let k = 0; k < r; k++) {
              const v = y - j - k * 0.7;
              box(u + sign * k, v, 1, 1 + sin((k / r) * Math.PI) * 4, near[1]);
              box(u + sign * k, v, 1, 1, near[3]);
            }
          }
        }
        if (i % 4 === 0) {
          halo(u, y - h, 8, sea ? '#40ffe482' : '#ff793681');
          dot(u, y - h, 1, sea ? '#8affec' : '#ffb972');
        }
      }
    }
  }
  if (air) {
    for (let x = 0; x < 352; x++) {
      const crest = 254 - abs(x - 176) * 0.17 - 21 * noise(x / 42, seed);
      for (let y = round(crest - 9); y < 260; y++) {
        const depth = (y - crest) * 0.14 + field(x / 19, y / 11) * 1.8;
        if (depth < 0) continue;
        box(x, y, 1, 1, shade(x, y, ['#1d193c', '#443467', '#865183', '#efa481'], 2.7 - depth));
      }
    }
  }
  // Wisps of spray, fog or dust cross the foot of the buildings.
  const mist = cityLayer(416, 70);
  const { box: wisp } = pixelBrush(mist);
  for (let x = 0; x < 416; x++)
    for (let y = 0; y < 70; y++) {
      const drift = 31 + 9 * sin(x / 54) + 4 * cos(x / 19);
      const n = field(x / 66, y / 14) - 0.27 - abs(y - drift) / 42;
      if (n <= 0) continue;
      mist.globalAlpha = min(1, n * (air ? 1.18 : 0.69));
      wisp(x, y, 1, 1, sea ? '#4edbed' : urban ? '#69bfff' : site === 'land' ? '#86efc6' : '#ffae84');
    }
  const shadeEdge = c.createRadialGradient(162, 122, 68, 162, 122, 204);
  shadeEdge.addColorStop(0, '#03061600');
  shadeEdge.addColorStop(0.62, '#03061636');
  shadeEdge.addColorStop(1, '#020514d9');
  const { box: pixel, dot: particle } = pixelBrush(c);
  const { halo: glow } = scenery(c, seed);
  return (t: number) => {
    c.drawImage(mist.canvas, round(-48 + 46 * sin(t * 0.096)), urban ? 150 : 157);
    if (!urban) c.drawImage(front.canvas, -16 + round(sin(t * 0.14) * 10), 0);
    c.fillStyle = shadeEdge;
    c.fillRect(0, 0, 320, 260);
    if (urban) {
      if (!towers) return;
      for (const [x, y] of [
        [84, 69],
        [266, 93],
      ]) {
        const blink = (1 + cos(t * 3 + x)) ** 5 / 32;
        c.globalAlpha = blink;
        glow(x, y, 17, '#7df6ffb0');
        pixel(x - 12, y, 25, 1, '#acffff95');
      }
      c.globalAlpha = 1;
    } else
      for (let i = 0; i < (sea ? 56 : 33); i++) {
        const speed = 3 + rand(i + 76) * 10;
        const u = ((rand(i) * 344 + t * speed) % 344) - 12;
        const x = sea ? rand(i) * 320 + sin(t + i) * 4 : u;
        const y = sea
          ? 244 - ((rand(i + 77) * 245 + t * speed) % 245)
          : 113 + rand(i + 20) * 115 + sin(i + t * 0.5) * 7;
        c.globalAlpha = 0.55 + 0.42 * sin(t * 1.3 + i);
        if (sea && i % 5 === 0) {
          particle(x, y, 2, '#b7ffff95');
          particle(x, y, 1, '#143653');
        } else if (i % 4 === 0) glow(x, y, 5, sea ? '#46ffe5cc' : '#ff9947d0');
        pixel(x, y - 1, air ? 3 : 1, 1, sea ? '#dcffff' : '#fff4b1');
      }
    c.globalAlpha = 1;
  };
}

// Reuse the silhouette of the built districts. The outage never dims the sky or the sun.
export function districtOutage(c: CanvasRenderingContext2D, buildings: HTMLCanvasElement, urban: boolean) {
  const shadow = cityLayer();
  shadow.drawImage(buildings, 0, 0);
  const pixels = shadow.getImageData(0, 0, 320, 260);
  const beacons: { x: number; y: number }[] = [];
  const d = pixels.data;
  for (let x = 0; x < 320; x += 40) {
    let best = 0;
    for (let j = x; j < x + 40; j++)
      for (let y = 0; y < 260; y++) {
        const i = (y * 320 + j) * 4;
        if (!d[i + 3]) continue;
        const brightness = Math.max(d[i], d[i + 1], d[i + 2]);
        if (d[i + 3] > 185 && brightness > 140 && brightness - y * 0.4 > best) {
          best = brightness - y * 0.4;
          beacons[x / 40] = { x: j, y };
        }
        d[i] = 4;
        d[i + 1] = 12;
        d[i + 2] = 30;
        d[i + 3] *= brightness > 118 ? 0.98 : 0.56;
      }
  }
  shadow.putImageData(pixels, 0, 0);
  if (urban) {
    shadow.fillStyle = '#06102abd';
    shadow.fillRect(0, 208, 320, 52);
  }
  const { dot } = pixelBrush(c);
  return (t: number) => {
    c.save();
    const phase = (t / 8 + 0.15) % 1;
    // Sweep from district to district without drawing hard cuts through domes and towers.
    const dimming = (x: number) => {
      const a = phase - 0.02 - x * 0.00145;
      const flicker = a < 0.14 ? 0.84 + 0.16 * cos(a * 80) : 1;
      return ease(a * 10) * (1 - ease((a - 0.4) * 10)) * flicker;
    };
    for (let x = 0; x < 320; x += 2) {
      c.globalAlpha = dimming(x);
      if (c.globalAlpha) c.drawImage(shadow.canvas, x, 0, 2, 260, x, 0, 2, 260);
    }
    for (const beacon of beacons) {
      if (!beacon) continue;
      const { x, y } = beacon;
      c.globalAlpha = dimming(x) * (0.7 + 0.3 * sin(t * 4 + x));
      light(c, x, y, 11, '#ff401d');
      dot(x, y, 1, '#ff6849');
    }
    c.restore();
  };
}
