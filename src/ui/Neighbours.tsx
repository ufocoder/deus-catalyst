import { For, Show, createMemo, createSignal } from 'solid-js';
import { neighbours, isolated } from '../game/neighbours';
import type { Game } from '../game/createGame';
import Specimen from '../Specimen';

export default function Neighbours(p: { game: Game; stage: number; contact?: number }) {
  const [open, setOpen] = createSignal(false);
  const species = createMemo(() => neighbours(p.game.origin(), p.game.biology()));
  const notes = () => p.stage < 4
    ? ['Колонии дрожат в такт друг другу.', 'Отростки соседних колоний сплетаются.']
    : p.stage < 7
    ? ['Стая узнаёт своих по коротким трелям.', 'Гибкие нити задерживают частицы пищи.']
    : isolated(p.game.origin())
    ? ['Каждое поколение повторяет один и тот же врождённый зов.', 'Одиночки плетут ловушки по врождённому образцу.']
    : ['Молодые перенимают мелодии старших и узнают по ним дорогу.', 'Семьи вместе плетут сети и обучают этому детёнышей.'];
  return (
    <details class="biology-goal neighbours" open={p.contact !== undefined}
      onToggle={e => setOpen(e.currentTarget.open)}>
      <summary>{p.contact !== undefined ? 'Первая встреча' : 'Другие виды планеты'}</summary>
      <Show when={open()}>
        <For each={species()}>{(other, i) =>
          <Show when={p.contact === undefined || p.contact === i()}>
            <div class="neighbour">
              <Specimen home={p.game.origin()} chemistry={p.game.decisions()}
                biology={other.path.slice(0, p.game.biology().length)} stage={p.stage}
                kind="creature" solitary phase={0} intellect={0} title={other.shape} />
              <p><strong>{p.contact === undefined ? other.shape : other.name + ' · ' + other.shape}</strong><br/>{notes()[i()]}</p>
            </div>
          </Show>
        }</For>
      </Show>
    </details>
  );
}
