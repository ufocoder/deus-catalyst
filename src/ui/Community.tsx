import { outcrop, victoryLight } from '../render/victory.ts';
import { trackSteps } from '../render/steps';
import { workshop } from '../render/workshop';
import { signalOf } from '../game/culture';
import type { Question } from '../game/community';
import { neighbours, neighbourStage } from '../game/neighbours';
import type { LivingWay } from '../game/civilizations';
import { barterPose, communityLandscape, convey, neighbourOffer, offerings } from '../render/livingWorld';
import { msg } from '../locales/index.ts';
import { drawPredator, drawScarcity } from '../render/groupHazards';
import { toolsStep } from '../game/mindPeriods';
import { drawBiome } from '../render/biomes';
import { settlementPlan } from '../game/settlements';
import { createEffect, onCleanup } from 'solid-js';
import { creatureHabitat } from '../morphology';
import { silhouette, foothold } from '../render/habitat';
import { drawCreature } from '../render/creature';
import { foragingMethod } from '../game/mind';
import { habitat, forage, shellPose } from '../render/foraging';
import { paint } from '../render/paint';
import { groupScale, pixelBrush } from '../render/specimen';
import { hash } from '../render/noise';
import type { Game } from '../game/createGame';
import type { Mind } from '../game/mind';

function socialGroup(choices: number[]) {
  const way = choices[0], leader = choices[4];
  if (choices.length >= 9) {
    // The groups draw closer when they merge and keep separate camps after a pact.
    const gap = choices[8] === 0 ? 34 : 56;
    return [-1, 1].flatMap(side => [
      [120 + gap * side, 80, 68], [120 + (gap + 28) * side, 110, 53],
      [120 + (gap - 21) * side, 120, 45], [120 + gap * side, 132, 32],
    ]);
  }
  if (leader === 0 || choices[7] === 0)
    return [[120,82,103],[56,98,61],[184,98,61],[81,130,38],[159,130,38]];
  if (leader === 1) return [[85,83,79],[155,83,79],[52,123,48],[120,128,50],[188,123,48]];
  if (leader === 2) return [[120,66,59],[65,87,61],[175,87,61],[88,128,57],[152,128,57]];
  if (way === 2) return [[44,77,49],[189,86,54],[114,119,70]];
  if (way === 0) return [[85,81,75],[155,81,75],[119,116,55],[72,129,42],[164,129,42]];
  return [[60,88,77],[176,83,76],[112,128,56]];
}

function creatureBuffer() {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 180;
  return sprite.getContext('2d', { willReadFrequently: true })!;
}

