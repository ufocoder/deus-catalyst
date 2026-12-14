import { remainingTime } from '../game/stars';
import type { System } from '../world';

export default function StellarClock(props: { world: System }) {
  return (
    <div class="stellar-clock" classList={{ urgent: props.world.late }}>
      {props.world.late ? 'Нагрев усилился' : props.world.star.name + ' звезда'}
      {' · Осталось '}<b>{remainingTime(props.world.remaining)}</b>
    </div>
  );
}
