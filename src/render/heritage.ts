import { stellarContour } from './stellarBody';
import { evolvedForm } from '../game/formTraits';
import { sceneMedium, type Medium } from '../game/settlements';
import { atmosphere, platform } from './epilogueHabitat';
import { gold, type Cast } from './epilogueStage';
import { msg } from '../locales/index.ts';
import type { Game } from '../game/createGame';
import type { Future } from '../game/heritage';
import type { Discovery } from '../game/rareEvents';
import { neighbours } from '../game/neighbours';
import { anatomyPath, successionTurn } from '../scenarios/evolution';
import { creatureForm, creatureHabitat, gait } from '../morphology';
import { drawCreature } from './creature';
import { silhouette } from './habitat';
import { ease } from './hazardLight';
import { hash, noise } from './noise';
import { pixelBrush } from './specimen';
import { draw as drawPlanet } from './planet';
import { firstDivision } from './vesicle';
import { observatory, settlementMemory } from './heritageLandscapes';
import { aqua, blend, cool, dark, warm, white, mix, renderPixels, type PixelScene } from './pixelScene';

const { sin, cos, round, floor, abs, PI } = Math;
type Brush = Parameters<PixelScene>[0];
type Memory = { [K in Discovery]: (typeof msg.rare)[K] extends { caption: string } ? K : never }[Discovery];
export type StoryArt = Memory | 'split' | 'monument' | 'growth' | 'ruins' | Future;
export function discoveryArt(id: Discovery, choice?: number): StoryArt | undefined {
  if (id === 'ruins' || id === 'split') return id;
  if (id === 'silence') return 'oldSun';
  if (id === 'thirdVoice') return 'deepSignal';
  if (id === 'remains' && choice === 1) return 'monument';
  if (id === 'birthplace' && choice === 1) return 'growth';
  if ('caption' in msg.rare[id]) return id as Memory;
}

export function artCaption(id: StoryArt) {
  if (id === 'split' || id === 'ruins') return msg.council[id];
  if (id === 'growth') return msg.council.city;
  if (id === 'monument') return msg.council.monument;
  return id in msg.futures ? msg.futures[id as Future].caption : msg.rare[id as Memory].caption;
}

function surface(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return canvas.getContext('2d', { willReadFrequently: true })!;
}

function creatureState(g: Game, body: readonly number[]) {
  return {
    home: g.origin(),
    chemistry: g.decisions(),
    biology: body,
    stage: body.length === 4 ? 1 : 10,
    phase: 0,
    solitary: true,
    smallPortrait: true,
    intellect: g.stats().intellect,
    title: '',
    kind: 'creature' as const,
  };
}

// Both tablet scenes use the same successor to the extinct civilization.
function dawnVisitor(g: Game) {
  const home = g.origin(),
    body = g.biology();
  const adjacent = neighbours(home, body, g.neighbours().guide);
  const others = adjacent.filter((n) => creatureForm(home, n.path) !== creatureForm(home, body));
  return (
    others.find((n) => n.id !== g.successor()?.id && n.id !== g.past()?.other) ??
    others[0] ??
    adjacent[adjacent.length - 1]
  );
}

