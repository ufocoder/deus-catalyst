// Exercise the complete text catalogue, including continuations that the fixed
// reference system used for the full playthrough audit cannot roll.
import '../src/base.css';
import '../src/style.css';
import { render } from 'solid-js/web';
import { createRoot } from 'solid-js';
import { createGame } from '../src/game/createGame';
import { generateWorld } from '../src/world';
import { playableSystem } from '../src/game/lifeChance';
import { examples, formPath } from '../src/testing/formPaths';
import { initialPreview, availableMoments, walk } from '../src/testing/moments';
import { discoveryCopy, discoveryIds, heritageTurn, nextDiscovery } from '../src/game/rareEvents';
import { encounterOptions } from '../src/game/encounterPlan';
import { visibleCatalogue } from '../src/game/collection';
import { chemistryStats, biologyStats } from '../src/game/indicators';
import { faculties } from '../src/game/mind';
import { traits } from '../src/game/community';
import { resources } from '../src/game/foundation';
import { domains } from '../src/society';
import { msg } from '../src/locales';
import Discovery from '../src/ui/Discovery';
import TopBar from '../src/ui/TopBar';
import { AudioMood, createAudioMood } from '../src/ui/audioMood';

const root = document.getElementById('root')!;
const home = playableSystem(0, () => generateWorld(() => .5));
const route = { form: 'spindle', path: formPath(examples.spindle[1]), home: {...home,...home.candidates[0]} };
const labels = [[],...[chemistryStats,biologyStats,biologyStats].map(row=>row.map(m=>m.short)),faculties,traits,resources,domains];
const markers = ['spectrum','reserve','migration','echo','surplus','seal','relay'];
const longest = (lines:string[]) => lines.reduce((a,b)=>a.length>b.length?a:b);

window.scanDiscovery = (level = 'normal') => {
  const issues = [], shifts = [], coverage = new Set();
  let choices = 0;
  for (const [i,marker] of markers.entries()) {
    const number = i+1;
    const ids = visibleCatalogue(new Set(['events.'+marker])).events.map(([id])=>id);
    const scenario = { episode:number, route, branch:0, way:'engineer', project:'flight' };
    const stop = availableMoments(scenario).find(m=>m.id.startsWith('rare-'));
    if (!stop) throw Error('No discovery in episode '+number);
    const [game, dispose] = createRoot(end=>{
      const g = createGame(initialPreview(scenario),undefined,level,true);
      walk(g,scenario,stop);
      return [g,end];
    });
    try {
      for (const id of discoveryIds.filter(id=>!coverage.has(id)&&ids.includes(id))) {
        coverage.add(id);
        const copy = discoveryCopy(id,false);
        const first = nextDiscovery(route.home,number,0);
        const turn = 'caption' in copy ? heritageTurn(number) : first;
        const plan = { episode:number, world:route.home, airborne:false, living:false, climate:'spin', inherited:0 };
        const options = encounterOptions(plan, turn, id, labels[number].map(()=>40),labels[number],copy);
        // Include the longest legal variant even when this particular seed has no second window.
        if ('defer' in copy && options.length===2) options.push({...copy.defer,deferred:true});
        const event = {id,number,turn,copy,options,blocked:[],name:'Сетепряды',
          preferred:turn===first?0:undefined,climate:turn===first?'spin':undefined,
          memory:turn===first&&number>=3?longest(msg.living.memories.map(line=>line[number-3])):undefined,
          echo:number===7&&turn===first?longest(Object.values(msg.living.echoes).flat()):undefined};
        for (const [index] of options.entries()) {
          const close = render(()=><AudioMood.Provider value={createAudioMood()}><main class="game-shell"><div>
            <TopBar game={game} previewEpisode={number}/><Discovery game={game} event={event} choose={()=>{}} resume={()=>{}}/>
          </div></main></AudioMood.Provider>,root);
          try {
            const measure = phase=>{
              const rect = selector=>root.querySelector(selector).getBoundingClientRect();
              const doc = document.documentElement;
              const dy = doc.scrollHeight-innerHeight, dx = doc.scrollWidth-innerWidth;
              if (dy>0||dx>0) issues.push([id,index,phase,dy,dx]);
              const art=rect('.cell-portrait');
              const canvas=root.querySelector<HTMLCanvasElement>('.cell-portrait > canvas.finale');
              if (canvas && innerWidth>820) {
                const box=canvas.getBoundingClientRect();
                const ratio=canvas.width/canvas.height;
                const used=Math.min(box.width,box.height*ratio);
                const available=Math.min(art.width,innerHeight*.68*ratio);
                if (used+1<available) issues.push([id,index,phase,'unused width',used,available]);
              }
              return [rect('.cell-intro').top,art.top,art.height];
            };
            const before=measure('choice');
            root.querySelectorAll('.discovery-option')[index].click();
            if (!root.querySelector('.discovery .episode-actions:not([inert]) .primary-action')) throw Error('No response for '+id);
            const delta=measure('result').map((v,j)=>Math.round(v-before[j]));
            if(delta.some(d=>Math.abs(d)>1)) shifts.push([id,index,...delta]);
            choices++;
          } finally { close(); }
        }
      }
    } finally { dispose(); }
  }
  if(coverage.size!==discoveryIds.length) throw Error('Incomplete discovery coverage');
  return {events:coverage.size,choices,issues,shifts};
};
