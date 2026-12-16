import { governments } from '../game/paths';
import { formatAge } from '../presentation';
import { planetNames } from '../game/indicators';
import { creatureForm, speciesName } from '../morphology';
import { projects } from '../game/horizons';
import ResultActions from './ResultActions';
import ShareResult from './ShareResult';
import Skyline from '../Skyline';
import type { Game } from '../game/createGame';
import Finale from './Finale';
import { Show } from 'solid-js';

export default function VoyageResult(props: { game: Game }) {
  const { planet, screen, history } = props.game;

  const g = props.game;
  const turns =
    g.decisions().length + g.biologyChoices().length + (g.heritage()?.choices.length ?? 0) + g.civilTurns();
  const won = () => screen() === 'flight';
  const species = () => speciesName(creatureForm(g.origin(), g.biology()));
  const elapsed = () => formatAge(g.age() - g.origin().initialAge);
  let artwork!: HTMLCanvasElement;
  return (
    <section class="failure-screen voyage">
      <div class="eyebrow" classList={{ victory: won() }}>
        {won() ? 'Поздравляем с прохождением игры!' : 'Пятый эпизод'}
      </div>
      <h1>
        {won() ? projects[g.horizon()].title : 'Проект остановлен'}
        <span>.</span>
      </h1>
      <p>
        {history().at(-1)}
        {screen() === 'stranded' && g.last()?.advice && ' ' + g.last()!.advice}
      </p>
      <Show
        when={props.game.lostCity()}
        keyed
        fallback={<Finale game={g} scene={g.horizon()} onReady={(canvas) => (artwork = canvas)} />}
      >
        {(lost) => (
          <Skyline
            rocket={lost.society.horizon === 'flight'}
            final
            biology={props.game.biology()}
            world={planet()}
            incident={lost.incident}
            levels={lost.society.levels}
            path={lost.society.path}
          />
        )}
      </Show>
      <dl class="voyage-stats" aria-label="Статистика игры">
        <div>
          <dt>Родной мир</dt>
          <dd>{planetNames[g.origin().kind]}</dd>
        </div>
        <div>
          <dt>Форма существа</dt>
          <dd>{species()}</dd>
        </div>
        <div>
          <dt>Управление</dt>
          <dd>{g.course() ? governments[g.course()!] : '—'}</dd>
        </div>
        <div>
          <dt>Прошло времени</dt>
          <dd>{elapsed()}</dd>
        </div>
        <div>
          <dt>Всего ходов</dt>
          <dd>{turns}</dd>
        </div>
      </dl>
      <ResultActions game={g}>
        <Show when={won()}>
          <ShareResult
            horizon={g.horizon()}
            elapsed={elapsed()}
            species={species()}
            artwork={() => artwork}
            creature={{
              home: g.planet(),
              chemistry: g.decisions(),
              biology: g.biology(),
              intellect: g.stats().intellect,
            }}
          />
        </Show>
      </ResultActions>
    </section>
  );
}
