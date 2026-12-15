import { Show, createEffect, onCleanup } from 'solid-js';
import type { Game } from '../game/createGame';
import type { Report } from '../game/progress';
import { formatAge } from '../presentation';
import type { AftermathScene } from '../game/aftermath';

function duration(n: number) {
  return n < 1 ? Math.round(n * 1000).toLocaleString('ru-RU') + ' тыс. лет' : formatAge(n);
}

export function LastTurn(props: { turn?: Report }) {
  return <div class="turn" aria-live="polite">
    <Show when={props.turn} keyed >
      {turn => <details>
        <summary><span>{turn.note || turn.label}</span><b>+{duration(turn.duration)}</b></summary>
        <div>{turn.note && '«' + turn.label + '» · '}{turn.changes.join(' · ') || 'Показатели не изменились'}</div>
      </details>}
    </Show>
  </div>;
}

export function Alert(props: { threat: string }) {
  createEffect(() => {
    document.dispatchEvent(new Event('deus-alert'));
    const scene = document.querySelector('.play-screen .viewport');
    if (!scene || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const pulse = scene.animate([{filter:'brightness(1)'},{filter:'brightness(1.35) sepia(.55)'},{filter:'brightness(1)'}], 1100);
    onCleanup(() => pulse.cancel());
  });
  return <div class="threat" role="alert">⚠ Критическое событие · Под угрозой {props.threat}</div>;
}

const advice: Partial<Record<AftermathScene,string>> = {
  heat: 'Сначала укрепи цепочки. При энергии от 90 нужно хотя бы 48 устойчивости.',
  dilute: 'Собери органику в небольшом объёме и не жди несколько ходов подряд.',
  fragments: 'Наращивай сложность цепочек и защищай их от распада.',
  energy: 'Сохрани источник энергии для сборки новых молекул.',
  escape: 'При слабом притяжении избегай повторных ударов по планете.',
  greenhouse: 'Уменьши нагрев и ищи глубокие водоёмы.',
  drought: 'Сохрани запас воды и связь водоёмов с морем.',
  vapor: 'Поддерживай восходящие потоки, чтобы капли не падали в горячие слои.',
  frost: 'Удерживай капли в тёплом слое облаков.',
  ice: 'Сохрани внутреннее тепло под ледяной корой.',
  famine: 'Поддерживай несколько источников пищи и береги экосистему.',
  cloudFamine: 'Сохрани питательный слой облаков для планктона.',
  infection: 'Раздели популяцию на группы, чтобы замедлить распространение болезни.',
  empty: 'Сохрани цепочку, которую смогут копировать потомки.',
  radiation: 'Заранее найди укрытие от излучения звезды.',
  starvation: 'Обеспечь обмен веществами через оболочку.',
  impact: 'Снизь силу удара и сохрани защищённые участки среды.',
  uniform: 'Сохрани разные варианты клеток, чтобы часть пережила перемены.',
  mutation: 'Повысь точность копирования наследственного материала.',
  division: 'При делении обеим частям нужны копии наследственного материала.',
  rupture: 'Укрепляй оболочку до следующего деления.',
};

export function Analysis({game}: {game: Game}) {
  const hint = () => game.last()?.advice || (game.isNova()
    ? 'К вспышке нужны сложность от 60, устойчивость от 40 и органика от 35. Ожидание занимает больше времени.'
    : advice[game.failureArt() ?? 'extinction'] || (game.survived()
      ? 'Развивай способность учиться в группе и передавать опыт потомкам.'
      : 'Сравни предыдущие ходы и попробуй сохранить запас по ослабленным характеристикам.'));
  return (
    <section class="analysis">
      <Show when={game.last()}>{turn => <>
        <div><b>Событие:</b> {turn().event ?? (game.screen() === 'stranded' ? 'Подготовка проекта' :
          game.screen() === 'mind' ? 'Пробуждение разума' : game.current().title)}</div>
        <div><b>Действие:</b> {turn().label}</div>
        <div class="turn-changes">{[...turn().changes, '+' + duration(turn().duration)].join(' · ')}</div>
      </>}</Show>
      <div class="retry-tip"><b>Что можно изменить</b><br />{hint()}</div>
    </section>
  );
}
