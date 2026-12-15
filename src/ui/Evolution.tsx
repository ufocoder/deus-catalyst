import GamePanels from './GamePanels';
import { createMemo, Show } from 'solid-js';
import { orbitalClimate } from '../game/orbitalClimate';
import type { Game } from '../game/createGame';
import { splitPrompt } from '../presentation';
import type { System } from '../world';
import StoryPanel from './StoryPanel';
import Observation from './Observation';
import Decisions from './Decisions';

const flareRisk = 'При частых вспышках разреженная атмосфера плохо защищает. На глубине безопаснее.';

function atmosphereRisk(world: System) {
  return [
    world.gravity < 6 && 'Слабое притяжение мешает удержать газы после ударов.',
    world.volcanism === 2 && world.sunlight === 2 && 'При ярком свете выбросы вулканов могут перегреть планету.',
  ].filter(Boolean).join(' ');
}

export default function Evolution(props: { game: Game }) {
  const { episode, stepIndex, planet, air, prompt, isNova, decisions } = props.game;
  const chemistry = () => episode() === 1 && !isNova();
  const risk = createMemo(() => {
    if (!chemistry()) return;
    const world = planet();
    if (stepIndex() === 2) {
      const climate = orbitalClimate(world, decisions());
      return climate.risk && climate.hint;
    }
    if (world.kind !== 'rocky') return;
    if (stepIndex() === 1) return atmosphereRisk(world);
    if (stepIndex() === 4 && world.flares === 2 && air().pressure < 1) return flareRisk;
  });

  const prompts = createMemo(() => props.game.activeSteps().map(step => splitPrompt(step.text)));

  return (
    <section class="play-screen">
      <GamePanels turn={props.game.last()}>
        <Observation game={props.game} warning={risk() || undefined} />
        <StoryPanel prompts={prompts()} question={prompt().question}>
          <Show when={prompt().story}>
            <p class="stage-copy">{prompt().story}</p>
          </Show>
        </StoryPanel>
        <Decisions game={props.game} />
      </GamePanels>
    </section>
  );
}
