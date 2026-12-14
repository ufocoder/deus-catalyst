import { Show } from 'solid-js';
import StableText from './StableText';
import { remainingTime, stars } from '../game/stars';
import type { System, World } from '../world';


const warnings = [
  'Здесь звезда расширится до появления первой клетки.',
  'Даже если жизнь зародится, цивилизация не успеет покинуть планету.',
  'Чтобы успеть к старту, развивай сложность молекул и скорость адаптации.',
];
const titles = stars.map(star => star.name + ' звезда · ' + star.type);
const descriptions = stars.flatMap(star =>
  star.type === 'A' || star.type === 'B'
    ? warnings.map(warning => star.hint + ' ' + warning)
    : [star.hint],
);
const novaGoal = 'Особая цель — спасти органику до взрыва';
const chanceLabel = 'Средний шанс появления жизни — ';

export default function StarGuide(props: { world: System }) {
  const star = () => props.world.star;
  const warning = () => {
    if (star().type === 'O') return;
    const time = props.world.remaining;
    const cells = 695;
    const evolution = cells + 1239.3;
    if (time <= cells * 0.8) return warnings[0];
    if (time <= evolution * 0.8) return warnings[1];
    if (time <= evolution) return warnings[2];
  };
  return (
    <div class="star-guide" aria-live="polite">
      <h1>
        <StableText variants={titles}>{star().name} звезда <span class="star-class">· {star().type}</span></StableText>
      </h1>
      <p>
        <StableText variants={descriptions}>
          {star().hint}<Show when={warning()}>{text => <span class="star-warning"> {text()}</span>}</Show>
        </StableText>
      </p>
    </div>
  );
}

export function SystemSummary(props: { world: World; average: number }) {
  return (
    <div class="system-caption" aria-live="polite">
      <div>
        Запас времени <b>{remainingTime(props.world.lifetime - props.world.initialAge)}</b>
      </div>
      <div class="life-chance">
        <StableText variants={[novaGoal, chanceLabel + '99,9%']}>
          {props.world.star.type === 'O' ? novaGoal : chanceLabel + props.average.toLocaleString('ru-RU') + '%'}
        </StableText>
      </div>
      <Show when={props.world.organicBonus > 0}>
        <div class="life-chance">Наследие сверхновой · Органика +{props.world.organicBonus}</div>
      </Show>
    </div>
  );
}
