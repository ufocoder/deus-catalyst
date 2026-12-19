import { governments } from '../game/paths';
import { formatAge } from '../presentation';
import { planetNames } from '../game/indicators';
import { creatureForm, speciesName } from '../morphology';
import { projects } from '../game/horizons';
import ResultActions, { ResultNote } from './ResultActions';
import ShareResult from './ShareResult';
import Skyline from '../Skyline';
import type { Game } from '../game/createGame';
import Finale from './Finale';
import { Show } from 'solid-js';
import { EpisodeTime, SummaryLayout } from './EpisodeSummary';

export default function VoyageResult(props: { game: Game }) {
  const { planet, screen, history } = props.game;

  const g = props.game;
  const turns =
    g.decisions().length + g.biologyChoices().length + (g.heritage()?.choices.length ?? 0) + (g.foundation()?.choices.length ?? 0) + g.civilTurns();
  let statistics!: HTMLDialogElement;
  const species = () => speciesName(creatureForm(g.origin(), g.biology()));
  const elapsed = () => formatAge(g.age() - g.origin().initialAge);
  const Statistics = () => (
    <>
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
      <ResultNote game={g} />
    </>
  );
  if (screen() === 'stranded') {
    return (
      <section class="failure-screen voyage">
        <div class="eyebrow">Шестой эпизод</div>
        <h1>Проект остановлен<span>.</span></h1>
        <p>{history().at(-1)?.text} {g.last()?.advice}</p>
        <Show
          when={props.game.lostCity()}
          keyed
          fallback={<Finale game={g} scene={g.horizon()} />}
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
        <Statistics />
        <ResultActions game={g} hideNote />
      </section>
    );
  }

  let artwork!: HTMLCanvasElement;
  return (
    <SummaryLayout label="Поздравляем с прохождением игры!" title={projects[g.horizon()].title}
      description={history().at(-1)?.text}
      artwork={<Finale game={g} scene={g.horizon()} onReady={(canvas) => (artwork = canvas)} />}>
      <EpisodeTime game={g} />
      <div class="voyage-time">Время прохождения · <span>{elapsed()}</span></div>
      <button class="voyage-summary" aria-haspopup="dialog" onClick={() => statistics.showModal()}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M1 8h3v7H1zM6 1h3v14H6zM11 5h3v10h-3z" />
        </svg>
        Показать статистику
      </button>
      <dialog
        ref={statistics}
        class="final-log voyage-dialog"
        aria-labelledby="statistics-title"
        onClick={e => { if (e.target === statistics) statistics.close(); }}
      >
        <header>
          <h2 id="statistics-title">Статистика игры</h2>
          <button aria-label="Закрыть статистику" onClick={() => statistics.close()}>×</button>
        </header>
        <div class="journal-content">
          <Statistics />
        </div>
      </dialog>
      <ResultActions game={g} hideNote>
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
      </ResultActions>
    </SummaryLayout>
  );
}
