import { target as mindGoal } from '../game/mind';
import { inheritanceGoal, learningTarget, organismGoal, metabolismGoal } from '../survival';
import { novaGoal, novaMission } from '../game/supernova';
import StellarClock from './StellarClock';
import type { Game, EpisodeNumber } from '../game/createGame';
import Planet from '../Planet';
import Specimen from '../Specimen';
import { Show } from 'solid-js';
export const missions = {
  1: {
    title: 'Зарождение жизни',
    copy: 'Помоги первой клетке вырасти, разделиться и передать свои признаки потомкам.',
    win: `Выбери, как клетка будет хранить информацию и получать энергию. К финалу набери хотя бы ${metabolismGoal.energy} энергии, ${metabolismGoal.concentration} органики, ${inheritanceGoal.complexity} сложности и ${inheritanceGoal.stability} устойчивости. Для некоторых решений понадобится больший запас.`,
  },
  2: {
    title: 'От клетки к организму',
    copy: 'За 25 ходов проведи клетки от одиночной жизни к колонии. Распредели работу между клетками, вырасти ткани и выбери форму первого организма.',
    win: `Сохрани связь между клетками после деления. К концу эпизода нужны живучесть от ${organismGoal.vitality}, адаптация от ${organismGoal.mutability} и запасы пищи от ${organismGoal.ecosystem}.`,
  },
  3: {
    title: 'Эволюция существ',
    copy: 'За 28 ходов развей органы и нервную систему, освой новые места обитания и переживи три катаклизма.',
    win: `К концу эпизода набери хотя бы ${learningTarget} по шкале «Обучение». Научи детёнышей распознавать опасность и передавать этот навык следующему поколению.`,
  },
  4: {
    title: 'Пробуждение разума',
    copy: 'За пять периодов пройди путь от первых догадок до общего языка и поселения. Во время голода сохрани не меньше 20 сплочённости.',
    win: `К концу эпизода набери не меньше ${mindGoal} по каждому из четырёх показателей — интеллекту, коммуникации, сплочённости и культуре.`,
  },
  5: {
    title: 'Путь к звёздам',
    copy: 'Помоги общинам решить, как делить ресурсы, пережить катастрофы и вместе найти путь к звёздам.',
    win: 'Сохрани единство общин и выбери один из шести проектов. Чтобы завершить его, доведи все пять показателей до нужных отметок, пока звезда не погасла.',
  },
  nova: {
    title: novaMission[0],
    copy: novaMission[1],
    win: `К моменту взрыва нужны сложность от ${novaGoal.complexity}, устойчивость от ${novaGoal.stability} и органика от ${novaGoal.concentration}.`,
  },
};

export default function EpisodeGoal({ game: g, number: n }: { game: Game; number: EpisodeNumber }) {
  const legacy = n === 2 && !g.biologyRoute()[0].chapter;
  const { title, copy, win } = g.isNova() ? missions.nova : legacy ? {
    title: 'От клетки к существу',
    copy: 'Помоги клеткам образовать единое тело. Проведи новый вид через катастрофы и научи взрослых передавать опыт детёнышам.',
    win: missions[3].win,
  } : missions[n];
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
            stage={n === 2 ? 0 : n === 3 ? 1 : 10}
            cellTurn={n === 2 && !legacy ? 0 : undefined}
            phase={n <= 3 ? 0 : 4}
            intellect={g.stats().intellect}
          />
        </Show>
      </div>
      <div>
        <div class="eyebrow">{g.isNova() ? 'Особая миссия' : 'Цель эпизода'}</div>
        <h1>{title}</h1>
        <p>{copy}</p>
        <section class="win-conditions">
          <h2>Условия победы</h2>
          <p>{win}</p>
        </section>
        <StellarClock world={g.planet()} />
        <Show when={n >= 4 || g.isNova()}>
          <div class="time-rule">
            {n === 4
              ? '25 ходов. Решение занимает 40 тысяч лет, ожидание — 52 тысячи.'
              : n === 5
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