// Transform the tool's screen position into the creature's local coordinates.
// The actor and the scenery share a pixel grid, including the rim lighting.
export function finaleCast(g: Game, visitor?: readonly number[]): Cast {
  return (b, role) => {
    const body = role === 'visitor' ? visitor ?? dawnVisitor(g).path : g.biology();
    const state = creatureState(g, body);
    const env = creatureHabitat(state.home, body);
    const form = creatureForm(state.home, body);
    const articulated =
      gait(state.home, body) === 'upright' ||
      [msg.forms.upright, msg.forms.yeti, msg.forms.climber, msg.forms.octopus, msg.forms.webbedOctopus].includes(form);
    const ctx = surface(180);
    const species = evolvedForm(state.home, body);
    let sailPose: Uint8ClampedArray | undefined;
    let anchor = 143;
    if (env === 'land') {
      drawCreature(ctx, state, 0);
      anchor = silhouette(ctx).bottom + 1;
    }
    return (t, x, ground, size, pose = {}) => {
      if (pose.alpha === 0) return;
      const hover = env === 'land' ? 0 : 4 * sin(1.7 * t) - 5;
      const scale = size / 180,
        sign = pose.flip ? -1 : 1;
      const top = pose.floating ? round(ground - size / 2) : round(ground - anchor * scale + hover);
      const reach = pose.target
        ? { x: 90 + (sign * (pose.target[0] - x)) / scale, y: (pose.target[1] - top) / scale }
        : undefined;
      const a = pose.alpha ?? 1;
      if (pose.floating) {
        // The anatomical landmarks are authored on the open pose at 6 s.
        // Animate skin, limbs and organs together in stellarContour.
        if (!sailPose) {
          ctx.clearRect(0, 0, 180, 180);
          drawCreature(ctx, { ...state, stellar: true }, 6);
          sailPose = ctx.getImageData(0, 0, 180, 180).data;
        }
        stellarContour(b.dot, sailPose, species, size, x, top, sign, t, pose.light ?? gold, a);
        return;
      }
      ctx.clearRect(0, 0, 180, 180);
      drawCreature(ctx, { ...state, reach, backView: pose.backView }, t);
      const pixels = ctx.getImageData(0, 0, 180, 180).data;
      b.oval(x, ground + 1, size * 0.24, 3, dark, a * 0.56);
      const col = [0, 0, 0];
      for (let j = 0; j < size; j++)
        for (let i = 0; i < size; i++) {
          const k = 4 * (floor((j + 0.5) / scale) * 180 + floor((i + 0.5) / scale));
          if (!pixels[k + 3]) continue;
          const px = x + sign * (i - size / 2),
            py = top + j;
          const edge = !pixels[k + 4 + 3] || !pixels[k - 180 * 4 + 3];
          col[0] = pixels[k];
          col[1] = pixels[k + 1];
          col[2] = pixels[k + 2];
          if (pose.tint) {
            // Reflected light is strongest on the bright, forward-facing side.
            const brightness = (col[0] + col[1] + col[2]) / 765;
            const strength = brightness * (.17 + .53 * i / size);
            for (let channel = 0; channel < 3; channel++)
              col[channel] = mix(col[channel], pose.tint[channel], strength);
          }
          const rim = pose.tint ? .68 : .33;
          b.dot(px, py, edge ? blend(col, pose.light ?? gold, rim) : col, (a * pixels[k + 3]) / 255);
        }
      if (pose.target && !articulated && !pose.backView) {
        const [u, v] = pose.target;
        for (let i = 0; i < 32; i++) {
          const f = i / 32;
          b.dot(
            mix(x + sign * size * 0.14, u, f),
            mix(top + size * 0.52, v, f) + sin(PI * f) * 3,
            aqua,
            0.74,
          );
        }
      }
    };
  };
}

function specimen(g: Game, body: readonly number[]) {
  const ctx = surface(180);
  const state = creatureState(g, body);
  const land = creatureHabitat(state.home, body) === 'land';
  let time = -1,
    bottom = 0;
  return (c: CanvasRenderingContext2D, t: number, x: number, y: number, size: number, mirror = false) => {
    if (t !== time) {
      time = t;
      ctx.clearRect(0, 0, 180, 180);
      drawCreature(ctx, state, t);
      bottom = land ? silhouette(ctx).bottom + 1 : 135;
    }
    c.save();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'medium';
    c.translate(x, land ? round(y) : y);
    c.scale(((mirror ? -1 : 1) * size) / 180, size / 180);
    c.drawImage(ctx.canvas, -90, -bottom);
    c.restore();
  };
}

