import { formatAge } from '../presentation';
import { planetNames } from '../game/indicators';
import { bodyForm, specialization } from '../morphology';
import { projects } from '../game/horizons';
import { Analysis } from './Feedback';
import ResultActions from './ResultActions';
import Skyline from '../Skyline';
import type { Game } from '../game/createGame';
import Finale from './Finale';
import { Show } from 'solid-js';

export default function VoyageResult(props: { game: Game }) {
  const { planet, screen, history } = props.game;

  const g = props.game;
  const mind = g.heritage()?.choices ?? [];
  const early = [...g.decisions(), ...g.biology()];
  const waits = early.filter((i) => i === -1).length + mind.filter((i) => i === 3).length;
  const turns = early.length + mind.length + g.civilTurns();
  const relations = { union: 'Общий союз', partners: 'Сотрудничество', alone: 'Единственный вид' };
  return (
    <section class="failure-screen voyage">
      <div class="eyebrow">{screen() === 'flight' ? 'Четвёртый эпизод завершён' : 'Четвёртый эпизод'}</div>
      <h1>
        {screen() === 'flight' ? projects[props.game.horizon()].title : 'Проект остановлен'}
        <span>.</span>
      </h1>
      <p>{history().at(-1)}</p>
      <Show
        when={props.game.lostCity()}
        keyed
        fallback={<Finale game={props.game} scene={props.game.horizon()} />}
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
          <dd>{specialization(g.origin(), g.biology()) ?? bodyForm(g.origin(), g.biology())}</dd>
        </div>
        <div>
          <dt>Отношения с соседями</dt>
          <dd>{g.course() ? relations[g.course()!] : '—'}</dd>
        </div>
        <div>
          <dt>Прошло времени</dt>
          <dd>{formatAge(g.age() - g.origin().initialAge)}</dd>
        </div>
        <div>
          <dt>Всего ходов</dt>
          <dd>{turns}</dd>
        </div>
        <div>
          <dt>Без вмешательства</dt>
          <dd>{waits}</dd>
        </div>
      </dl>
      <Show when={screen() === 'stranded'}><Analysis game={props.game} /></Show>
      <ResultActions game={props.game} />
    </section>
  );
}
