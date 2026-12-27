import { climate } from '../game/livingWorlds.ts';
import { orbitalClimate } from '../game/orbitalClimate.ts';
import { ease } from './hazardLight.ts';
import { drawFleet } from './neighbourCities.ts';
import type { PlanetLife } from '../game/planetLife';
import { drawFlare } from './hazards.ts';
import { drawRings, ringLight, ringRadius } from './satellites.ts';
import { seaLevel, orbitalDistances, atmosphere as getAir, type System } from '../world.ts';
import type { Era, Chemistry } from '../game/types';
import { coolingProgress, floodLevel, iceFront } from './orbitalHazards.ts';
import { hash, noise } from './noise.ts';

const colors = {
  bloom: ['#c5ffbb', '#54ecc4', '#16b59e', '#237983', '#204264'],
  microbes: ['#ffc8ef', '#bd8ddf', '#8168bf', '#51418e', '#332653'],
  haze: ['#ffda96', '#dd9765', '#b56961', '#734957', '#402a48'],
  abyss: ['#258acf', '#1a65ad', '#204991', '#1e3268', '#191f43'],
  shelf: ['#b8ffff', '#5ae4ef', '#21b6ca', '#277caa', '#275076'],
  peaks: ['#fbdfb8', '#c19979', '#826a67', '#58485b', '#30293f'],
  ember: ['#ff9137', '#f6531b', '#cc3318', '#90172b', '#57132b'],
  basalt: ['#bd5540', '#913044', '#631930', '#39172b', '#201b30'],
  stone: ['#b79894', '#826577', '#564555', '#373043', '#211d32'],
  sea: ['#76efff', '#25addc', '#2677d4', '#2a4d9d', '#292747'],
  land: ['#a1dc85', '#41b069', '#228258', '#185554', '#20313e'],
  sand: ['#ffe0a0', '#dfa566', '#b76d45', '#824542', '#48283c'],
  ice: ['#fffaff', '#e1e6ff', '#b5c8ff', '#788bb7', '#435578'],
  crystal: ['#fffcf4', '#d2edff', '#91bde6', '#587eb4', '#364a7d'],
  mist: ['#ebffff', '#b3f4ff', '#74bfdd', '#487fa0', '#324367'],
  lava: ['#ffdd72', '#ff9835', '#ff531c', '#db3120', '#8c1831'],
};

export const planetSpin = .042;

// Project visible surface normals onto the storm's local east and south axes.
// Start on the near hemisphere, then follow the belts at their rotation rate.
function giantStorm(seconds: number) {
  const lon = .46 - seconds * planetSpin;
  const east = Math.sin(lon), front = Math.cos(lon);
  const latitude = -.24, level = Math.sqrt(1 - latitude * latitude);
  return (x: number, y: number, z: number) => {
    const meridian = x * east + z * front;
    if (level * meridian + latitude * y < .80) return;
    const dx = (x * front - z * east) / .4;
    const dy = (y * level - meridian * latitude) / .26;
    const r = Math.sqrt(dx * dx + dy * dy);
    if (r >= 1.48) return;

    // Shear the existing belts around the eye. The inner clouds turn faster.
    const twist = (1 - r / 1.48) ** 2 * 4.7;
    const a = Math.atan2(dy, dx) + twist;
    const warp = .26 * (r * Math.sin(a) - dy);
    const phase = a - seconds * .59 + .32 * Math.sin(2 * a - seconds * .53);
    const wisps = noise(3 * r, 3 * Math.sin(phase) + 2 * r) - .5;
    const spiral = 2 * phase - 5 * r + .9 * wisps;
    const crest = Math.sin(spiral) + .36 * Math.sin(2 * spiral + r * 9) + .38 * wisps;
    return { warp, r, crest };
  };
}

function displayRadius(world: System) {
  return world.kind === 'giant' ? 34 : Math.round(23 + (world.radius - 4000) / 350);
}

type PlanetSize = Pick<System, 'kind' | 'radius' | 'rings'>;

