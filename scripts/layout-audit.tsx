import { fitPanels } from '../src/ui/panelLayout';
import { playableSystem } from '../src/game/lifeChance';
import '../src/base.css';
import '../src/style.css';
import { render } from 'solid-js/web';
import { createRoot } from 'solid-js';
import { generateWorld } from '../src/world';
import { examples,formPath } from '../src/testing/formPaths';
import { catalogue,walk,initialPreview } from '../src/testing/moments';
import { createGame } from '../src/game/createGame';
import { ambitions } from '../src/game/civilizations';
import { routes } from '../src/game/horizons';
import Evolution from '../src/ui/Evolution';
import Awakening from '../src/ui/Awakening';
import SocialDevelopment from '../src/ui/SocialDevelopment';
import Foundation from '../src/ui/Foundation';
import Civilization from '../src/Civilization';
import Discovery from '../src/ui/Discovery';
import TopBar from '../src/ui/TopBar';
import { AudioMood,createAudioMood } from '../src/ui/audioMood';
import { Mini } from './mini';
const root = document.getElementById('root')!;
const system=playableSystem(0,()=>generateWorld(()=>.5));
const ways=['engineer',...Object.keys(ambitions)];
const targets=ways.flatMap(way=>way==='engineer'?routes.flat().map(project=>({way,project})):ambitions[way].map((_,ambition)=>({way,ambition})));
window.forms=Object.keys(examples);
window.scan=(form,difficulty,episodeFilter,eventFilter)=>{
  const [slot,code]=examples[form];
  const route={form,home:{...system,...system.candidates.find(c=>c.slot===slot)},path:formPath(code)};
  const issues=[],counts={},anchors={};
  for(let episode=1;episode<=7;episode++){
    if(episodeFilter && episode!==episodeFilter)continue;
    const paths=episode<6?[{}]:episode===6?ways.map(way=>({way})):targets;
    for(const path of paths){
      const config={episode,route,way:'engineer',project:'flight',...path};
      const name=[form,episode,config.way,path.project??path.ambition??''].join('/');
      const events=catalogue(config);
      if(!events.length)throw Error('Empty '+name);
      const groups=Map.groupBy(events.filter(e=>!eventFilter||e.moment.id===eventFilter),x=>x.scenario);
      for(const [scenario,entries] of groups)createRoot(dispose=>{
        const game=createGame(initialPreview(scenario),undefined,difficulty,true);
        const wanted=new Set(entries.map(e=>e.moment.turn+'-'+e.moment.id));
        try{
          walk(game,scenario,undefined,m=>{
            if(!wanted.delete(m.turn+'-'+m.id))return;
            const key=[name,m.turn,m.id,m.label].join('/');
            counts[episode]=(counts[episode]??0)+1;
            const screen=()=>m.kind==='mini'?<Mini game={game} kind={m.id} done={()=>{}}/>:
              game.rare()?<Discovery game={game} event={game.rare()} solve={()=>{}} resume={()=>{}}/>:
              episode<=3?<Evolution game={game}/>:episode===4?<Awakening game={game}/>:episode===5?<SocialDevelopment game={game}/>:
              episode===6||game.fate()?<Foundation game={game} final={episode===7}/>:<Civilization game={game}/>;
            const close=render(()=><AudioMood.Provider value={createAudioMood()}><main class="game-shell"><div><TopBar game={game}/>{screen()}</div></main></AudioMood.Provider>,root);
            try{
              const check=side=>{
                const panels=root.querySelector('.game-panels');
                if(panels)fitPanels(panels);
                const shell=root.querySelector('main');
                let dy=Math.ceil(Math.max(shell.scrollHeight,shell.getBoundingClientRect().bottom+scrollY)-innerHeight);
                let reason='';
                for(const [a,b] of [['.active-prompt','.decision-area'],['.decision-area','.stats-row'],['.decision-area','.strategic-warning'],['.stats-row','.decision-bar'],['.world-panel','.decision-bar']]){
                  const x=root.querySelector(a),y=root.querySelector(b);
                  if(!x?.offsetHeight||!y?.offsetHeight)continue;
                  const overlap=x.getBoundingClientRect().bottom-y.getBoundingClientRect().top;
                  if(overlap>dy+0.5){dy=Math.round(overlap);reason=a}
                }
                const dx=shell.scrollWidth-shell.clientWidth;
                if(dy>0||dx>1)issues.push([key,side,dy,dx,reason,[...root.querySelectorAll('.game-panels,.world-panel,.viewport,.story-panel,.control-panel,.choices,.stats-row,.decision-bar')].map(e=>e.offsetHeight)]);
                const pos=['.viewport','.choices','.stats-row','.decision-bar'].map(s=>{
                  const el=root.querySelector(s);return el?.offsetHeight?Math.round(el.getBoundingClientRect().top+scrollY):null;
                });
                if(m.id==='step'){
                  const id=name+side;
                  const previous=anchors[id]??=pos.map(()=>[]);
                  pos.forEach((v,i)=>{if(v!=null)previous[i].push(v)});
                }
              };
              check('main');
              const button=root.querySelector('.decision-bar .primary-action');
              if(button?.offsetHeight){root.querySelector('.game-panels').classList.add('deciding');check('answers')}
            }finally{close()}
          });
          if(wanted.size)throw Error(name+' missed '+[...wanted]);
        }finally{dispose()}
      });
    }
  }
  const shifts=Object.entries(anchors).map(([k,a])=>[k,...a.map(list=>list.length?Math.max(...list)-Math.min(...list):0)]).filter(row=>row.slice(1).some(n=>n>1));
  return {counts,issues,shifts};
};
