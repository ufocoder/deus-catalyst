import { novaMission } from '../game/supernova';
import StellarClock from './StellarClock';
import type { Game } from '../game/createGame';
import Planet from '../Planet';
import Specimen from '../Specimen';
import { Show } from 'solid-js';
const missions = {
  1: [
    'Зарождение жизни',
    'Помоги первой клетке вырасти и разделиться. Энергия запускает реакции, органика даёт материал, сложность помогает хранить информацию, а устойчивость защищает молекулы от распада. Даже если всё складывается хорошо, опасный выбор может прервать развитие.',
  ],
  2: [
    'От клетки к существу',
    'Начни с одной клетки и создай многоклеточных существ. Помоги им приспособиться к условиям планеты и научиться передавать опыт следующим поколениям — например, показывать детёнышам, где искать пищу.',
  ],
  3: [
    'Пробуждение разума',
    'Твои существа уже учатся друг у друга. Помоги им изобрести орудия, создать язык и сохранить открытия на многие поколения. Основав первое поселение, ты узнаешь, кто из соседей стал союзником, а кто — соперником.',
  ],
  4: [
    'Путь к звёздам',
    'На планете возникло несколько разумных видов. Объединись с ними, сотрудничай на равных или уничтожь соседей и продолжи путь в одиночку. Развивай города и выбери один из шести путей к звёздам. За пределы родного мира могут отправиться сами жители, семена жизни или даже целая планета.',
  ],
};
export default function EpisodeGoal({ game: g, number: n }: { game: Game; number: 1 | 2 | 3 | 4 }) {
  const [title, copy] = g.isNova() ? novaMission : missions[n];
  return (
    <section class="mission episode-goal">
      <div class="mission-art">
        <Show
          when={n !== 1}
          fallback={<Planet world={g.planet()} decisions={g.decisions()} stats={g.stats()} era="origins" live />}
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
        <Show when={n >= 3 || g.isNova()}>
          <div class="time-rule">
            {n === 3
              ? 'Один ход занимает 100 тысяч лет, ожидание — 130 тысяч.'
              : n === 4
                ? 'Один ход занимает 10 тысяч лет. После шести этапов проекта останется два хода на подготовку.'
                : 'Если выбрать «Не вмешиваться», ход займёт в полтора раза больше времени.'}
          </div>
        </Show>
      </div>
      <footer>
        <button
          class="primary-action"
          onClick={() => {
            g.setGoal(undefined);
            window.scrollTo(0, 0);
          }}
        >
          Начать эпизод <span>→</span>
        </button>
      </footer>
    </section>
  );
}