export function overviewRadius(world: PlanetSize) {
  const radius = world.kind === 'giant'
    ? (world.rings ? 41 : 46) + (world.radius - 45000) / 5000
    : 20 + (world.radius - 4000) * 9 / 4000;
  return Math.round(radius / 4);
}

// Close-up framing lets the rings extend beyond the edges of the viewport.
export function pickerRadius(world: PlanetSize, width: number, height: number) {
  const radius = world.kind === 'giant'
    ? 65 + (world.radius - 45000) / 5000
    : 38 + (world.radius - 4000) * 14 / 4000;
  return Math.round(radius * Math.min(width, height) / 160);
}

export function planetRadius(world: System, width: number, height: number, large: boolean, era?: Era) {
  const scale = Math.min(width, height) >= 160 ? 2 : 1;
  // Leave room between the limb and the vignette for the approaching comet.
  const limit = large && era === 'comet' ? 19 : world.rings ? 21 : world.moons.length ? 30 - 2.5 * world.moons.length : 34;
  return Math.round(Math.min(limit, displayRadius(world) * (large ? 1.17 : 1)) * scale);
}

// Keep a cold orbit's permanent ice separate from transient ice ages.
// Reconstruct the retreat after stellar brightening even on a restored turn.
function restingFrost(world: System, d: readonly number[], coldOrbit: boolean, progress: number) {
  if (d.length < 3) return 0;
  if (d.length === 3) {
    const wasCold = orbitalClimate(world, d.slice(0, 2)).risk === 'freeze';
    return Number(wasCold) + (Number(coldOrbit) - Number(wasCold)) * ease(progress);
  }
  if (coldOrbit) return d.length === 4 ? 1 - .3 * ease(progress) : .7;
  const since = world.age - world.brightening;
  if (since >= 0 && since < 3 && world.initialFlux < world.flux &&
      orbitalClimate({ ...world, flux: world.initialFlux }, d).risk === 'freeze') {
    return .7 * (1 - ease((since + progress) / 3));
  }
  return 0;
}

