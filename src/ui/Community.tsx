import { drawScarcity } from '../render/groupHazards';
import { toolsStep } from '../game/mindPeriods';
import { drawBiome } from '../render/biomes';
import { settlementPlan } from '../game/settlements';
import { createEffect, onCleanup } from 'solid-js';
import { creatureHabitat } from '../morphology';
import { silhouette, foothold } from '../render/habitat';
import { drawCreature } from '../render/creature';
import { habitat, forage, shellPose } from '../render/foraging';
import { paint } from '../render/paint';
import { pixelBrush } from '../render/specimen';
import { hash } from '../render/noise';
import type { Game } from '../game/createGame';
import type { Mind } from '../game/mind';

export default function Community(p: { game: Game; mind: Mind; scarcity?: boolean }) {
  let canvas!: HTMLCanvasElement;
  createEffect(() => {
    const world = p.game.origin(),
      m = p.mind,
      stage = m.choices.length;
    const env = creatureHabitat(world, p.game.biology());
    const plan = settlementPlan(world, p.game.biology(), env);
    const clouds = env === 'air',
      sea = env === 'water',
      ice = world.kind === 'icy';
    const grounded = env === 'land' || m.path === 'swarm';
    const tool = m.expanded ? toolsStep : 2;
    const scarcity = p.scarcity;
    const showing = !scarcity && stage > tool && m.choices[tool] <= 1;
    const moving = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const strike = moving && stage === tool + 1;
    const start = performance.now() / 1000;
    const c = canvas.getContext('2d')!;
    const { box, dot } = pixelBrush(c);
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 180;
    const creature = sprite.getContext('2d', { willReadFrequently: true })!;
    const state = {
      home: world,
      kind: 'creature' as const,
      chemistry: p.game.decisions(),
      biology: p.game.biology(),
      solitary: true,
      stage: 10,
      phase: 4,
      title: 'Группа',
      intellect: p.game.stats().intellect,
    };
    const sky = c.createLinearGradient(0, 0, 0, 157);
    sky.addColorStop(0, ice ? '#24517c' : '#080e2a');
    sky.addColorStop(0.58, sea ? '#176585' : clouds ? '#ac6172' : '#515698');
    sky.addColorStop(1, '#091226');
    c.imageSmoothingEnabled = false;
    const fade = c.createLinearGradient(0, 0, 0, 168);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(0.24, 'black');
    fade.addColorStop(0.86, 'black');
    fade.addColorStop(1, 'transparent');
    function frame(t: number) {
      c.fillStyle = sky;
      c.fillRect(0, 0, 240, 168);
      for (let i = 0; i < 110; i++) {
        const x = hash(i, 3) * 240,
          y = hash(i, 4) * 110;
        box(x, y + Math.sin(i + t) * 2, 1, 1, i % 4 ? '#6d99bf' : '#ffebcd');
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
      drawBiome(c, plan);
      paint(creature, state, t, true);
      const hunger = scarcity ? drawScarcity(c, env, t) : 0;
      const positions = [
        [73, 87, 92],
        [167, 87, 92],
        [117, 132, 57],
        [47, 128, 45],
        [192, 128, 45],
      ].slice(0, stage >= 4 ? 5 : 3);
      const edge = silhouette(creature);
      const contacts = positions.map(([x, cy, size], i) => {
        x += (x - 120) * .17 * hunger;
        cy += (i < 2 ? 10 : 4) * hunger;
        const scale = size / 180;
        const floor = cy + Math.round(size * 0.24);
        const y = grounded
          ? Math.round(floor - (edge.bottom - 90) * scale)
          : Math.round(cy + Math.sin(t + i) * (clouds ? 4 : 2));
        if (grounded) foothold(c, env, x, floor, Math.round(size * 0.34));
        c.save();
        c.translate(x, y);
        if (x > 120) c.scale(-1, 1);
        if (showing && i === 0 && m.path === 'arms') {
          c.scale(scale, scale);
          c.translate(-90, -90);
          drawCreature(c, { ...state, reach: shellPose(t) }, t);
        } else c.drawImage(sprite, -size / 2, -size / 2, size, size);
        c.restore();
        return { x: x + (edge.x - 90) * scale * (x > 120 ? -1 : 1), y: y + (edge.y - 90) * scale };
      });
      if (showing) {
        const elapsed = m.path === 'land' ? (strike ? Math.max(0, t - start) : 2) : t;
        forage(c, m.path, elapsed, contacts[0], contacts[1], clouds);
      }
      c.save();
      c.globalCompositeOperation = 'destination-in';
      c.fillStyle = fade;
      c.fillRect(0, 0, 240, 168);
      c.restore();
    }
    frame(scarcity ? 1.4 : 0);
    if (moving) {
      const id = window.setInterval(() => {
        if (!document.hidden) frame(performance.now() / 1000);
      }, 90);
      onCleanup(() => clearInterval(id));
    }
  });
  return (
    <canvas
      class="community"
      width="240"
      height="168"
      ref={canvas}
      role="img"
      aria-label={p.scarcity ? 'Группа сородичей остаётся без пищи' : 'Группа сородичей'}
    />
  );
}
