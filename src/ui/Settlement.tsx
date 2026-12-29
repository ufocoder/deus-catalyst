import { victoryLight } from '../render/victory.ts';
import { workshop } from '../render/workshop';
import { msg } from '../locales/index.ts';
import { createEffect, onCleanup } from 'solid-js';
import type { Game } from '../game/createGame';
import { civicStyle, districtStyle } from '../game/civicStyle';
import { civicBuildings } from '../render/civic';
import { settlementPlan } from '../game/settlements';
import { biome } from '../render/biomes';
import { settlementArt } from '../render/settlement';
import { scenery } from '../render/scenery';
import { pixelBrush } from '../render/specimen';

// Keep the same landscape, building materials and styles as the first village.
export default function Settlement(props: { game: Game; turns: number; victory?: boolean; danger?: string }) {
  const home = props.game.origin();
  const plan = settlementPlan(home, props.game.biology());
  let canvas!: HTMLCanvasElement;
  createEffect(() => {
    const turns = props.turns;
    const danger = props.danger;
    const blackout = danger === msg.foundation.nightSignals.danger;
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
    if (props.victory) victoryLight(c, 'city', plan.medium === 'ice' ? 'water' : plan.medium, home.terrainSeed);
    if (!sea) {
      halo(168, 53, 47, '#ff964db0');
      oval(168, 53, 13, 13, '#ffe4a0');
    }
    const choices = props.game.community()?.choices;
    const foundation = props.game.foundation();
    const sense = props.game.heritage()?.sense;
    const government = foundation?.charter?.kind;
    const style = civicStyle(government);
    const power = government === 'crown' || government === 'presidency' ? 0 : choices?.[12];
    const spread = power === 2 || choices?.[11] === 1 || choices?.[11] === 2;
    const centre = power === 0 ? 27 : spread ? 12 : 20;
    const side = spread ? 17 : 14;
    const sites: [number, number, number][] = [
      [130, 102, centre], [spread ? 60 : 76, 115, side], [spread ? 200 : 184, 115, side], [44, 88, 10], [216, 88, 10],
      [100, 79, 12], [160, 79, 12], [105, 137, 16], [155, 137, 16],
    ];
    const districts = sites.slice(0, 3 + Math.floor(turns / 2.5));
    const roads: number[][] = [];
    for (const [i, [x, y]] of districts.entries()) {
      if (!i) continue;
      const [u, v] = districts[i === 3 ? 1 : i === 4 ? 2 : 0];
      roads.push([x, y, u, v]);
      for (let k = 0; k <= 64; k++) {
        const a = k / 64;
        const px = x + a * (u - x), py = y + a * (v - y) + 10 * Math.sin(Math.PI * a);
        box(px, py - 4, 1, 5, '#171531');
        box(px, py - 4, 1, 1, blackout ? '#614361' : '#ffb36b');
        if (k % 10 === 0) box(px, py - 7, 1, 4, '#241639');
      }
    }
    const market = foundation?.choices[8];
    const route = foundation?.choices[4];
    const traffic = 1 + Math.floor((foundation?.scores[2] ?? 0) / 30);
    for (const [i, [x, y, r]] of [...districts.entries()].sort((a,b) => a[1][1] - b[1][1])) {
      if (props.victory) halo(x, y - 6, r * 2, '#ffb85088');
      ledge(x, y, r + 4);
      build(x, y, r, i === 0 && market !== undefined && market < 3 ? market : districtStyle(style, plan.style, i));
      if (!i && power === 0 && !government) {
        // Keep local architecture under the central hall and its beacon.
        for (let tier = 0; tier < 4; tier++) {
          const width = 15 - tier * 3, top = y - 18 - tier * 9;
          box(x - width, top, width * 2, 10, '#221a39');
          box(x - width - 2, top, width * 2 + 4, 2, '#ffb162');
          for (let u = 2 - width; u < width; u += 4) box(x + u, top + 3, 1, 4, '#ffe49a');
        }
        box(x - 1, y - 56, 2, 11, '#ffb162');
        lamp(x, y - 56, 3);
      }
      if (turns >= 5 && !blackout) lamp(x + r, y - 4, 1);
    }
    if (route === 2) {
      for (const [x, y, u, v] of roads) build((x + u) / 2, (y + v) / 2 + 6, 5);
    }
    const pulse = style && civicBuildings(c, style, [districts[1], districts[0], districts[2]],
      42 + Math.min(turns, 16), !danger);
    const base = document.createElement('canvas');
    base.width = 260;
    base.height = 180;
    base.getContext('2d')!.drawImage(canvas, 0, 0);
    function frame(t: number) {
      c.drawImage(base, 0, 0);
      pulse?.(t);
      shimmer(t, danger ? .45 : 1);
      if (blackout) {
        box(0, 0, 260, 180, '#05092388');
        lamp(130, 98, 2);
      }
      if (blackout || (route !== undefined && route < 3 && danger !== msg.hazards.catastrophe)) {
        roads.forEach(([x, y, u, v], i) => {
          const count = blackout ? (i < 3 ? 3 : 0) : route === 1 ? traffic + 1 : traffic;
          for (let j = 0; j < count; j++) {
            const a = blackout ? .3 + j * 7 / Math.hypot(u - x, v - y)
              : .5 + .5 * Math.sin(t * .7 + i * 2 - j * .32);
            const px = x + a * (u - x), py = y + a * (v - y) + 10 * Math.sin(Math.PI * a) - 6;
            // Hide the convoy behind buildings as it arrives.
            if (a < .16 || a > .72) continue;
            halo(px, py, 6, '#ffc657aa');
            box(px - 2, py - 2, 5, 4, '#201634');
            box(px - 1, py - 2, 3, 2, j ? '#eda25d' : '#ffebaa');
            box(px - 2, py, 5, 1, '#ffca76');
          }
          if (blackout || route === 0) {
            for (const a of [.25, .5, .75]) {
              const px = x + a * (u - x), py = y + a * (v - y) + 10 * Math.sin(Math.PI * a);
              box(px, py - 10, 1, 6, '#241639');
              const lit = !blackout || (a === .75 && i < 2 && Math.sin(t * 5) > .65);
              box(px, py - 10, 2, 2, lit ? '#82ffff' : '#775167');
              if (blackout && lit) halo(px, py - 10, 9, '#82ffff99');
            }
          }
        });
      }
      workshop(c, 130, 139, t, foundation?.workshop, sense, plan.medium);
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
    aria-label={props.danger === msg.foundation.nightSignals.danger ? msg.foundation.nightSignals.story
      : plan.place + ' · ' + (props.turns < 8 ? msg.tabs.settlements : msg.settlement.city)} />;
}
