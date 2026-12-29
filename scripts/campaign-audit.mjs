// node --experimental-strip-types scripts/campaign-audit.mjs
// Each chapter starts from a successful reference history. No optional rewards.
import { survivingLineage, neighbourHistory } from '../src/game/neighbours.ts';
import { successionTurn, survivorChoices } from '../src/scenarios/evolution.ts';
import { faculties } from '../src/game/mind.ts';
import { traits } from '../src/game/community.ts';
import { samples, shapeTurns } from './form-samples.mjs';
import { chemistryStrategy } from '../src/game/lifeChance.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { startingConditions, systemAt } from '../src/world.ts';
import { initialPopulation, resolveTurn } from '../src/game/turn.ts';
import { evolutionFor, anatomyPath, cellTurns, feedingGrounds } from '../src/scenarios/evolution.ts';
import { movementStep } from '../src/scenarios/movement.ts';
import { replayAwakening, replayCommunity } from '../src/game/flightCheck.ts';
import { curriculum, learn } from '../src/game/mind.ts';
import { culturalLessons } from '../src/game/culture.ts';
import { meet, organize, socialStory } from '../src/game/community.ts';
import { societyStrategy, cultureStrategy } from '../src/game/preview.ts';

// How far back must the player change a decision? Only active answers,
// without rewards, regrouping or waiting. Count the shortest successful suffix.
function canFinish(episode, mind, community, lessons, left) {
  const story = episode===4 ? culturalLessons(lessons,mind) : socialStory(community,mind);
  return [0,1,2].some(answer=>{
    const turn = episode===4 ? learn(mind,story[story.length-left],answer,left===1)
      : organize(community,story,answer);
    return !turn.failure && (left===1 || canFinish(episode,
      episode===4 ? turn.next : mind, episode===5 ? turn.next : community, lessons, left-1));
  });
}

function trial(sample, episode, pick, awake, social, record, recovery) {
  const { home, cell, path } = sample;
  if (episode <= 3) {
    const first = episode === 1;
    let age = first ? home.initialAge : cell.age;
    let stats = first ? startingConditions(systemAt(home, 0, age))
      : { ...cell.stats, ...initialPopulation(cell.stats, home.biosphere) };
    let chemistry = first ? [] : cell.chemistry, biology = [];
    const history = [];
    let route = first ? planetRoutes[home.kind] : evolutionFor(home, stats.ecosystem);
    for (let i=0; i<(episode === 2 ? cellTurns : route.length); i++) {
      if (!first && i === feedingGrounds) route = evolutionFor(home, stats.ecosystem);
      if (!first && i === successionTurn) {
        const event = survivingLineage(home,anatomyPath(biology),neighbourHistory(route,history).known);
        if (event) {
          biology=survivorChoices(biology,event.successor.path);
          route=evolutionFor(home,stats.ecosystem,{neighbourPlan:'pair'});
        }
      }
      const world = systemAt(home, first ? i : cell.chemistry.length+i, age);
      const step = first ? route[i] : movementStep(route[i], home, anatomyPath(biology), world, chemistry);
      const key = Number((first ? chemistryStrategy : path)[i])-1;
      const fixed = !first && (shapeTurns.includes(i) || (episode === 3 && i < cellTurns));
      const choice = step.choices[fixed ? key : pick(key,step.choices.length)];
      history.push(choice);
      const result = resolveTurn({world,episode:first?1:2,step,stats,chemistry,biology},choice);
      age = Math.round((age+result.elapsed)*1e6)/1e6;
      if (result.reason || age >= home.lifetime) {
        record(step.title);
        return i+1-(episode===3?cellTurns:0);
      }
      ({stats,chemistry,biology}=result);
    }
  } else {
    let {mind} = episode===4 ? awake : social;
    let community = meet(mind,home.terrainSeed & 3);
    const lessons = curriculum(mind.path,home.kind,mind.isolated,true,undefined,mind.habitat);
    const keys = episode===4 ? cultureStrategy : societyStrategy;
    const history=[];
    for (const [i,key] of [...keys].entries()) {
      if (recovery && i>=keys.length-4) history.unshift({mind,community});
      const answer = pick(Number(key)-1,3);
      const turn = episode===4
        ? learn(mind,culturalLessons(lessons,mind)[i],answer,i===keys.length-1)
        : organize(community,socialStory(community,mind),answer);
      if (turn.failure) {
        if (recovery && i===keys.length-1) {
          const index=history.findIndex((state,n)=>canFinish(episode,state.mind,state.community,lessons,n+1));
          recovery[index<0 ? 4 : index]++;
        }
        if (i===keys.length-1) for (const index of turn.risks) record((episode===4?faculties:traits)[index]);
        return i+1;
      }
      if (episode===4) mind=turn.next;
      else community=turn.next;
    }
  }
  return 0;
}

for (const episode of [1,2,3,4,5]) {
  let seed=74729;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const results={}, causes={}, recovery=[0,0,0,0,0];
  for (const s of samples) {
    const args=[s.home,s.cell,s.path,s.name];
    const awake=episode===4 && replayAwakening(...args);
    const social=episode===5 && replayCommunity(...args);
    for (const rate of [0,.1,1]) {
      const row=results[rate]??={};
      for(let n=0;n<(rate?20:1);n++){
        // Draw the whole plan before playing. Early losses must not shift later trials.
        const plan=Array.from({length:53},()=>random()<rate ? random() : undefined);
        let cursor=0;
        const pick=(key,count)=>{
          const roll=plan[cursor++];
          return roll===undefined ? key : Math.floor(roll*Math.min(3,count));
        };
        const end=trial(s,episode,pick,awake,social,label=>{if(rate===.1) causes[label]=(causes[label]??0)+1},rate===.1 ? recovery : undefined);
        row[end]=(row[end]??0)+1;
      }
    }
  }
  console.log(episode,JSON.stringify(results),causes);
  if (episode>=4) console.log('Final losses recoverable by changing the last 1, 2, 3, 4 or more decisions:',recovery);
}