function stone(b: Brush) {
  for (let y = 0; y < 180; y++)
    for (let x = 0; x < 400; x++) {
      const u = x + noise(x / 43, y / 35) * 16;
      const seam = noise(u / 74, y / 16 + u * 0.002);
      const grain = 0.3 * noise(x / 6, y / 8) + hash(x, y) * 0.16 + 0.55 * seam;
      b.dot(x, y, blend([17, 12, 30], [142, 72, 48], grain));
      if (seam < 0.15) b.dot(x, y, dark, 0.72);
    }
  b.glow(175, 76, 155, warm, 0.45);
}

function imprint(g: Game, id: 'remains' | 'fossil' | 'stoneArt'): PixelScene {
  const original = g.successor() ? anatomyPath(g.biologyChoices().slice(0, successionTurn)) : g.biology();
  const sample = surface(180);
  if (id === 'stoneArt') {
    const { oval, dot } = pixelBrush(sample);
    const count = [msg.forms.upright, msg.forms.yeti].includes(creatureForm(g.origin(), g.biology())) ? 3 : 5;
    for (let i = 0; i < count; i++) {
      const a = i / (count - 1) - 0.5;
      for (let j = 0; j < 57 - Math.abs(a) * 32; j++) dot(90 + a * (49 + j * 0.55), 89 - j, 5, '#fff');
    }
    oval(90, 97, 30, 30, '#fff');
    oval(90, 128, 15, 21, '#eee');
  } else {
    const body = id === 'remains' ? original : original.slice(0, 4);
    specimen(g, body)(sample, 1, 90, 148, 174);
  }
  const pixels = sample.getImageData(0, 0, 180, 180).data;
  return (b) => {
    stone(b);
    const marks: [number, number, number][] = [];
    function trace(x: number, y: number, size: number) {
      for (let j = 2; j < 178; j++)
        for (let i = 2; i < 178; i++) {
          const k = (i + j * 180) * 4;
          if (!pixels[k + 3] || hash(i, j) < 0.075) continue;
          const edge = !pixels[k - 721] || !pixels[k - 1];
          const shade = edge ? 1 : 0.21 + (0.64 * pixels[k + 1]) / 255;
          const u = x + round((i - 90) * size),
            v = y + round((j - 90) * size);
          b.dot(u, v, [45, 20, 27], 0.69);
          marks.push([u, v, shade]);
        }
    }
    trace(200, 88, 0.95);
    if (id === 'stoneArt') {
      trace(120, 103, 0.51);
      trace(277, 76, 0.56);
    }
    return (t) => {
      const light = 74 + 250 * ease(t / 5.4);
      for (const [x, y, a] of marks) {
        const power = 0.12 + 0.83 * ease((light - x + 26) / 38);
        b.dot(x, y, id === 'stoneArt' ? warm : white, power * a);
      }
      b.glow(light, 98, 70, warm, 0.49, 143);
      for (let j = 0; j < 48; j++)
        b.dot((hash(j, 3) * 400 + t * 5) % 400, (hash(j, 9) * 180 + t * 3) % 180, white, 0.43);
    };
  };
}

