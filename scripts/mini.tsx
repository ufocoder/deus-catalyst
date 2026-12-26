import EvolutionTrial from '../src/ui/EvolutionTrial';
import ColonyTrial from '../src/ui/ColonyTrial';
import JourneyTrial from '../src/ui/JourneyTrial';
import TraditionScene from '../src/ui/TraditionScene';
export function Mini({game,kind,done}){
  if(game.tradition())return <TraditionScene game={game} kind={kind}/>;
  const Trial=kind==='colony'?ColonyTrial:kind==='lesson'||kind==='rescue'?JourneyTrial:EvolutionTrial;
  return <Trial game={game} kind={kind} solve={points=>game.finishTrial(points)} resume={done}/>;
}
