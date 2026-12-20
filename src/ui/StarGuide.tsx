import { msg, formatText } from '../locales/index.ts';
import { Show } from 'solid-js';
import { difficulty } from '../game/lifeChance';
import StableText from './StableText';
import { remainingTime, stars } from '../game/stars';
import type { System, World } from '../world';


const warnings = [
  msg.starGuide.nova,
  msg.starGuide.shortLife,
  msg.starGuide.advice,
];
const titles = stars.map(star => formatText(msg.starGuide.title, { name: star.name, type: star.type }));
const descriptions = stars.flatMap(star =>
  star.type === 'A' || star.type === 'B'
    ? warnings.map(warning => star.hint + ' ' + warning)
    : [star.hint],
);
const novaGoal = msg.starGuide.mission;
const systemRating = (rating: string) =>
  formatText(msg.starGuide.conditions, { rating: rating.toLocaleLowerCase(msg.meta.numberLocale) });
const { watch, extreme, hard, medium, favourable } = msg.lifeChance;
const ratings = [novaGoal, ...[watch, extreme, hard, medium, favourable].map(systemRating)];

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
        <StableText variants={titles}>{star().name} {msg.starGuide.star} <span class="star-class">· {star().type}</span></StableText>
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
      <div>{msg.starGuide.remaining} <b>{remainingTime(props.world.lifetime - props.world.initialAge)}</b>
      </div>
      <div class="life-chance">
        <StableText variants={ratings}>
          {props.world.star.type === 'O' ? novaGoal : systemRating(difficulty(props.average))}
        </StableText>
      </div>
      <Show when={props.world.organicBonus > 0}>
        <div class="life-chance">{msg.starGuide.legacy}{props.world.organicBonus}</div>
      </Show>
    </div>
  );
}
