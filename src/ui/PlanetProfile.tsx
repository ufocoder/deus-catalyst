import { msg } from '../locales/index.ts';
import { atmosphere, startingConditions, systemAt } from '../world';
import { chemistryStats } from '../game/indicators';
import { journalAge } from '../game/journal';
import { tideLabel } from '../game/satellites';
import StableText from './StableText';
import { For, Show } from 'solid-js';
import type { Game } from '../game/createGame';

export default function PlanetProfile({ game, initial }: { game: Game; initial?: boolean }) {
  const start = initial ? systemAt(game.origin(), 0) : undefined;
  const planet = () => start ?? game.planet();
  const air = () => start ? atmosphere(start, []) : game.air();
  const initialStats = start && startingConditions(start);
  return (
    <dl class="planet-profile">
      <Show when={start}>{world =>
        <div><dt>{msg.planetProfile.age}</dt><dd>{journalAge(world().initialAge)}</dd></div>
      }</Show>
      <div>
        <dt>{msg.planetProfile.water.label}</dt>
        <dd data-risk={planet().water === 0}>{[msg.planetProfile.water.low, msg.planetProfile.water.medium, msg.planetProfile.water.high][planet().water]}</dd>
      </div>
      <div>
        <dt>{msg.planetProfile.gravity.label}</dt>
        <dd data-risk={planet().gravity < 6}>{planet().gravity < 6 ? msg.planetProfile.gravity.low : planet().gravity >= 10 ? msg.planetProfile.gravity.high : msg.planetProfile.gravity.medium}</dd>
      </div>
      <Show when={game.isNova() && !initial} fallback={
        <>
          <div>
            <dt>{msg.planetProfile.orbit.label}</dt>
            <dd>
              {planet().distance < 0.9 ? msg.planetProfile.orbit.close
                : planet().distance < 1.5 ? msg.planetProfile.orbit.medium
                  : planet().distance < 2.5 ? msg.planetProfile.orbit.far : msg.planetProfile.orbit.distant}
            </dd>
          </div>
          <div>
            <dt>{msg.planetProfile.light.label}</dt>
            <dd data-risk={planet().sunlight !== 1}>{[msg.planetProfile.light.low, msg.planetProfile.light.medium, msg.planetProfile.light.high][planet().sunlight]}</dd>
          </div>
          <div>
            <dt>
              <StableText variants={[msg.planetProfile.cloudPressure]}>
                {planet().kind === 'icy' ? msg.planetProfile.volcanism.label : planet().kind === 'giant' ? msg.planetProfile.cloudPressure : msg.planetProfile.pressure.label}
              </StableText>
            </dt>
            <dd>
              {planet().kind === 'icy'
                ? [msg.planetProfile.volcanism.low, msg.planetProfile.volcanism.medium, msg.planetProfile.volcanism.high][planet().volcanism]
                : air().pressure < 1 ? msg.planetProfile.pressure.low : air().pressure < 8 ? msg.planetProfile.pressure.medium : msg.planetProfile.pressure.high}
            </dd>
          </div>
        </>
      }>
        <div>
          <dt>{msg.planetProfile.organic}</dt>
          <dd>{game.stats().concentration} / 100</dd>
        </div>
        <div>
          <dt>{msg.planetProfile.complexity}</dt>
          <dd>{game.stats().complexity} / 100</dd>
        </div>
        <div>
          <dt>{msg.planetProfile.stability}</dt>
          <dd>{game.stats().stability} / 100</dd>
        </div>
      </Show>
      <div>
        <dt>{msg.planetProfile.flares.label}</dt>
        <dd data-risk={planet().flares === 2}>{[msg.planetProfile.flares.rare, msg.planetProfile.flares.periodic, msg.planetProfile.flares.frequent][planet().flares]}</dd>
      </div>
      <div>
        <dt>{msg.planetProfile.moons}</dt>
        <dd>{planet().moons.length || msg.planetProfile.none}</dd>
      </div>
      <div>
        <dt>{msg.planetProfile.tides}</dt>
        <dd>{tideLabel(planet().tide)}</dd>
      </div>
      <Show when={initialStats}>{stats =>
        <For each={chemistryStats}>{stat =>
          <div><dt>{stat.label}</dt><dd>{stats()[stat.id]} / 100</dd></div>
        }</For>
      }</Show>
    </dl>
  );
}
