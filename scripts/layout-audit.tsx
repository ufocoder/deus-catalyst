import { GlossaryProvider } from '../src/ui/Glossary';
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
import EpisodeGoal from '../src/ui/EpisodeGoal';
import EpisodeSummary from '../src/ui/EpisodeSummary';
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
  const issues=[],counts={},anchors={},art={},warnings={},risks={},hints={};
  for(let episode=1;episode<=7;episode++){
    if(episodeFilter && !episodeFilter.split(',').includes(String(episode)))continue;
    const paths=episode<6?[{}]:episode===6?ways.map(way=>({way})):targets;
    for(const path of paths){
      const config={episode,route,way:'engineer',project:'flight',...path};
      const name=[form,episode,config.way,path.project??path.ambition??''].join('/');
      const events=catalogue(config);
      if(!events.length)throw Error('Empty '+name);
      const groups=Map.groupBy(events.filter(e=>!eventFilter||e.moment.id===eventFilter),x=>x.scenario);
      for(const [scenario,entries] of groups){
        // Finish each Solid render (including mobile portals) before measuring it.
        const {game,dispose}=createRoot(dispose=>({
          game:createGame(initialPreview(scenario),undefined,difficulty,true),dispose
        }));
        const wanted=new Set(entries.map(e=>e.moment.turn+'-'+e.moment.id));
        const extra=(label,screen)=>{
          const close=render(()=><AudioMood.Provider value={createAudioMood()}><GlossaryProvider episode={game.startedEpisode()}><main class="game-shell"><div><TopBar game={game}/>{screen()}</div></main></GlossaryProvider></AudioMood.Provider>,root);
          try {
            const doc=document.documentElement;
            if(doc.scrollHeight>innerHeight || doc.scrollWidth>innerWidth)
              issues.push([name,label,doc.scrollHeight-innerHeight,doc.scrollWidth-innerWidth]);
          } finally { close(); }
        };
        try{
          walk(game,scenario,undefined,m=>{
            if(!wanted.delete(m.turn+'-'+m.id))return;
            if(m.id==='step' && m.turn===0)
              extra('goal',()=> <EpisodeGoal game={game} number={episode}/>);
            const key=[name,m.turn,m.id,m.label].join('/');
            counts[episode]=(counts[episode]??0)+1;
            const screen=()=>m.kind==='mini'?<Mini game={game} kind={m.id} done={()=>{}}/>:
              game.rare()?<Discovery game={game} event={game.rare()} choose={()=>{}} resume={()=>{}}/>:
              episode<=3?<Evolution game={game}/>:episode===4?<Awakening game={game}/>:episode===5?<SocialDevelopment game={game}/>:
              episode===6||game.fate()?<Foundation game={game} final={episode===7}/>:<Civilization game={game}/>;
            const close=render(()=><AudioMood.Provider value={createAudioMood()}><GlossaryProvider episode={game.startedEpisode()}><main class="game-shell"><div><TopBar game={game}/>{screen()}</div></main></GlossaryProvider></AudioMood.Provider>,root);
            try{
              const check=side=>{
                const panels=root.querySelector('.game-panels');
                if(panels)fitPanels(panels);
                const shell=root.querySelector('main');
                let dy=Math.ceil(Math.max(document.documentElement.scrollHeight,shell.scrollHeight,shell.getBoundingClientRect().bottom+scrollY)-innerHeight);
                let reason='';
                for(const [a,b] of [['.active-prompt','.decision-area'],['.decision-area','.stats-row'],['.decision-area','.strategic-warning'],['.strategic-warning','.stats-row'],['.stats-row','.decision-bar'],['.world-panel','.decision-bar']]){
                  const x=root.querySelector(a),y=root.querySelector(b);
                  if(!x?.offsetHeight||!y?.offsetHeight)continue;
                  const overlap=x.getBoundingClientRect().bottom-y.getBoundingClientRect().top;
                  if(overlap>dy+0.5){dy=Math.round(overlap);reason=a}
                }
                const dx=Math.max(document.documentElement.scrollWidth-innerWidth, shell.scrollWidth-shell.clientWidth);
                if(dy>0||dx>0)issues.push([key,side,dy,dx,reason,[...root.querySelectorAll('.game-panels,.world-panel,.viewport,.story-panel,.control-panel,.choices,.stats-row,.decision-bar')].map(e=>e.offsetHeight)]);
                if(panels?.querySelector('.control-panel')?.offsetHeight){
                  if(panels.querySelector('.strategic-warning button') || (difficulty==='hard' && panels.querySelector('.choice-effects')))
                    issues.push([key,side,'unexpected forecast control']);
                  const hint=panels.querySelector('.goal-hint');
                  if(hint){
                    hints[episode]=(hints[episode]??0)+1;
                    if(difficulty==='hard' || panels.querySelector('.strategic-warning,.stat-warning'))
                      issues.push([key,side,'unexpected goal hint']);
                    if(!hint.offsetHeight || hint.textContent.includes('{') || hint.scrollWidth>hint.clientWidth+1)
                      issues.push([key,side,'invalid goal hint']);
                  }
                  for(const choice of panels.querySelectorAll('.choice.hazardous')){
                    const icon=choice.querySelector('.choice-risk');
                    if(!icon?.offsetWidth || !icon.getAttribute('aria-label')) issues.push([key,side,'missing risk marker']);
                    const note=choice.querySelector('.choice-why');
                    if(note?.textContent.trim() && !note.offsetHeight) issues.push([key,side,'hidden explanation']);
                    risks[episode]=(risks[episode]??0)+1;
                  }
                }
                const warning=root.querySelector('.scene-event.threat > p');
                if(warning && side==='main'){
                  const title=warning.previousElementSibling.textContent;
                  if(!warning.textContent.trim() || !warning.offsetHeight) issues.push([key,side,'empty warning',title]);
                  warnings[title]=Math.round(warning.offsetHeight/parseFloat(getComputedStyle(warning).lineHeight));
                }
                const frame=root.querySelector('.viewport,.cell-portrait');
                if (frame && frame.offsetHeight && side==='main') {
                  const panel=frame.closest('.world-panel');
                  const spare=panel?panels.clientHeight-panel.offsetHeight:0;
                  const group=[episode,frame.firstElementChild?.className,panel?'step':m.kind].join('/');
                  const row=art[group]??={width:frame.clientWidth,min:Infinity,max:0,spare:Infinity,room:Infinity};
                  row.min=Math.min(row.min,frame.clientHeight);
                  row.max=Math.max(row.max,frame.clientHeight);
                  row.spare=Math.min(row.spare,spare);
                  row.room=Math.min(row.room,frame.clientHeight+spare);
                }
                // The illustration floats in spare mobile space. Its caption stays below the tabs.
                const mobileWorld=frame?.closest('.world-panel') && matchMedia('(max-width:820px)').matches;
                const pos=[mobileWorld?'.scene-caption':'.viewport','.choices','.stats-row','.decision-bar','.decision-bar .primary-action','.decision-bar .back-to-world'].map(s=>{
                  const el=root.querySelector(s);
                  if(!el?.offsetHeight)return null;
                  // Optional actions change the bar height. Its bottom and the primary button stay anchored.
                  const rect=el.getBoundingClientRect();
                  return Math.round((s==='.decision-bar'?rect.bottom:rect.top)+scrollY);
                });
                if(frame?.offsetHeight){
                  const panel=frame.closest('.world-panel');
                  // Mobile observations resize the illustration between fixed tabs and actions.
                  if(mobileWorld){
                    const tabs=panel.querySelector('.world-head');
                    if(tabs)pos.push(Math.round(tabs.getBoundingClientRect().top+scrollY));
                    const caption=panel.querySelector('.scene-caption') ?? tabs;
                    if(caption && frame.getBoundingClientRect().top < caption.getBoundingClientRect().bottom-1)
                      issues.push([key,side,'illustration overlaps caption']);
                    if(frame.clientHeight<80)issues.push([key,side,'illustration too small',frame.clientHeight]);
                  }else pos.push(frame.clientHeight);
                  if(panel && panel.scrollHeight>panel.clientHeight+1) issues.push([key,side,'notes',panel.scrollHeight-panel.clientHeight,[...panel.children].map(c=>[c.className,c.offsetHeight]),panel.clientHeight,panel.dataset]);
                }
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
          if(episode<7 && !game.deathCause() && !game.catastrophe())
            extra('summary',()=>episode<=3?<EpisodeSummary game={game}/>:episode===4?<Awakening game={game}/>:
              episode===5?<SocialDevelopment game={game}/>:<Foundation game={game}/>);
          if(wanted.size)throw Error(name+' missed '+[...wanted]);
        }finally{dispose()}
      }
    }
  }
  const shifts=Object.entries(anchors).map(([k,a])=>[k,...a.map(list=>list.length?Math.max(...list)-Math.min(...list):0)]).filter(row=>row.slice(1).some(n=>n>1));
  return {counts,issues,shifts,art,warnings,risks,hints};
};