export default function Community(p: { game: Game; mind: Mind; scarcity?: boolean; predator?: boolean; social?: number[];
  victory?: 4 | 5 | 6;
  meetingScene?: Question['meetingScene'];
  call?: { rhythm: string; answered: boolean; family: boolean };
  development?: number; path?: LivingWay; final?: boolean; }) {
  let canvas!: HTMLCanvasElement;
  createEffect(() => {
    const victory = p.victory;
    const world = p.game.origin(),
      m = p.mind,
      stage = m.choices.length;
    const env = creatureHabitat(world, p.game.biology());
    const plan = settlementPlan(world, p.game.biology(), env);
    const clouds = env === 'air',
      sea = env === 'water',
      ice = world.kind === 'icy';
    const method = foragingMethod(m.path, env);
    const grounded = env === 'land' || method === 'swarm';
    const tool = m.expanded ? toolsStep : 2;
    const scarcity = p.scarcity;
    const predator = p.predator;
    const social = p.social;
    const signal = signalOf(m);
    const path = p.path, level = (p.development ?? 0) + (p.final ? 16 : 0);
    const craft = path ? p.game.foundation()?.workshop : undefined;
    const call = p.call;
    const showing = !call && (!signal || stage === tool + 1) && !social && !scarcity && stage > tool && m.choices[tool] <= 1;
    const moving = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const strike = moving && stage === tool + 1;
    const c = canvas.getContext('2d')!;
    c.setTransform(groupScale, 0, 0, groupScale, 0, 0);
    const { box, dot } = pixelBrush(c);
    const creature = creatureBuffer();
    const state = {
      home: world,
      kind: 'creature' as const,
      chemistry: p.game.decisions(),
      biology: p.game.biology(),
      solitary: true,
      stage: 10,
      phase: 4,
      title: msg.tabs.group,
      intellect: p.game.stats().intellect,
    };
    const sky = c.createLinearGradient(0, 0, 0, 157);
    sky.addColorStop(0, ice ? '#24517c' : '#080e2a');
    sky.addColorStop(0.58, sea ? '#176585' : clouds ? '#ac6172' : '#515698');
    sky.addColorStop(1, '#091226');
    c.imageSmoothingEnabled = true;
    const fade = c.createLinearGradient(0, 0, 0, 168);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(0.24, 'black');
    fade.addColorStop(0.86, 'black');
    fade.addColorStop(1, 'transparent');
    const twilight = p.final && scarcity ? c.createRadialGradient(158, 66, 12, 158, 66, 165) : undefined;
    if (twilight) {
      twilight.addColorStop(0, sea ? '#68dfec66' : '#ff884c77');
      twilight.addColorStop(.52, '#60255c19');
      twilight.addColorStop(1, '#070a27aa');
    }
    const meeting = p.meetingScene;
    const visitor = meeting && meeting !== 'barter'
      ? neighbours(world, state.biology, m.guide).find(other => other.id === meeting) : undefined;
    const guestStage = visitor && neighbourStage(world, visitor.path, state.biology);
    // Across habitats only the message reaches the local group.
    const guest = guestStage && creatureHabitat(world, guestStage.biology) === env && {
      context: creatureBuffer(),
      state: { ...state, ...guestStage, intellect: 0 },
    };
    const formation = guest || meeting === 'barter' ? [[63, 83, 91], [177, 83, 91], [42, 110, 47], [198, 110, 47]]
      : social && socialGroup(social);
    const steps = trackSteps();
    const walkingSprite = creatureBuffer();
    function frame(t: number) {
      c.fillStyle = sky;
      c.fillRect(0, 0, 240, 168);
      for (let i = 0; i < 110; i++) {
        const x = hash(i, 3) * 240,
          y = hash(i, 4) * 110;
        const radius = i % 4 ? .4 : .7;
        c.fillStyle = i % 4 ? '#6d99bf' : '#ffebcd';
        c.fillRect(x, y + Math.sin(i + t) * 2, radius, radius);
      }
      if (!sea) {
        dot(158, 58, 22, '#ffb080');
        for (let y = 0; y < 18; y += 4) box(133, 60 + y, 50, 1, '#c27b86');
      }
      for (let x = 0; x < 240; x++) {
        if (ice) box(x, 0, 1, 19 + 7 * Math.sin(x * 0.16) + hash(x, 4) * 6, '#89cfef');
        for (let j = 0; !clouds && j < 3; j++) {
          const y = 93 + j * 22 + 9 * Math.sin(x * 0.058 + j) + 4 * Math.cos(x * 0.13) + hash(x, j) * 3;
          box(x, y, 1, 90, ['#304672', '#172e53', '#0b1830'][j]);
        }
      }
      habitat(c, sea, clouds, t);
      drawBiome(c, plan, groupScale);
      if (victory) victoryLight(c, victory, env, world.terrainSeed);
      if (path) communityLandscape(c, t, path, level);
      if (twilight) {
        c.fillStyle = twilight;
        c.fillRect(0, 0, 240, 168);
      }
      workshop(c, 120, 151, t, craft, m.sense, plan.medium);
      paint(creature, state, t, true);
      const hunger = scarcity ? drawScarcity(c, env, t) : 0;
      const alert = predator ? drawPredator(c, env, t) : 0;
      const progress = call?.answered ? (moving ? Math.min(1, t / 1.8) : 1) : 0;
      const reunion = progress * progress * (3 - 2 * progress);
      const positions = call ? [[66,91,99], [187 - 65 * reunion,call.family ? 102 : 97,call.family ? 52 : 76]]
        : path ? [[78,105,80],[153,109,74],[117,131,43]] : formation ?? [
        [73, 87, 92],
        [167, 87, 92],
        [117, 132, 57],
        [47, 128, 45],
        [192, 128, 45],
      ].slice(0, stage >= 4 ? 5 : 3);
      const barter = meeting === 'barter' ? barterPose(moving ? t : 1.5) : undefined;
      if (grounded && barter) foothold(c, env, 120, 112, 52);
      const local = { sprite: creature.canvas, edge: silhouette(creature) };
      if (guest) paint(guest.context, guest.state, t, true);
      const visitorSprite = guest && { sprite: guest.context.canvas, edge: silhouette(guest.context) };
      // Reach is measured in physical canvas pixels, before the actor transform.
      const reach = showing && m.path === 'arms' ? c.getTransform().transformPoint(shellPose(t)) : undefined;
      const contacts = positions.map(([x, cy, size], i) => {
        const visiting = visitorSprite && x > 120;
        let { sprite, edge } = visiting ? visitorSprite : local;
        if (barter && i < 2) x += (i ? -1 : 1) * (15 * barter.approach - 5);
        if (moving && social && (social.length === 1 && social[0] === 0 ||
          social.length === 9 && social[8] === 0)) {
          x += Math.sign(x - 120) * 26 * Math.max(0, 1 - t / 1.8) ** 2;
        }
        if (alert) {
          const shelter = i === 0 ? 87 : i === 1 ? 135 : 39 + (i - 2) * 29;
          x += (shelter - x) * alert;
          cy += ((i < 2 ? 85 : 123) - cy) * alert;
        } else if (social?.[0] === 1 && social.length < 5) x += (120 - x) * .22 * Math.sin(t * .7);
        if (path === 'nomad') {
          x += 16 * Math.sin(t * .5 - i * .3);
          cy += 5 * Math.cos(t - i);
        }
        x += (x - 120) * .17 * hunger;
        cy += (i < 2 ? 10 : 4) * hunger;
        const scale = size / 180;
        const phase = moving && grounded ? steps(i, x, scale, x > 120 ? -1 : 1) : undefined;
        if (phase !== undefined) {
          paint(walkingSprite, { ...(visiting && guest ? guest.state : state), walking: true, stepPhase: phase }, t, true);
          sprite = walkingSprite.canvas;
          edge = silhouette(walkingSprite);
        }
        const floor = cy + Math.round(size * 0.24);
        const y = grounded
          ? floor - (edge.bottom - 90) * scale
          : cy + Math.sin(t + i) * (clouds ? 4 : 2);
        if (victory && env === 'land') outcrop(c, x, floor, Math.round(size * .34));
        else if (grounded) foothold(c, env, x, floor, Math.round(size * 0.34));
        c.save();
        c.translate(Math.round(x * groupScale) / groupScale, Math.round(y * groupScale) / groupScale);
        if (x > 120) c.scale(-1, 1);
        if (reach && i < 2) {
          c.scale(scale, scale);
          c.translate(-90, -90);
          drawCreature(c, i === 0 ? { ...state, reach } : state, t);
        } else c.drawImage(sprite, -size / 2, -size / 2, size, size);
        c.restore();
        if (barter) return { x: x + (i ? -31 : 31), y: grounded ? floor - 4 : y + 9 };
        if (!meeting && !showing && edge.headY !== 90) return { x, y: y + (edge.headY - 90) * scale };
        return { x: x + (edge.x - 90) * scale * (x > 120 ? -1 : 1), y: y + (edge.y - 90) * scale };
      });
      if (call) {
        // The distant creature answers with the same three beats.
        const beat = Math.floor(t * 2) % 6;
        const replying = call.answered && (beat >= 3 || !moving);
        const x = positions[replying ? 1 : 0][0];
        for (let i = 0; i < 3; i++) {
          const w = call.rhythm[i] === '1' ? 10 : 3;
          const active = !moving || beat === i + (replying ? 3 : 0);
          box(x + (i - 1) * 14 - w / 2, 45, w, 3, !active ? '#467488' : replying ? '#9affc7' : '#9feeff');
        }
      } else if (barter) offerings(c, env, barter, contacts[0], contacts[1]);
      else if (meeting && meeting !== 'barter') neighbourOffer(c, meeting, contacts, moving ? t : .8, env);
      else if (signal && !showing && !scarcity && !predator) convey(c, contacts, signal, t);
      if (showing) {
        const elapsed = m.path === 'land' ? (strike ? t : 2) : t;
        forage(c, method, elapsed, contacts[0], contacts[1], clouds);
      }
      c.save();
      c.globalCompositeOperation = 'destination-in';
      c.fillStyle = fade;
      c.fillRect(0, 0, 240, 168);
      c.restore();
    }
    const start = performance.now();
    frame(predator && !moving ? 2.5 : scarcity ? 1.4 : 0);
    if (moving) {
      const id = window.setInterval(() => {
        if (!document.hidden && canvas.getClientRects().length && !canvas.closest('[inert]')) frame((performance.now() - start) / 1000);
      }, 1000 / 24);
      onCleanup(() => clearInterval(id));
    }
  });
  return (
    <canvas
      class="community"
      width={240 * groupScale}
      height={168 * groupScale}
      ref={canvas}
      role="img"
      aria-label={p.call ? (p.call.family ? msg.tradition.call : msg.tradition.answer) : p.path ? msg.culture.ways[p.path].name : p.predator ? msg.community.predator.scene : p.scarcity ? msg.groupView.kin : msg.groupView.group}
    />
  );
}
