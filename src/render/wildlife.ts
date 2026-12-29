import { adaptationProgress } from './organGrowth.ts';
import { evolvedForm } from '../game/formTraits.ts';
import { Wildlife, wildlifeFPS, type HabitatState } from '../game/wildlife';
import { settlementPlan } from '../game/settlements';
import { drawCreature } from './creature';
import { groupScale, pixelBrush, type SpecimenState } from './specimen';
import { backdrop, foothold, silhouette } from './habitat';
import { drawBiome } from './biomes';
import { hash } from './noise';
import { light } from './hazardLight';

const { sin, cos, round } = Math;

function layer() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 180;
  return canvas.getContext('2d', { willReadFrequently: true })!;
}

export function wildlifeScene(c: CanvasRenderingContext2D, p: SpecimenState, env: HabitatState, patch: Wildlife) {
  const actor = layer(), kin = layer(), visitor = env.visitor && layer();
  const { dot, box, oval } = pixelBrush(c);
  const plan = settlementPlan(p.home, p.biology, env.habitat);
  const land = env.habitat === 'land', air = env.habitat === 'air';
  const mirror = ['iceWalker','iceSeal','fanWing','deepSinger','iceBorer','webbedOctopus','glider'].includes(env.id);
  const floor = 127;
  const ink = '#111531', amber = '#ffb44d', pearl = '#fff6b8', mint = '#81ffe4';
  const pose = { ...p, solitary: true, wind: env.weather === 'storm' ? 2 : 1 };
  // These species have their own timed animation cycles.
  const realTime = (id?: string) => id === 'fourWinged' || id === 'kamnezvon' || id === 'echolov';
  const nativeSpeed = realTime(env.id);
  const visitorNativeSpeed = env.visitor && realTime(evolvedForm(p.home, env.visitor.biology));
  function ring(x: number, y: number, r: number, color: string) {
    for (let i = 0; i < 32; i++) box(x + r * cos(i * Math.PI / 16), y + r * sin(i * Math.PI / 16), 1, 1, color);
  }
  function animal(sprite: CanvasRenderingContext2D, x: number, y: number, k: number, left: boolean, bottom: number) {
    c.save();
    if (land) {
      y = floor - (bottom + 1 - 90) * k;
      oval(x, floor, 32 * k, 2, '#14122a88');
    }
    c.translate(round(x), round(y));
    c.scale(left !== mirror ? -k : k, k);
    c.drawImage(sprite.canvas, -90, -90);
    c.restore();
  }
  function prey(x: number, y: number, t: number) {
    const beat = sin(11 * t);
    if (patch.hunt === 'filter') {
      for (let j = 0; j < Math.min(11, 2 + patch.availableFood/5); j++) {
        const a = j * 2.4 + t;
        const u = x + cos(a) * j, v = y + sin(a) * j;
        dot(u, v, 1, j % 3 ? amber : mint);
        box(u, v - 1, 1, 1, pearl);
      }
      return;
    }
    // Scene numbers are not chronological. Keep prey microscopic through specialization.
    if (env.habitat === 'water' && p.biology[29] == null) {
      const pulse = sin(3 * t);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + .18 * pulse;
        dot(x + 6 * cos(a), y + 6 * sin(a), 1, amber);
      }
      oval(x, y, 6, 6, ink);
      oval(x, y, 5, 5, amber);
      oval(x, y - 1, 4, 3, pearl);
      dot(x + pulse, y, 2, '#d45349');
      box(x - 3, y - 3, 2, 1, '#fff');
      return;
    }
    if (patch.hunt === 'dig') {
      for (let i = 0; i < 5; i++) {
        const v = y - 2 * sin(t * 5 + i) - i * .6;
        dot(x + i * 2, v, 3, ink);
        dot(x + i * 2, v - 1, 2, i % 2 ? '#f39364' : pearl);
      }
      box(x, y - 1, 1, 1, ink);
      return;
    }
    if (air) {
      for (const d of [-1, 1]) oval(x + 2, y + d * (4 + 2 * beat), 4, 3, '#adefffce');
    } else if (land) {
      for (let j = -1; j <= 1; j++) box(x + j * 4 + beat, y + 2, 1, 4, ink);
    } else {
      for (let j = 0; j < 5; j++) box(x + 5 + j, y - j + beat * 2, 1, 2 * j + 1, '#ff9261');
      oval(x, y - 3, 3, 2, '#f97956');
    }
    oval(x, y, 7, 4, ink);
    oval(x, y, 6, 3, amber);
    oval(x - 1, y + 1, 4, 1, pearl);
    box(x + 1, y - 3, 2, 5, '#d45349');
    dot(x - 3, y - 1, 1, ink);
    box(x - 4, y - 2, 1, 1, '#fff');
  }
  let development = 0;
  let lastAdultX = patch.adult.x, lastKinX = patch.kin.x, lastGuestX = patch.visitorX;
  return (reduced = false) => {
    const { adult, kin: friend, time: t, action, young, nest, bite } = patch;
    c.save();
    c.setTransform(groupScale, 0, 0, groupScale, 0, 0);
    c.imageSmoothingEnabled = false;
    backdrop(c, env.habitat, p.home.kind === 'icy', t);
    drawBiome(c, plan, groupScale);
    if (land) foothold(c, 'land', 90, floor, 82, plan.snowy);
    // Stable plant locations. Food availability controls growth, not animation time.
    const harsh = env.weather === 'cold' || env.weather === 'heat' || env.weather === 'hunger';
    const growth = Math.min(1, patch.availableFood / 65) * (harsh ? .55 : 1);
    if (!air) for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const root = 90 + side * (55 + 3*j), base = land ? floor : 144 - j;
        const height = round((5 + 13*hash(j,side)) * growth);
        for (let k = 0; k < height; k++) {
          const x = root + round(k*.19*sin(t+j+k*.12));
          box(x,base-k,1,1,harsh ? '#a47a5f' : '#2d827c');
          if (k%4 === 2) box(x+(k%8===2 ? -2 : 1),base-k,2,1,harsh ? '#cb995d' : '#75cba1');
        }
      }
    }
    if (env.weather === 'flare' || env.weather === 'heat') light(c, 118, 36, 90, '#ff9143', .35);
    if (env.weather === 'storm' || env.weather === 'cold' || plan.snowy) {
      const wind = env.weather === 'storm';
      for (let i = 0; i < 50; i++) {
        const x = (hash(i, 7) * 180 + t * (wind ? 56 : 5)) % 180;
        const y = (hash(i, 3) * 180 + t * (6 + i % 10)) % 180;
        box(x, y, wind ? 5 : 1, 1, wind ? '#ffd4a477' : '#dcfaffbb');
      }
    }
    actor.clearRect(0, 0, 180, 180);
    kin.clearRect(0, 0, 180, 180);
    const growing = p.stage === 6 && p.biology[28] !== undefined && p.biology[29] === undefined;
    const elapsed = growing && !reduced ? development++ / wildlifeFPS : undefined;
    const adaptation = elapsed === undefined ? undefined
      : env.id === 'kamnezvon' || env.id === 'echolov' ? Math.min(.68, elapsed / 10)
      : adaptationProgress(elapsed);
    drawCreature(actor, { ...pose, adaptation, walking: !reduced && adult.x !== lastAdultX, grip: bite || undefined }, nativeSpeed ? t : t * 1.55);
    drawCreature(kin, { ...pose, adaptation, walking: !reduced && friend.x !== lastKinX }, (nativeSpeed ? t : t * 1.82) + 1.2);
    if (env.migration && !land && p.biology[29] != null) {
      // Distant members of the same population follow the seasonal current.
      const count = Math.min(3, Math.ceil(env.migration/4));
      for (let j=0; j<count; j++) {
        const x = round((t*8 + 30*j + 55)%210)-15;
        const y = round(38+4*j+2*sin(t+j));
        c.save();
        c.globalAlpha = .42;
        c.drawImage(actor.canvas,x-12,y-12,24,24);
        c.restore();
      }
    }
    lastAdultX = adult.x;
    lastKinX = friend.x;
    const adultEdge = land ? silhouette(actor) : undefined;
    const bottom = adultEdge?.bottom ?? 90;
    const kinEdge = land ? silhouette(kin) : undefined;
    const foot = kinEdge?.bottom ?? 90;
    const ay = land ? floor - (bottom - 90) * .63 : adult.y;
    const ky = land ? floor - (foot - 90) * .31 : friend.y;
    const mouth = { x: adult.x + 29, y: ay };
    animal(actor, adult.x, adult.y, .63, false, bottom);
    animal(kin, friend.x, friend.y, .31, false, foot);
    const guest = patch.visiting;
    if (visitor && env.visitor && patch.visitorX < 184) {
      visitor.clearRect(0, 0, 180, 180);
      drawCreature(visitor, { ...pose, biology: env.visitor.biology, walking: !reduced && land && patch.visitorX !== lastGuestX }, visitorNativeSpeed ? t : t * 1.3);
      animal(visitor, patch.visitorX, 58, .34, !mirror, land ? silhouette(visitor).bottom : 90);
    }
    lastGuestX = patch.visitorX;
    const contactX = guest ? patch.visitorX : friend.x;
    const contactY = guest ? (land ? floor - 12 : 58) : ky;
    if (patch.feeding) {
      const x = patch.prey.x, y = land ? floor - 6 : patch.prey.y;
      if (patch.hunt === 'sonar') {
        for (const r of [t * 21 % 29, (t * 21 + 14) % 29]) ring(mouth.x, mouth.y, r, '#8efeffbb');
      } else if (patch.hunt === 'lure') {
        light(c, mouth.x, mouth.y, 19 + 6 * sin(t * 6), mint, .65);
        dot(mouth.x, mouth.y, 2, mint);
      } else if (patch.hunt === 'dig') {
        for (let i = 0; i < 6; i++) box(x + i * 2, y + 2 - 4 * sin(i + t * 6), 2, 2, '#edb777');
      }
      prey(x, y, t);
    } else if (action === 'shelter' && patch.prey.x > 0) {
      prey(patch.prey.x, land ? floor - 6 : patch.prey.y, t);
    }
    if (bite) {
      for (let i = 0; i < 9; i++) {
        const r = bite * (8 + i);
        dot(mouth.x + r * cos(i * 2.4), mouth.y + r * sin(i * 2.4), 1, i % 2 ? amber : pearl);
      }
    }
    if (action === 'signal' || action === 'contest') {
      const color = action === 'signal' ? mint : '#ff9878';
      ring(contactX + (guest ? -8 : 8), contactY + (!guest && kinEdge && kinEdge.headY !== 90 ? (kinEdge.headY - 90) * .31 : -6), 4 + (t * 12) % 10, color);
      ring(adult.x + (guest ? 12 : -12), ay + (adultEdge && adultEdge.headY !== 90 ? (adultEdge.headY - 90) * .63 : -8), 4 + (t * 12 + 5) % 10, color);
    }
    if (action === 'share' || action === 'feed') {
      const f = (t * 1.6) % 1;
      const to = action === 'feed' ? young : { x: contactX, y: contactY };
      dot(adult.x + f * (to.x - adult.x), ay + f * ((land ? floor - 9 : to.y) - ay) - 13 * sin(f * Math.PI), 2, amber);
    }
    if (patch.broodAge >= 0 && patch.growth < 0 && patch.brood !== 'live') {
      const bud = patch.brood === 'bud';
      const x = land ? adult.x + 25 : bud ? adult.x - 16 : nest.x, y = land ? floor - 6 : bud ? adult.y + 21 : nest.y;
      for (const d of [-1, 1]) {
        oval(x + d * 4, y, 4, 6, ink);
        oval(x + d * 4, y, 3, 5, bud ? mint : pearl);
        dot(x + d * 4, y + sin(t * 4), 2, bud ? '#378fa0' : amber);
        box(x + d * 4 - 1, y - 3, 1, 2, '#fff');
      }
    }
    if (patch.growth >= 0) {
      const size = .13 + Math.min(.13, patch.growth * .022);
      animal(kin, young.x, young.y, size, young.x > adult.x && patch.growth < 6, foot);
      if (patch.growth < 1) ring(young.x, land ? floor - 9 : young.y, 8 + 8 * patch.growth, pearl);
    }
    c.restore();
  };
}
