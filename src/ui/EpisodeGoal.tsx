import { novaDuration, novaMission } from '../game/supernova';
import { foundationTime } from '../game/foundation';
import Settlement from './Settlement';
import { turnTimeRanges } from '../game/turn';
import StellarClock from './StellarClock';
import type { Game } from '../game/createGame';
import type { EpisodeNumber } from '../game/preview';
import Planet from '../Planet';
import Specimen from '../Specimen';
import { Show } from 'solid-js';
export const missions = {
  1: {
    title: 'Зарождение жизни',
    copy: 'Помоги первой клетке вырасти, разделиться и передать свои признаки потомкам.',
    win: 'Выбери, как клетка будет хранить наследственную информацию и получать энергию.',
  },
  2: {
    title: 'От клетки к организму',
    copy: 'Помоги одиночным клеткам объединиться в колонию. Распредели работу между клетками, вырасти ткани и выбери форму первого организма.',
    win: 'Сохрани связь между клетками после деления и обеспечь колонию пищей.',
  },
  3: {
    title: 'Эволюция существ',
    copy: 'Развей органы и нервную систему, освой новые места обитания и научи детёнышей распознавать опасность.',
    win: 'Переживи катаклизмы и научи детёнышей передавать опыт следующему поколению.',
  },
  4: {
    title: 'Пробуждение разума',
    copy: 'Пройди путь от первых догадок до общего языка и поселения.',
    win: 'Сохрани сплочённость группы во время голода и основай первое поселение.',
  },
  5: {
    title: 'Создание цивилизации',
    copy: 'Помоги первому поселению прокормить жителей, наладить обмен с соседями и вырастить город.',
    win: 'Переживи кризисы и помоги поселениям заключить общий договор.',
  },
  6: {
    title: 'Путь к звёздам',
    copy: 'Помоги общинам решить, как делить ресурсы, пережить катастрофы и вместе найти путь к звёздам.',
    win: 'Сохрани единство общин и заверши выбранный проект, пока звезда не погасла.',
  },
  nova: {
    title: novaMission[0],
    copy: novaMission[1],
    win: 'Накопи запас органики и помоги сложным молекулам пережить взрыв звезды.',
  },
};

function turnTime(millions: number) {
  if (millions < 1) return Math.round(millions * 1000) + ' тыс. лет';
  return millions.toLocaleString('ru-RU', { maximumFractionDigits: 3 }) + ' млн лет';
}

function timeRange({ min, max }: { min: number; max: number }, compact = false) {
  if (min === max) return turnTime(min);
  if (compact && (min < 1) === (max < 1)) {
    const start = min < 1 ? Math.round(min * 1000) : min.toLocaleString('ru-RU');
    return `${start}–${turnTime(max)}`;
  }
  const lower = min < 1 ? Math.round(min * 1000) + ' тыс.' : min.toLocaleString('ru-RU');
  return `от ${lower} до ${turnTime(max)}`;
}

function timeRule(g: Game, n: EpisodeNumber) {
  if (n === 5) return `Решение занимает ${turnTime(foundationTime.decision)}, ожидание — ${turnTime(foundationTime.wait)}.`;
  if (n === 6) return 'Ход занимает 10 тысяч лет.';
  if (n === 4) return 'Решение занимает 40 тысяч лет, ожидание — 52 тысячи.';
  if (g.isNova()) {
    const world = g.planet();
    return `Решение занимает ${turnTime(novaDuration(world, false))}, ожидание — ${turnTime(novaDuration(world, true))}.`;
  }
  if (n === 1) {
    const forecasts = g.forecasts();
    const waiting = forecasts.at(-1);
    if (!waiting) return '';
    return `Длительность одного решения займёт ${turnTime(forecasts[0].elapsed)}, ожидание — ${turnTime(waiting.elapsed)}.`;
  }
  const { regular, disaster } = turnTimeRanges(g.planet(), g.biologyRoute(), n);
  if (!disaster) return `Длительность одного решения займёт ${timeRange(regular.decision)}, ожидание — ${timeRange(regular.wait)}.`;
  return (
    <table class="turn-times" aria-label="Длительность хода">
      <thead>
        <tr><th scope="col">Тип хода</th><th scope="col">Решение</th><th scope="col">Ожидание</th></tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Обычный</th>
          <td>{timeRange(regular.decision, true)}</td>
          <td>{timeRange(regular.wait, true)}</td>
        </tr>
        <tr>
          <th scope="row">Катаклизм</th>
          <td>{timeRange(disaster.decision, true)}</td>
          <td>{timeRange(disaster.wait, true)}</td>
        </tr>
      </tbody>
    </table>
  );
}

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
        <Show when={n !== 5} fallback={<Settlement game={g} turns={0} />}>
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
        </Show>
      </div>
      <div>
        <div class="eyebrow">{g.isNova() ? 'Особая миссия' : 'Цель эпизода'}</div>
        <h1>{title}</h1>
        <p>{copy}</p>
        <section class="win-conditions">
          <h2>Условия победы</h2>
          <p>{win} Удерживай характеристики в заданном диапазоне.</p>
        </section>
        <StellarClock world={g.planet()} />
        <div class="time-rule">{timeRule(g, n)}</div>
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