function meeting(id: StoryArt, medium: Medium): PixelScene {
  return (b) => {
    const motion = medium === 'land' ? undefined : atmosphere(b, medium);
    if (medium === 'land') {
      b.space(31, [94, 79, 163]);
      b.glow(203, 112, 219, [255, 148, 109], 1.18, 102);
      b.mountain(116, 56, 33, [[36, 37, 74], [77, 65, 112], warm]);
      b.mountain(141, 29, 53, [dark, [31, 40, 65], cool]);
    }
    if (medium === 'air' && id === 'dawn') platform(b, 197, 143, 62, .43);
    if (medium !== 'air')
      for (let i = 0; i < 500; i++) b.dot(hash(i, 1) * 400, 143 + hash(i, 2) * 30, cool, hash(i, 3) * 0.52);
    return (t) => {
      motion?.(t);
      if (id === 'refound') {
        for (const side of [-1, 1])
          for (let i = 0; i < 80; i++) {
            const x = 200 + side * (64 - i * 0.49 + 8 * noise(i / 12, side)),
              y = 143 - i;
            b.line(x, y, x + side * 20, y, [12, 20, 45]);
            b.line(x, y, x + side * (2 + 5 * noise(i / 7, 2)), y, [46, 79, 99]);
            if (i % 6 === 0) b.dot(x, y, aqua, 0.4);
          }
        for (let i = 0; i < 3; i++) {
          const u = (t * 0.42 + i / 3) % 1;
          b.glint(263 - 127 * u, 108 + sin(u * PI) * 17, aqua, 1.3 * sin(PI * u));
        }
      }
      if (id === 'allyReturns') {
        b.oval(200, 136, 51, 9, [23, 46, 74]);
        for (let i = 0; i < 7; i++) {
          const x = 164 + i * 12,
            y = 131 - 6 * cos(i * 2);
          if (i) b.line(x - 12, 131 - 6 * cos((i - 1) * 2), x, y, aqua, 0.45);
          b.glint(x, y, i % 2 ? cool : warm, 1 + 0.54 * cos(t * 3 - i));
        }
      }
      if (id === 'manyHands' || id === 'privateMind') {
        const web = id === 'manyHands';
        const point = (i: number, r: number): [number, number] => [
          200 + cos((i * PI) / 4) * r,
          101 + sin((i * PI) / 4) * r * 0.77,
        ];
        for (let i = 0; i < 8; i++) {
          const end = point(i, 48 + 3 * sin(t + i));
          const pulse = (t * 0.42 + i * 0.14) % 1;
          const connected = web || i !== 5 || t < 1 || t > 3;
          if (connected) b.line(200, 101, ...end, web ? warm : aqua, 0.76);
          if (web)
            for (let j = 1; j <= 4; j++)
              b.line(...point(i, j * 11), ...point(i + 1, j * 11), white, ease(t * 1.6 - j + 0.6));
          else b.oval(...end, 6, 6, connected ? [21, 111, 126] : dark);
          if (connected) b.glint(...point(i, pulse * 48), i === 5 ? warm : aqua, 1.34);
        }
      }
      if (id === 'ownTrail') {
        for (let j = 0; j < 20; j++) {
          const x = 234 + j * 5;
          b.dot(x, 148 + 3 * sin(j * 0.36), warm, 0.85 * ease(t * 0.35 - j * 0.045));
        }
        for (let j = 0; j < 9; j++) {
          const x = 342 + 15 * sin(j * 9),
            y = 138 - 13 * hash(j, 8);
          b.line(345, 148, x, y, [55, 113, 102]);
          b.oval(x, y, 3, 2, [255, 159, 79]);
          b.dot(x - 1, y - 1, white);
        }
      }
      if (id === 'windHomes')
        for (let i = 0; i < 3; i++) {
          const x = 200 + (i - 1) * (55 + 42 * ease(t / 6)) + 7 * sin(t + i),
            y = 51 + 12 * sin(t * 0.9 + i * 3);
          b.oval(x, y, 23, 17, dark);
          b.oval(x, y - 1, 21, 15, [189, 95, 66]);
          for (let j = -2; j <= 2; j++) {
            b.oval(x + j * 7, y - 4, 4, 10 - abs(j), warm);
            b.line(x + j * 8, y + 12, x + j * 4, y + 30, white, 0.7);
            b.box(x + j * 4, y + 30, 5, 7, dark);
            b.box(x + j * 4 + 1, y + 31, 2, 3, warm);
          }
          b.glow(x, y + 30, 21, warm, 0.75);
        }
      if (id === 'dawn') {
        b.box(149, 120, 96, 23, [35, 36, 61]);
        for (let k = 0; k < 4; k++) {
          b.line(149, 122 + k * 5, 244, 122 + k * 5, white, 0.62);
          for (let j = 0; j < 16 * ease((t - k * 0.58) / 3); j++)
            b.box(155 + j * 5, 123 + k * 5, 1 + (j % 3), 2, aqua);
        }
        b.glow(189, 117, 69, aqua, ease(t / 4));
      }
      for (let j = 0; j < 44; j++) b.dot(hash(j, 8) * 400, 90 + 52 * cos(j + t * 0.34), white, 0.34);
    };
  };
}

