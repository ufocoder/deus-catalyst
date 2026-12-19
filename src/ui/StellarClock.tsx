import { msg } from '../locales/index.ts';
import { remainingTime } from '../game/stars';
import type { System } from '../world';

export default function StellarClock(props: { world: System }) {
  return (
    <div class="stellar-clock" classList={{ urgent: props.world.late }}>
      {props.world.late && msg.stellarClock.hotter}{msg.stellarClock.remaining} <b>{remainingTime(props.world.remaining)}</b>
    </div>
  );
}
