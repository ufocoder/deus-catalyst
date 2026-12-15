import GamePanels from './GamePanels';
import { createMemo, Show } from 'solid-js';
import { orbitalClimate } from '../game/orbitalClimate';
import type { Game } from '../game/createGame';
import { splitPrompt } from '../presentation';
import { systemAt, type System } from '../world';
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
  const { episode, stepIndex, planet, air, prompt, origin, isNova, decisions } = props.game;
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

  // Account for conditional warnings before the player makes the first choice.
  const prompts = createMemo(() => {
    const variants = props.game.activeSteps().map(step => splitPrompt(step.text));
    if (!chemistry()) return variants;
    const home = origin();
    const climate = systemAt(home, 2);
    return [
      ...variants,
      ...[0, 1, 2, -1].map(choice => {
        const forecast = orbitalClimate(climate, [2, choice]);
        return { ...variants[2], warning: forecast.risk ? forecast.hint : undefined };
      }),
      ...(home.kind === 'rocky' ? [
        { ...variants[1], warning: atmosphereRisk(systemAt(home, 1)) },
        { ...variants[4], warning: systemAt(home, 4).flares === 2 ? flareRisk : undefined },
      ] : []),
    ];
  });

  return (
    <section class="play-screen">
      <GamePanels turn={props.game.last()}>
        <Observation game={props.game} />
        <StoryPanel threat={props.game.current().era
          ? ['живучесть', 'адаптация', 'обучение', 'экосистема'].filter((_, i) => props.game.forecasts().some(f => f.stats[props.game.activeStats()[i].id] < props.game.stats()[props.game.activeStats()[i].id])).join(', ') || 'среда обитания'
          : undefined} prompts={prompts()} question={prompt().question}>
          <Show when={prompt().story}>
            <p class="stage-copy">{prompt().story}</p>
          </Show>
          <Show when={risk()}>{text => <p class="world-risk">{text()}</p>}</Show>
        </StoryPanel>
        <Decisions game={props.game} />
      </GamePanels>
    </section>
  );
}
