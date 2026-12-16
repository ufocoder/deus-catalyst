import { target as mindGoal } from '../game/mind';
import { inheritanceGoal, learningTarget, metabolismGoal } from '../survival';
import { novaGoal, novaMission } from '../game/supernova';
import StellarClock from './StellarClock';
import type { Game } from '../game/createGame';
import Planet from '../Planet';
import Specimen from '../Specimen';
import { Show } from 'solid-js';
const missions = {
  1: {
    title: 'Зарождение жизни',
    copy: 'Помоги первой клетке вырасти, разделиться и передать свои признаки потомкам.',
    win: `Выбери, как клетка хранит информацию и получает энергию. К финалу доведи энергию хотя бы до ${metabolismGoal.energy}, органику до ${metabolismGoal.concentration}, сложность до ${inheritanceGoal.complexity}, а устойчивость до ${inheritanceGoal.stability}. Для некоторых вариантов потребуется больше.`,
  },
  2: {
    title: 'От клетки к существу',
    copy: 'Помоги клеткам образовать единое тело. Проведи новый вид через катастрофы и научи взрослых передавать опыт детёнышам.',
    win: `Сохрани вид и доведи «Обучение» до ${learningTarget} или выше. В финале развивай память, научи детёнышей распознавать опасность и передавать навык дальше.`,
  },
  3: {
    title: 'Пробуждение разума',
    copy: 'Твои существа уже учатся друг у друга. Помоги им изобрести орудия, создать язык и основать первое поселение.',
    win: `К концу эпизода набери не меньше ${mindGoal} по каждому из четырёх показателей — познанию, общению, сплочённости и знаниям.`,
  },
  4: {
    title: 'Путь к звёздам',
    copy: 'Помоги общинам твоего вида договориться о ресурсах, пережить катастрофы и вместе найти путь к звёздам.',
    win: 'Не допусти раскола. Выбери один из шести проектов. Доведи все пять показателей до отметок выбранного проекта и заверши его до угасания звезды.',
  },
  nova: {
    title: novaMission[0],
    copy: novaMission[1],
    win: `К моменту взрыва нужны сложность от ${novaGoal.complexity}, устойчивость от ${novaGoal.stability} и органика от ${novaGoal.concentration}.`,
  },
};

export default function EpisodeGoal({ game: g, number: n }: { game: Game; number: 1 | 2 | 3 | 4 }) {
  const { title, copy, win } = g.isNova() ? missions.nova : missions[n];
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
        <section class="win-conditions">
          <h2>Условия победы</h2>
          <p>{win}</p>
        </section>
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
