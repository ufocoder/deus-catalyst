import { remainingTime } from '../game/stars';
import type { System } from '../world';

export default function StellarClock(props: { world: System }) {
  return (
    <div class="stellar-clock" classList={{ urgent: props.world.late }}>
      {props.world.late && 'Нагрев усилился. '}
      До угасания звезды <b>{remainingTime(props.world.remaining)}</b>
    </div>
  );
}
