import { biologyStatsAt } from '../game/indicators';
import { movementStep } from '../scenarios/movement';
import { For, Show, createSignal } from 'solid-js';
import type { Game } from '../game/createGame';
import { biologyRoutes } from '../scenarios/biology';
import { bodyForm, specialization, creatureHabitat } from '../morphology';
import { formatAge } from '../presentation';

export default function Lineage({ game }: { game: Game }) {
  const [open, setOpen] = createSignal(false);
  let dialog!: HTMLDialogElement;
  const habitat = { water: 'Вода', land: 'Суша', air: 'Воздух' };
  const route = biologyRoutes[game.origin().kind];
  const milestones = () => game.lineage().flatMap((record, i, all) => {
    const step = movementStep(route[i], game.origin(), game.biology().slice(0, i));
    if (i !== all.length - 1 && i !== 3 && i !== 27 && i !== 28 && (step.era || step.phase !== 0)) return [];
    const path = game.biology().slice(0, i + 1);
    const form = i < 3 ? 'Колония клеток' : specialization(game.origin(), path) ?? bodyForm(game.origin(), path);
    const medium = i < 3 ? '' : habitat[creatureHabitat(game.origin(), path, step.stage)];
    const learning = biologyStatsAt(route, i).some(stat => stat.id === 'intellect');
    return [{ record, step, form, medium, learning, elapsed: record.age - all[0].age }];
  });

  return <>
    <button class="lineage-open" onClick={() => { setOpen(true); dialog.showModal(); }}>История вида</button>
    <dialog class="lineage" ref={dialog} aria-labelledby="lineage-title" onClose={() => setOpen(false)}>
      <Show when={open()}>
        <header>
          <h2 id="lineage-title" tabIndex={-1} autofocus>История вида</h2>
          <button aria-label="Закрыть историю" onClick={() => dialog.close()}>×</button>
        </header>
        <div class="lineage-entries">
          <p>С появления колонии прошло {formatAge(game.age() - game.lineage()[0].age)}</p>
          <For each={milestones()}>{({ step, record, form, medium, learning, elapsed }) => (
            <article>
              <small>{elapsed ? formatAge(elapsed) : 'Начало истории'}{medium && ' · ' + medium}</small>
              <h3>{form}</h3>
              <p>{step.title} · {record.choice}</p>
              <Show when={learning}><small>Обучение {record.intellect}/100</small></Show>
            </article>
          )}</For>
        </div>
      </Show>
    </dialog>
  </>;
}