export function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  d: readonly number[],
  s: Chemistry,
  era: Era,
  world: System,
  star: boolean | 'overview' = false,
  positions: number[][] = [],
  angle = 0,
  progress = 1,
  update = false,
  large = false,
  selectable?: System['candidates'],
  coolingTime?: number,
  life?: PlanetLife,
  floodTime?: number,
  currentTime?: number,
  vortexTime?: number,
  ash = era === 'eruption' ? 1 : 0,
  radius = planetRadius(world, w, h, large, era),
) {
  const { floor, abs, sqrt, sin } = Math;
  const early = era === 'origins';
  const youngRock = early && world.kind === 'rocky';
  const molten = youngRock && d.length < 2;
  const firstBasins = youngRock && d.length === 2;
  const coldOrbit = d.length >= 2 && orbitalClimate(world, d).risk === 'freeze';
  const habitat = world.biosphere;
  const firstFreeze = early && d.length === 2 && coldOrbit;
  const coldTime = coolingTime ?? (era === 'ice' || firstFreeze ? Infinity : 0);
  const baseline = restingFrost(world, d, coldOrbit, progress);
  const cooling = baseline + (1 - baseline) * coolingProgress(coldTime);
  // The atmosphere scene ends with small pools. Give them time to fill before ice advances.
  const pooling = firstBasins && coldOrbit ? ease(coldTime / 1.5) : 1;
  let polarFront: number | undefined;
  if (firstBasins && coldOrbit) {
    // Start beyond the limb, including the terrain relief added to the latitude.
    const limit = iceFront(Infinity);
    polarFront = 1.3 + (limit - 1.3) * ease((coldTime - 1.5) / 2.5);
  } else if (world.kind === 'rocky' && cooling > 0) {
    polarFront = 1.3 + (iceFront(Infinity) - 1.3) * cooling;
  }
  const crackWidth = [.035, .005, .085][d[0]] ?? .022;
  const iceLimit = habitat === 'glacier' ? .61 : 1.02;
  const heatTarget = early
    ? 0.035 * (world.volcanism - 1) + ([0.12, 0.025, 0.32][d[0]] ?? 0.23) + (s.energy - 48) / 500
    : 0.18;
  // By the end of the first turn only narrow volcanic fissures are still glowing.
  const residualHeat = Math.max(0, Math.min(.045, heatTarget * .14));
  const heat = molten && d.length === 1
    ? .23 + (residualHeat - .23) * ease(progress) : heatTarget;
  const waterTarget = seaLevel(world, d);
  const initialSea = youngRock && d.length >= 3 && progress < 1 ? seaLevel(world, d.slice(0, -1)) : waterTarget;
  const water = floodTime !== undefined ? floodLevel(waterTarget, floodTime)
    : firstBasins ? waterTarget * ease(progress) * (.72 + .28 * pooling)
    : initialSea + (waterTarget - initialSea) * ease(progress);
  const scale = Math.min(w, h) >= 160 ? 2 : 1;
  const cx = floor(w / 2),
    cy = floor(h * 0.5);
  function pixel(x: number, y: number, color: string, size = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, size, size);
  }
  // Flat bands of nebula, sparse pinpoints and four-point stars.
  const mx = floor(cx / scale),
    my = floor(cy / scale);
  if (!update) {
    ctx.save();
    ctx.scale(scale, scale);
    for (let y = 0; y < h / scale; y++)
      for (let x = 0; x < w / scale; x++) {
        const dust =
          noise(x / 30 + 4, y / 30) +
          0.24 * noise(x / 8, y / 8) -
          (abs(y - my + (x - mx) * 0.48) * scale) / h;
        pixel(x, y, dust > 0.78 ? '#463845' : dust > 0.57 ? '#2d2736' : dust > 0.31 ? '#1a1927' : '#0d0e19');
        if (hash(x + 73, y) > 0.995) pixel(x, y, '#908198');
      }
    ctx.restore();
  }
  if (!star) {
    ctx.save();
    ctx.scale(scale, scale);
    for (const [x, y] of [
      [mx - 31, my - 26],
      [mx + 30, my + 25],
      [mx + 24, my - 29],
    ]) {
      const glow = sin(angle * 45 + x) > 0.25;
      pixel(x - 1, y, glow ? '#e39e86' : '#945e58');
      pixel(x + 1, y, '#e39e86');
      pixel(x, y - 1, '#e39e86');
      pixel(x, y + 1, '#e39e86');
      pixel(x, y, glow ? '#fff2cb' : '#cf9b89');
    }

    ctx.restore();
  }
  if (star) return drawSystem(ctx, cx, floor(h / 2), world, d, s, era, positions, star === 'overview', selectable, life);

  // Sample the same height field for slopes, shores and volcanic fissures.
  function height(u: number, v: number) {
    const warp = noise(u * 3 + 9, v * 3) * 0.65;
    const a = 2.2 * u + warp + world.terrainSeed,
      b = 2.5 * v + warp + 5;
    return (
      0.6 * noise(a, b) +
      0.25 * noise(a * 2.3, b * 2.3) +
      0.11 * noise(a * 6, b * 6) +
      0.04 * noise(a * 14, b * 14)
    );
  }
  const air = getAir(world, d);
  const atmosphere = d.length >= 2 && air.pressure >= 0.25;
  if (!update && large) {
    const halo = ctx.createRadialGradient(cx, cy, radius - 1, cx, cy, radius + 14);
    halo.addColorStop(
      0,
      molten
        ? '#ff602b75'
        : life?.smog ? '#ff8b4588' : life?.photosynthesis ? '#55ffca88' : atmosphere
          ? '#59cdff77'
          : '#bddcff30',
    );
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
  }
  if (world.rings && !update) drawRings(ctx, cx, cy, radius, false);
  const cover =
    -.32 * ease(ash) +
    (early && d.length === 2 ? 0.6 * (1 - progress) : 0) +
    (air.pressure >= 8 ? 0.79 : air.pressure >= 1 ? 0.92 : 1.04) -
    (air.gas === 1 ? 0.06 : 0);
  const storm = world.kind === 'giant' && vortexTime !== undefined ? giantStorm(vortexTime) : undefined;
  const cosine = Math.cos(angle),
    sine = sin(angle);
  for (let j = -radius; j <= radius; j++)
    for (let i = -radius; i <= radius; i++) {
      const x = i / radius,
        y = j / radius;
      if (x * x + y * y > 1) continue;
      const z = sqrt(Math.max(0, 1 - x * x - y * y));
      // Rotate the sampling coordinates on the sphere, keeping the light source fixed.
      const longitude = x * cosine + z * sine,
        depth = z * cosine - x * sine;
      const eddy = storm?.(x, y, z);
      const u = longitude / (0.86 + 0.14 * depth) + 0.32 * (1 - depth),
        v = y / (0.86 + 0.14 * depth) + 0.16 * (1 - depth) + (eddy?.warp ?? 0);
      const terrain = height(u, v);
      const slope = terrain - height(u - 0.016, v - 0.016);
      const light = (world.sunlight - 1) * .1 + (world.rings
        ? x * ringLight[0] + y * ringLight[1] + z * ringLight[2]
        : .63 * z - .48 * x - .55 * y);
      const dither = ((i + j) & 1) * 0.34;
      const tone = (relief: number) => Math.min(4, Math.max(0, floor(3.2 - light * 3.1 + dither - relief)));
      let shade = tone(slope * 14);
      let palette = early || life || habitat ? colors.sand : colors.land;
      if (world.kind === 'giant') {
        const vortex = world.rings ? 1 : Math.hypot((u - 0.35) * 0.6, v - 0.25);
        const band = sin(29 * v + 3 * terrain + u * 0.9 + sin(vortex * 23) * Math.max(0, 1 - vortex * 5) * 4);
        palette =
          vortex < 0.1 ? colors.basalt : band > 0.4 ? colors.peaks : band < -0.65 ? colors.mist : colors.sand;
        shade = tone(band * 0.6 + terrain - 0.5);
        if (cooling > 0) {
          // Ice crystals travel with the cloud belts, including near the equator.
          // Wind shears adjacent belts in opposite directions around a storm.
          const wind = u + .18 * sin(13 * v) * sin(angle * 6);
          const dx = (wind - .22) * .53, dy = v + .28;
          const eye = Math.hypot(dx, dy);
          const twist = Math.max(0, 1 - eye * 3.8) ** 2 * (7 + sin(angle * 10));
          const flow = v + dx * sin(twist) + dy * (Math.cos(twist) - 1);
          const streak = sin(flow * 29 + terrain * 3 + wind * .9);
          const cloud = .42 * streak + noise(wind * 4 + world.terrainSeed, flow * 21);
          if (cloud > 1.42 - cooling * .78) {
            palette = cloud > .76 ? colors.crystal : colors.mist;
            shade = tone(.3 + .8 * streak + .32 * sin(95 * flow + 4 * terrain));
          }
        }
      } else if (world.kind === 'icy') {
        // The ocean is beneath the crust. Local heat exposes water only along
        // the original faults, which close from the edges as the crust thickens.
        const seam = abs(terrain - .49);
        const gap = crackWidth * (1 - cooling);
        if (seam < gap) palette = d.length < 3 || terrain < water - .1 ? colors.abyss : colors.sea;
        else if (seam < gap + .013 * cooling) palette = colors.shelf;
        else if (seam < crackWidth + .02 || terrain > .55 || terrain < cooling * .75) {
          palette = seam < crackWidth + .02 ? colors.mist : colors.ice;
          shade = tone(slope * 12 - (seam < .015 ? .45 : 0));
        } else palette = colors.mist;
      } else if (molten) {
        const crack = abs(terrain - 0.49);
        const vein = abs(noise(u * 5 + terrain * 3, v * 5) - 0.5);
        const fault = Math.min(crack, vein * 3 + 0.025);
        palette = heat < 0.08 ? colors.stone : colors.basalt;
        if (fault < heat * 0.64) palette = colors.ember;
        if (fault < heat * 0.38) {
          palette = colors.lava;
          shade = Math.min(4, floor((fault / heat) * 7) + floor(tone(0) / 2));
        } else if (crack > 0.15) {
          // Raised rims and shaded floors of impact craters.
          for (const [px, py, r] of [
            [-0.36, -0.38, 0.13],
            [0.28, 0.29, 0.17],
            [0.53, -0.42, 0.09],
            [-0.51, 0.34, 0.075],
          ]) {
            const dist = ((u - px) ** 2 + (v - py) ** 2) / (r * r);
            if (dist < 1.3) shade = tone(((dist > 0.72 ? -1 : 1) * (u - px + (v - py))) / r);
          }
        }
      } else {
        // Preserve the original ocean colours under a coastal surge.
        const elevation = terrain - (floodTime === undefined ? water : waterTarget);
        if (elevation < 0) {
          palette = elevation < -0.17 ? colors.abyss : elevation < -0.035 ? colors.sea : colors.shelf;
          shade = tone(0);
        } else if (elevation < 0.022) palette = colors.sand;
        else if (d[8] === 1 && terrain > .61) palette = colors.stone;
        else if (terrain > 0.73) palette = colors.peaks;
        if (firstBasins || (youngRock && d.length === 3 && progress < 1 && hash(i, j) > progress)) {
          if (elevation >= 0) palette = colors.stone;
        } else if (abs(y) + terrain * .24 > iceLimit || (terrain > .84 && elevation > .2)) {
          palette = colors.ice;
        }
      }
      // Use the rotating terrain coordinates for both colonies and settlements.
      const floating = world.kind === 'giant';
      const sea = palette === colors.sea || palette === colors.shelf;
      if (life?.life && !molten) {
        const patch = noise(u * 9 + world.terrainSeed, v * 9 + terrain * 3);
        if ((floating || sea) && patch > (life.photosynthesis ? .71 : .84) - life.growth * .5)
          palette = life.photosynthesis ? colors.bloom : colors.microbes;
        if (life.vegetation && palette === colors.sand && patch > .54 - life.growth)
          palette = colors.land;
        if (life.scarred && patch < .34 && world.kind === 'rocky' && !sea && palette !== colors.ice) palette = colors.stone;
      }
      if (habitat && !molten && palette !== colors.ice) {
        if (habitat === 'green' && palette === colors.sand && terrain < .71) palette = colors.land;
        if (habitat === 'young' && terrain > .64 && slope > .026) palette = colors.ember;
        if (habitat === 'recovery' && terrain > water && terrain < water + .068 && !life?.vegetation)
          palette = colors.basalt;
        if (habitat === 'ancient' && terrain > .67) palette = colors.peaks;
      }
      // A current bends away from its old course. Flecks travel with the flow.
      if (currentTime !== undefined && terrain < water && palette !== colors.ice) {
        const shift = Math.min(1, currentTime / 4);
        const bend = .27 * sin(3.9 * u - shift * 2.4) + .09 * sin(8 * u + currentTime * .35);
        const cross = (v - bend) * 40;
        const strand = floor(cross / 3);
        if (abs(cross) < 9 && cross - strand * 3 < 1.15) {
          const pulse = sin(u * 18 + strand * 4 - currentTime * 4);
          if (pulse > -.3) {
            palette = pulse > .91 ? colors.mist : colors.shelf;
            shade = tone(.35 * pulse);
          }
        }
      }
      // The leading edge follows the contour of newly inundated land only.
      const flooded = floodTime !== undefined && terrain >= waterTarget && terrain < water && palette !== colors.ice;
      if (flooded) {
        const depth = water - terrain;
        const ripple = sin(115 * depth + floodTime * 3 + 2 * sin(7 * u + 5 * v));
        const crest = depth < .009 || (depth < .052 && ripple > .94);
        palette = crest ? colors.mist : depth < .06 ? colors.shelf : colors.sea;
        shade = tone(crest ? .65 : slope * 6 + .2 * ripple);
      }
      if (polarFront !== undefined) {
        const frost = abs(y) + terrain * .21 + noise(14*u, 16*v)*.06 - polarFront;
        if (frost > 0) {
          palette = frost < .025 ? colors.mist : colors.ice;
          shade = tone(slope * 10 + (frost < .025 ? .9 : .2));
        }
      }
      const wind = u + 0.12 * sin(angle * 2);
      const curl = noise(wind * 3 + 9, v * 3) + 0.32 * sin(wind * 6 + v * 3);
      const clouds =
        noise(wind * 2 + 8, v * 6 + wind * 2 + curl) +
        0.22 * noise(wind * 8, v * 15) +
        0.09 * noise(wind * 17, v * 30);

      if (!flooded && atmosphere && clouds > cover && (world.kind !== 'giant' || clouds > 1.17)) {
        const dusty = world.kind === 'rocky' && (life?.scarred || air.gas === 2);
        palette = life?.smog ? colors.haze : dusty ? colors.stone : colors.mist;
        shade = tone((clouds - cover) * 5);
      }
      if (eddy) {
        const { r, crest } = eddy;
        if (r < .16) {
          palette = colors.basalt;
          shade = tone(-2.8 + r * 9);
        } else if (r < .25 || (crest > .26 && r < .83 + crest * .24)) {
          palette = r < .25 || crest > .85 ? colors.crystal : colors.peaks;
          shade = tone(.46 + crest * .58 + (terrain - .5) * 1.3);
        } else if (r < .77 + crest * .12) {
          palette = crest < -.72 ? colors.basalt : colors.haze;
          shade = tone(crest * .46 - .77 + (terrain - .5) * 1.7);
        }
      }
      let color = palette[shade];
      if (d[4] === 0 && early && clouds > 0.98 && abs(sin(j * 0.45) * 3 - i - 9 * scale) < 0.9)
        color = '#f4faff';
      if (z < 0.26 && light > 0) {
        if (d[4] === 1) color = '#d899ff';
        else if (atmosphere) color = molten ? '#ff965b' : '#9aeaff';
      }
      if (life?.lights && light < .25 && z > .15) {
        const inhabited = floating || (life.habitat === 'water' ? terrain < water : terrain >= water);
        const density = noise(9 * u, 9 * v + world.terrainSeed);
        if (inhabited && density > .75 - life.lights * .32) {
          const lamp = hash(floor(u * 68), floor(v * 68));
          if (lamp > .86 - life.lights * .38)
            color = lamp > .94 ? '#fff9bd' : life.habitat === 'water' ? '#54faff' : '#ffae4f';
        }
      }
      pixel(cx + i, cy + j, color);
    }
  if (world.rings) drawRings(ctx, cx, cy, radius, true);
}

