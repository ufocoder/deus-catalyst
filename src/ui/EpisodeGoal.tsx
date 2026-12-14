import { novaMission } from '../game/supernova';
import StellarClock from './StellarClock';
import type { Game } from '../game/createGame';
import Planet from '../Planet';
import Specimen from '../Specimen';
import { Show } from 'solid-js';
const missions = {
  1: [
    'Зарождение жизни',
    'Сохрани жидкую воду и создай условия для накопления органических веществ. Цель — получить клетки, которые растут, делятся и передают свои признаки потомкам.',
  ],
  2: [
    'От клетки к сообществу',
    'Помоги клеткам образовать колонию и разделить обязанности. Проведи вид через смену климата и добейся, чтобы потомки перенимали знания через общие знаки.',
  ],
  3: [
    'Общий полёт',
    'Завоюй доверие певцов и ткачей. Вместе постройте города, наладьте связь и накопите энергию. Переживите кризисы и доведите все пять шкал до отметок, чтобы отправить корабль в космос.',
  ],
};
export default function EpisodeGoal({ game: g, number: n }: { game: Game; number: 1 | 2 | 3 }) {
  const [title, copy] = g.isNova() ? novaMission : missions[n];
  return (
    <section class="mission">
      <div class="mission-art">
        <Show
          when={n !== 1}
          fallback={<Planet world={g.planet()} decisions={g.decisions()} stats={g.stats()} era="origins" />}
        >
          <Specimen
            home={g.origin()}
            kind={n === 2 ? 'cell' : 'creature'}
            chemistry={g.decisions()}
            biology={g.biology()}
            title={title}
            stage={n === 2 ? 0 : 10}
            phase={n === 2 ? 0 : 4}
            intellect={g.stats().intellect}
          />
        </Show>
      </div>
      <div>
        <div class="eyebrow">{g.isNova() ? 'Особая миссия' : 'Цель эпизода'}</div>
        <h1>{title}</h1>
        <p>{copy}</p>
        <StellarClock world={g.planet()} />
        <div class="time-rule">
          {n === 3
            ? 'На каждый проект уходит 10 тысяч лет. Столько же нужно на подготовку к запуску.'
            : g.isNova()
              ? 'До взрыва подними сложность молекул хотя бы до 60, устойчивость до 40, а запас органики до 35. Если выбрать «Не вмешиваться», ход займёт в полтора раза больше времени.'
              : `Если на шкале «${n === 1 ? 'Сложность молекул' : 'Скорость адаптации'}» в начале хода 65 очков или больше, твоё вмешательство сокращает время хода на 20%. Если выберешь «Не вмешиваться», ход займёт на 30% больше времени, чем обычно.`}
        </div>
        <button
          class="primary-action"
          onClick={() => {
            g.setGoal(undefined);
            window.scrollTo(0, 0);
          }}
        >
          Начать эпизод <span>→</span>
        </button>
      </div>
    </section>
  );
}
