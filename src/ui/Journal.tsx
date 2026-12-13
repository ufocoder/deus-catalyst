import type { Game } from '../game/createGame';
import { Show, For } from 'solid-js';

export default function Journal(props: { game: Game }) {
  const { planet, air, history } = props.game;
  const profile = () => (
    <dl class="planet-profile">
      <div>
        <dt>Размер</dt>
        <dd>
          {planet().kind === 'giant'
            ? 'Гигантский'
            : planet().radius < 5300
              ? 'Небольшой'
              : planet().radius < 6700
                ? 'Средний'
                : 'Большой'}
        </dd>
      </div>
      <div>
        <dt>Запас воды</dt>
        <dd>{['Малый', 'Средний', 'Большой'][planet().water]}</dd>
      </div>
      <div>
        <dt>Свет звезды</dt>
        <dd>{['Слабый', 'Умеренный', 'Яркий'][planet().sunlight]}</dd>
      </div>
      <div>
        <dt>Масса</dt>
        <dd>
          {planet().mass < 2.5e24
            ? 'Небольшая'
            : planet().mass < 6e24
              ? 'Средняя'
              : planet().mass < 1e26
                ? 'Большая'
                : 'Огромная'}
        </dd>
      </div>
      <div>
        <dt>{planet().kind === 'giant' ? 'Давление в облаках' : 'Давление'}</dt>
        <dd>{air().pressure < 1 ? 'Низкое' : air().pressure < 8 ? 'Умеренное' : 'Высокое'}</dd>
      </div>
      <div>
        <dt>Основной газ</dt>
        <dd>{['Азот', 'Водяной пар', 'Углекислый газ', 'Водород'][air().gas]}</dd>
      </div>
      <Show when={planet().kind !== 'giant'}>
        <div>
          <dt>Вулканизм</dt>
          <dd>{['Слабый', 'Умеренный', 'Сильный'][planet().volcanism]}</dd>
        </div>
      </Show>
      <div>
        <dt>Вспышки звезды</dt>
        <dd>{['Редкие', 'Периодические', 'Частые'][planet().flares]}</dd>
      </div>
    </dl>
  );

  return (
    <section class="final-log">
      <h2>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M1 2h5l2 2 2-2h5v11h-5l-2 2-2-2H1zM8 4v11" fill="none" stroke="currentColor" />
        </svg>{' '}
        Журнал
      </h2>
      <details>
        <summary>Характеристики планеты</summary>
        {profile()}
      </details>
      <div class="log-list">
        <For each={history()}>{(entry) => <p>{entry}</p>}</For>
      </div>
    </section>
  );
}
