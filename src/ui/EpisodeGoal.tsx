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
  const [title, copy] = missions[n];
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
        <div class="eyebrow">Цель эпизода {n}</div>
        <h1>{title}</h1>
        <p>{copy}</p>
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
