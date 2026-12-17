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
        <div><dt>Возраст планеты</dt><dd>{journalAge(world().initialAge)}</dd></div>
      }</Show>
      <div>
        <dt>Запас воды</dt>
        <dd>{['Малый', 'Средний', 'Большой'][planet().water]}</dd>
      </div>
      <div>
        <dt>Притяжение</dt>
        <dd>{planet().gravity < 6 ? 'Слабое' : planet().gravity >= 10 ? 'Сильное' : 'Умеренное'}</dd>
      </div>
      <Show when={game.isNova() && !initial} fallback={
        <>
          <div>
            <dt>Расстояние до звезды</dt>
            <dd>
              {planet().distance < 0.9 ? 'Близко'
                : planet().distance < 1.5 ? 'Среднее'
                  : planet().distance < 2.5 ? 'Далеко' : 'Очень далеко'}
            </dd>
          </div>
          <div>
            <dt>Свет звезды</dt>
            <dd>{['Слабый', 'Умеренный', 'Яркий'][planet().sunlight]}</dd>
          </div>
          <div>
            <dt>
              <StableText variants={['Давление в облаках']}>
                {planet().kind === 'icy' ? 'Вулканизм' : planet().kind === 'giant' ? 'Давление в облаках' : 'Давление'}
              </StableText>
            </dt>
            <dd>
              {planet().kind === 'icy'
                ? ['Слабый', 'Умеренный', 'Сильный'][planet().volcanism]
                : air().pressure < 1 ? 'Низкое' : air().pressure < 8 ? 'Умеренное' : 'Высокое'}
            </dd>
          </div>
        </>
      }>
        <div>
          <dt>Органика</dt>
          <dd>{game.stats().concentration} / 100</dd>
        </div>
        <div>
          <dt>Сложность молекул</dt>
          <dd>{game.stats().complexity} / 100</dd>
        </div>
        <div>
          <dt>Устойчивость молекул</dt>
          <dd>{game.stats().stability} / 100</dd>
        </div>
      </Show>
      <div>
        <dt>Вспышки звезды</dt>
        <dd>{['Редкие', 'Периодические', 'Частые'][planet().flares]}</dd>
      </div>
      <div>
        <dt>Спутники</dt>
        <dd>{planet().moons.length || 'Нет'}</dd>
      </div>
      <div>
        <dt>Приливы от спутников</dt>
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
