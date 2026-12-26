// node --experimental-strip-types scripts/city-atlas.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
import { samples, firstCell } from './form-samples.mjs';
import { replayCommunity } from '../src/game/flightCheck.ts';
import { firstSettlement, foundationStory, settle } from '../src/game/foundation.ts';
import { civilizationStory } from '../src/game/civilizations.ts';
import { livingStrategies, foundationStrategy, cityStrategy } from '../src/game/preview.ts';
import { cityPlan, cityName } from '../src/game/settlements.ts';
import { civilHistory } from '../src/game/civilHistory.ts';
import { civicStyle } from '../src/game/civicStyle.ts';
import { systemAt, generateWorld } from '../src/world.ts';
import { campaign, founding, advance, nextCityDecision } from '../src/society.ts';
import { projectStory } from '../src/game/horizons.ts';

const rows = samples.map(({ home, path, cell, name, id }) => {
  // Include a valley or forest in addition to the rocky highland in the default system.
  if (id === 'combTail') {
    const system = generateWorld(() => .34);
    home = { ...system, ...system.candidates.find(p => p.slot === 1) };
    cell = firstCell(home);
  }
  const { body, stats, community, mind, index, age } = replayCommunity(home, cell, path, name);
  const plan = cityPlan(home, body);
  const histories = {}, cities = [];
  let world, style;
  for (const [way, strategy] of Object.entries({ ...livingStrategies, engineer: foundationStrategy })) {
    let elapsed = age, town = firstSettlement(mind, community);
    const story = foundationStory(plan.medium, mind, town.charter, name);
    for (const key of strategy) {
      const turn = settle(town, civilizationStory(story, mind, town), Number(key)-1);
      if (turn.failure) throw Error(id + way);
      town = turn.next;
      elapsed += turn.duration;
    }
    if (town.way !== way) throw Error(id + way);
    const h = civilHistory(home, body, [], mind, town, '', '');
    histories[way] = { ...h, eras: h.eras.slice(0,4) };
    if (way !== 'engineer') continue;
    world = systemAt(home, index, elapsed);
    style = civicStyle(town.charter?.kind);
    const project = projectStory(campaign(world, mind, 'union', plan.site, town), 'flight');
    for (let variant = 0; variant < 4; variant++) {
      let state = founding(stats.intellect, stats.ecosystem, body[17] === 0, mind, town);
      const stages = [];
      let label;
      while (state.path.length < 10) {
        const step = nextCityDecision(world, state, project, plan.site);
        if (!step || state.failure) break;
        const choose = state.path.length === 3 && !step.project && !step.event;
        const k = choose ? variant : cityStrategy(step, state.path.length, 'flight');
        if (!step.options[k]) break;
        if (choose) label = step.options[k][0];
        const before = state.path.length;
        state = advance(state, step, k);
        if (!state.failure && before !== state.path.length && [4,6,8,10].includes(state.path.length)) {
          stages.push({ path:state.path, levels:state.levels, title:step.title });
        }
      }
      if (label && stages.length === 4) cities.push({ label, stages, title:cityName(plan.site, state.path) });
    }
  }
  if (!cities.length) throw Error(id);
  return { id,name,home,world,style,body,chemistry:cell.chemistry,intellect:stats.intellect,plan,histories,cities };
});
console.log(rows.length,rows[0].cities.map(c=>c.label),new Set(rows.map(r=>r.plan.site)),rows.reduce((n,r)=>n+r.cities.length,0));
const bundle = await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export { cityscape } from './src/render/city';
    export { settlementScene } from './src/render/civilEras';
    export { renderPixels } from './src/render/pixelScene';
    export { finaleCast } from './src/render/heritage';
  `},bundle:true,minify:true,write:false,globalName:'art',
  plugins:[{name:'offline-ru',setup(b){
    b.onLoad({filter:/locales\/index\.ts$/},()=>({
      contents:"import msg from './ru.json'; export {msg};"+readFileSync('src/locales/index.ts','utf8').replace(/^[\s\S]*?export type ChoiceText/, 'export type ChoiceText'),
      loader:'ts',resolveDir:process.cwd()+'/src/locales'
    }));
  }}]
});
const source = readFileSync('scripts/city-atlas.html','utf8')
  .replace('/* ART */',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
  .replace('/* DATA */',()=>JSON.stringify(rows));
writeFileSync('reports/city-atlas.html',source);