// A pixel corona, granulation, cool spots and loops above the limb.
export function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  world: System,
  storm: boolean,
) {
  const { sqrt, sin, cos, atan2, PI, floor } = Math;
  const seed = world.starSeed + world.age * 0.09;
  const activity = storm ? 4 : world.flares;
  const radius = Math.round((22 + world.stellarLight * 3 + world.age * 0.04) * scale);
  const palette = {
    M: ['#811631', '#bc1d31', '#f7392a', '#ff6541', '#ff9870', '#ffcd90'],
    K: ['#a52334', '#e64422', '#ff6425', '#ff9236', '#ffcc67', '#fff2bc'],
    G: ['#cb6424', '#ed9523', '#ffbe24', '#ffe164', '#fff4af', '#fffde5'],
    A: ['#63799e', '#93accc', '#c4dcff', '#e6f4ff', '#f5fbff', '#ffffff'],
    B: ['#273ea4', '#416dda', '#639bff', '#8cc8ff', '#b5ebff', '#e7fcff'],
    O: ['#202198', '#2838d9', '#245cf9', '#338dff', '#63d2ff', '#b7f7ff'],
  }[world.star.type];
  const extent = Math.ceil(radius * 1.45);
  for (let j = -extent; j <= extent; j++)
    for (let i = -extent; i <= extent; i++) {
      const x = i / radius,
        y = j / radius,
        r = sqrt(x * x + y * y);
      if (r > 1) {
        const a = atan2(y, x);
        const ray = noise(12 * cos(a) + seed, 12 * sin(a)) + 0.45 * noise(48 * cos(a), 48 * sin(a));
        const glow = (r - 1) / (0.12 + 0.025 * activity + 0.16 * ray);
        if (glow > 1) continue;
        ctx.globalAlpha = glow < 0.07 ? 1 : glow < 0.26 ? 0.52 : glow < 0.6 ? 0.24 : 0.1;
        ctx.fillStyle = glow < 0.07 ? palette[4] : palette[1];
      } else {
        ctx.globalAlpha = 1;
        const z = sqrt(1 - r * r);
        const u = (x * 8) / (0.6 + 0.4 * z) + seed,
          v = (y * 8) / (0.6 + 0.4 * z);
        const field = noise(u, v);
        const grain = noise(u * 4 + field * 3, v * 4) + 0.3 * hash(i, j);
        const n = floor(field * 2.7 + grain * 2.2 + z * 1.6 - 0.9);
        ctx.fillStyle = field < 0.088 && z > 0.4 ? palette[0] : palette[Math.max(0, Math.min(5, n))];
      }
      ctx.fillRect(cx + i, cy + j, 1, 1);
    }
  ctx.globalAlpha = 1;
  for (let k = 0; k < 2 + activity * 2; k++) {
    const angle = seed + k * 2.4;
    const height = 0.1 + 0.16 * hash(k, seed) + 0.035 * activity;
    for (let i = 0; i <= 100; i++) {
      const t = i / 100,
        a = angle + 0.13 * cos(t * PI);
      const r = radius * (0.96 + height * sin(t * PI) + 0.015 * sin(t * PI * 6));
      const x = cx + Math.round(r * cos(a)),
        y = cy + Math.round(r * sin(a));
      ctx.fillStyle = palette[0];
      ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.fillStyle = palette[4];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return radius;
}

export const orbits = orbitalDistances.map((distance) => Math.round(distance * 76));

export function systemDiameter(world: System) {
  const outer = Math.max(world.home, ...world.bodies.map((body) => body.slot));
  // Leave room for the outer planet, its selection marker and the edge fade.
  return (orbits[outer] + 24) * 2;
}
function drawSystem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  world: System,
  decisions: readonly number[],
  stats: Chemistry,
  era: Era,
  bodies: number[][],
  overview: boolean,
  selectable?: System['candidates'],
  life?: PlanetLife,
) {
  const { floor, round, sin, cos, sqrt } = Math;
  const seed = world.starSeed;
  bodies.length = 0;
  function position(slot: number, phase: number, time: number) {
    const distance = orbits[slot];
    const a = phase + (time * 0.043 + world.age * 0.56) * (80 / distance) ** 1.5;
    bodies[slot] = [cx + round(distance * cos(a)), cy + round(distance * sin(a))];
  }
  const dot = (x: number, y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  };
  ctx.fillStyle = 'rgba(4,8,21,.58)';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  orbits.forEach((distance, i) => {
    if (i !== world.home && !world.bodies.some((o) => o.slot === i)) return;
    for (let n = 0; n < 1000; n++) {
      const a = (n * Math.PI) / 500;
      dot(
        cx + round(distance * cos(a)),
        cy + round(distance * sin(a)),
        overview ? '#485773' : i === world.home ? '#68c7de' : '#414353',
      );
    }
  });
  // The close pair shares the luminosity budget and stays inside the first orbit.
  const pair = climate(world) === 'binary';
  const starRadius = drawStar(ctx, cx - (pair ? 9 : 0), cy, pair ? .82 : 1.3, world, era === 'radiation');
  if (pair) drawStar(ctx, cx + 25, cy - 13, .39, { ...world, starSeed: seed + 31 }, false);
  function neighbor(index: number, radius: number, palette: string[]) {
    const [px, py] = bodies[index];
    const planet = world.candidates.find(body => body.slot === index);
    if (overview && planet) radius = overviewRadius(planet);
    const giant = planet?.kind === 'giant';
    const rings = planet?.rings;
    bodies[index][2] = rings ? Math.ceil(ringRadius(radius)) : radius;
    const direction = [(cx - px) / orbits[index], (cy - py) / orbits[index], .46] as const;
    if (rings) drawRings(ctx, px, py, radius, false, direction);
    for (let j = -radius; j <= radius; j++)
      for (let i = -radius; i <= radius; i++) {
        const x = i / radius,
          y = j / radius;
        if (x * x + y * y > 1) continue;
        const z = sqrt(1 - x * x - y * y);
        const light = x * direction[0] + y * direction[1] + z * direction[2];
        const texture =
          giant
            ? sin(17 * y + 2 * x + world.age * 0.4 + noise(x * 3 + seed, y * 4) * 2)
            : noise(x * 4 + seed + index * 7 + world.age * 0.08, y * 4) * 2 - 1;
        const tone = floor(2.6 - light * 1.9 + texture * 0.92);
        const spot = giant && !rings && Math.hypot((x - 0.35) * 0.6, y - 0.25) < 0.14;
        dot(px + i, py + j, spot ? colors.basalt[3] : palette[Math.min(4, Math.max(0, tone))]);
      }
    if (rings) drawRings(ctx, px, py, radius, true, direction);
  }
  const background = document.createElement('canvas');
  background.width = ctx.canvas.width;
  background.height = ctx.canvas.height;
  background.getContext('2d')!.drawImage(ctx.canvas, 0, 0);
  const active = overview && selectable ? new Set(selectable.map(body => body.slot)) : null;
  const visible = overview ? world.orbits.filter((o) => o.birth === 0) : world.bodies;
  const preview = document.createElement('canvas');
  preview.width = preview.height = 80;
  const buffer = preview.getContext('2d')!;
  if (!overview && world.kind !== 'giant') draw(buffer, 80, 80, decisions, stats, era, world, false, [], 0, 1, false, false, undefined, undefined, life);
  const radius = displayRadius(world);
  function frame(time: number) {
    ctx.drawImage(background, 0, 0);
    for (const body of visible) {
      position(body.slot, body.phase, time);
      const growth = body.slot === world.mergedInto ? 2 : 0;
      const size = body.power + growth + (world.age - body.birth < 3 ? -1 : 0);
      if (active && !active.has(body.slot)) ctx.globalAlpha = 0.38;
      if (body.kind === 'giant') neighbor(body.slot, 11 + size, colors.sand);
      else if (body.kind === 'rocky')
        neighbor(body.slot, 5 + size, world.age < 5 ? colors.ember : colors.basalt);
      else neighbor(body.slot, 6 + size, world.stellarLight === 2 ? colors.mist : colors.ice);
      ctx.globalAlpha = 1;
    }
    if (overview) return;
    position(world.home, world.orbits.find((o) => o.slot === world.home)!.phase, time);
    if (era === 'radiation') drawFlare(ctx, cx, cy, starRadius, bodies[world.home], time);
    const [px, py] = bodies[world.home];
    if (world.kind === 'giant') neighbor(world.home, 14, colors.sand);
    else {
      ctx.save();
      ctx.beginPath();
      bodies[world.home][2] = 10;
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(preview, 40 - radius, 40 - radius, 2 * radius, 2 * radius, px - 10, py - 10, 20, 20);
      ctx.restore();
    }
    const edge = bodies[world.home][2] + 4;
    if (life?.settlements.length) drawFleet(ctx, px, py, edge, time, life.settlements);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        for (let n = 0; n < 6; n++) {
          dot(px + a * edge, py + b * (edge - n), '#84e9ff');
          dot(px + a * (edge - n), py + b * edge, '#84e9ff');
        }
  }
  frame(performance.now() / 1000);
  return frame;
}