export function heritagePainter(c: CanvasRenderingContext2D, g: Game, id: StoryArt) {
  if (id === 'stoneArt' || id === 'fossil' || id === 'remains') return renderPixels(c, imprint(g, id));
  if (id === 'oldSun' || id === 'deepSignal' || id === 'observers') return renderPixels(c, observatory(id));
  if (id === 'rewild' || id === 'peers' || id === 'growth' || id === 'ruins' || id === 'monument')
    return renderPixels(c, settlementMemory(id, sceneMedium(g.origin(), g.biology())));
  if (id === 'birthplace' || id === 'wardens') {
    const draw = renderPixels(c, firstDivision);
    const { dot, oval } = pixelBrush(c);
    return (t: number) => {
      draw(t * 1.55);
      if (id === 'wardens')
        for (let i = 0; i < 12; i++) {
          const a = (i * PI) / 6 + t * 0.07,
            x = 200 + 119 * cos(a),
            y = 89 + 65 * sin(a);
          oval(x, y, 4, 6, '#081530');
          oval(x, y, 3, 4, '#529a91');
          dot(x, y, 2, '#b4ffb2');
        }
    };
  }
  if (id === 'orbitalView') {
    const planet = surface(300),
      { box, oval } = pixelBrush(c);
    const world = g.planet(),
      life = g.surface(),
      chemistry = g.decisions(),
      stats = g.stats();
    return (t: number) => {
      drawPlanet(
        planet,
        300,
        300,
        chemistry,
        stats,
        'city',
        world,
        false,
        [],
        t * 0.054,
        1,
        false,
        true,
        undefined,
        undefined,
        life,
      );
      c.fillStyle = '#061325';
      c.fillRect(0, 0, 400, 180);
      c.drawImage(planet.canvas, 50, -60);
      for (const s of [-1, 1]) {
        const x = 200 + s * 148;
        for (let j = 0; j < 5; j++)
          oval(x + s * j * 5, 90, 33, 156, j === 0 ? '#aed9ec' : j === 1 ? '#465779' : '#101529');
        for (let j = -4; j <= 4; j++) box(x - 12 * s, 90 + j * 16, 4, 2, j % 3 ? '#a0eaff' : '#ffb988');
      }
    };
  }
  const home = g.origin(),
    body = g.biology();
  let other;
  if (id === 'dawn') other = dawnVisitor(g);
  else if (id === 'refound' || id === 'allyReturns') {
    const adjacent = neighbours(home, body, g.neighbours().guide);
    other = adjacent.find((n) => n.id === g.past()?.other) ?? adjacent[0];
  }
  const medium = sceneMedium(home, body);
  const draw = renderPixels(c, meeting(id, medium));
  const player = specimen(g, body);
  const guest = other ? specimen(g, other.path) : player;
  return (t: number) => {
    draw(t);
    const walk = ease(t / 5);
    if (id === 'split' || id === 'ownTrail') {
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const departing = id === 'split' || (s === 1 && i === 2);
          const distance = 25 + 42 * i + (departing ? 42 * walk : 0);
          const height = medium === 'land' ? 145 : [121, 145, 109][i];
          player(c, t, 200 + s * distance, height, 48 + i * 6, s < 0);
        }
    } else if (id === 'windHomes') player(c, t, 152 + 45 * sin(t * 0.8), 135, 68);
    else if (id === 'dawn') guest(c, t, 300 - 38 * walk, 143, 109, true);
    else {
      player(c, t, 104, 143, 119);
      c.save();
      if (id === 'refound') c.globalAlpha = 0.08 + 0.92 * ease(t / 3);
      guest(c, t, 312 - 26 * walk, 143, 107, true);
      c.restore();
    }
  };
}
