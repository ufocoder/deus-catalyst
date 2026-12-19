import { msg } from '../locales/index.ts';
import { createEffect, onCleanup } from 'solid-js';
import type { Game } from '../game/createGame';
import { settlementPlan } from '../game/settlements';
import { biome } from '../render/biomes';
import { settlementArt } from '../render/settlement';
import { scenery } from '../render/scenery';
import { pixelBrush } from '../render/specimen';

// Keep the same landscape, building materials and styles as the first village.
export default function Settlement(props: { game: Game; turns: number; danger?: string }) {
  const home = props.game.origin();
  const plan = settlementPlan(home, props.game.biology());
  let canvas!: HTMLCanvasElement;
  createEffect(() => {
    const turns = props.turns;
    const danger = props.danger;
    const c = canvas.getContext('2d')!;
    const { box, oval } = pixelBrush(c);
    const { halo } = scenery(c, home.terrainSeed);
    const { ledge, build, shimmer, lamp } = settlementArt(c, plan, home.terrainSeed, 260, 180);
    const sea = plan.medium === 'ice' || plan.medium === 'water';
    const sky = c.createLinearGradient(0, 0, 0, 170);
    sky.addColorStop(0, '#050923');
    sky.addColorStop(.55, sea ? '#047693' : '#c06172');
    sky.addColorStop(1, '#110e29');
    c.fillStyle = sky;
    c.fillRect(0, 0, 260, 180);
    biome(c, plan);
    if (!sea) {
      halo(168, 53, 47, '#ff964db0');
      oval(168, 53, 13, 13, '#ffe4a0');
    }
    const choices = props.game.community()?.choices;
    const power = choices?.[12];
    const spread = power === 2 || choices?.[11] === 1 || choices?.[11] === 2;
    const centre = power === 0 ? 27 : spread ? 12 : 20;
    const side = spread ? 17 : 14;
    const districts = [
      [130, 102, centre], [spread ? 60 : 76, 115, side], [spread ? 200 : 184, 115, side], [44, 88, 10], [216, 88, 10],
      [100, 79, 12], [160, 79, 12], [105, 137, 16], [155, 137, 16],
    ].slice(0, 3 + Math.floor(turns / 2.5));
    const roads: number[][] = [];
    for (const [i, [x, y]] of districts.entries()) {
      if (!i) continue;
      const [u, v] = districts[i === 3 ? 1 : i === 4 ? 2 : 0];
      roads.push([x, y, u, v]);
      for (let k = 0; k <= 64; k++) {
        const a = k / 64;
        const px = x + a * (u - x), py = y + a * (v - y) + 10 * Math.sin(Math.PI * a);
        box(px, py - 4, 1, 5, '#171531');
        box(px, py - 4, 1, 1, '#ffb36b');
        if (k % 10 === 0) box(px, py - 7, 1, 4, '#241639');
      }
    }
    const market = props.game.foundation()?.choices[8];
    for (const [i, [x, y, r]] of [...districts.entries()].sort((a,b) => a[1][1] - b[1][1])) {
      ledge(x, y, r + 4);
      build(x, y, r, i === 0 && market !== undefined && market < 3 ? market : plan.style);
      if (turns >= 5) lamp(x + r, y - 4, 1);
    }
    const base = document.createElement('canvas');
    base.width = 260;
    base.height = 180;
    base.getContext('2d')!.drawImage(canvas, 0, 0);
    function frame(t: number) {
      c.drawImage(base, 0, 0);
      shimmer(t, danger ? .45 : 1);
      if (turns >= 4 && danger !== msg.hazards.catastrophe) {
        roads.forEach(([x, y, u, v], i) => {
          const a = .5 + .5 * Math.sin(t * .7 + i * 2);
          const px = x + a * (u - x), py = y + a * (v - y) + 10 * Math.sin(Math.PI * a) - 6;
          halo(px, py, 5, '#ffc657aa');
          box(px, py, 2, 2, '#fff3ac');
        });
      }
      if (danger) halo(130, 88, 84, '#fe371c' + Math.round(54 + 18 * Math.sin(t * 2)).toString(16));
    }
    frame(0);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = performance.now();
    const timer = window.setInterval(() => {
      if (!document.hidden) frame((performance.now() - start) / 1000);
    }, 90);
    onCleanup(() => clearInterval(timer));
  });
  return <canvas class="finale" ref={canvas} width="260" height="180" role="img"
    aria-label={plan.place + ' · ' + (props.turns < 8 ? msg.tabs.settlements : msg.settlement.city)} />;
}
