import { For, Show, createMemo, createSignal, useContext } from 'solid-js';
import { Portal } from 'solid-js/web';
import { MobileDetailsSlot } from './GamePanels';
import { neighbours, neighbourStage, isolated } from '../game/neighbours';
import type { Game } from '../game/createGame';
import Specimen from '../Specimen';

export default function Neighbours(p: { game: Game; stage: number; contact?: number }) {
  const [open, setOpen] = createSignal(false);
  const species = createMemo(() => {
    const home = p.game.origin(), player = p.game.biology();
    return neighbours(home, player).map(other => ({
      name: other.name, ...neighbourStage(home, other.path, player),
    }));
  });
  const notes = () => p.stage < 4
    ? ['Колонии дрожат в такт друг другу.', 'Отростки соседних колоний сплетаются.']
    : p.stage < 7
    ? ['Стая узнаёт своих по коротким трелям.', 'Гибкие нити задерживают частицы пищи.']
    : isolated(p.game.origin())
    ? ['Каждое поколение повторяет один и тот же врождённый зов.', 'Одиночки плетут ловушки по врождённому образцу.']
    : ['Молодые перенимают мелодии старших и узнают по ним дорогу.', 'Семьи вместе плетут сети и обучают этому детёнышей.'];
  const slot = useContext(MobileDetailsSlot);
  let dialog!: HTMLDialogElement;
  const SpeciesList = () => (
    <For each={species()}>{(other, i) =>
      <Show when={p.contact === undefined || p.contact === i()}>
        <div class="neighbour">
          <Specimen home={p.game.origin()} chemistry={p.game.decisions()}
            biology={other.biology} stage={p.stage}
            kind="creature" solitary portrait phase={0} intellect={0} title={other.title} />
          <p><strong>{p.contact !== undefined && other.name + ' · '}{other.title}</strong><br/>{notes()[i()]}</p>
        </div>
      </Show>
    }</For>
  );
  const SpeciesButton = () => (
    <button class="scene-details-button" aria-haspopup="dialog" onClick={() => {
      setOpen(true);
      dialog.showModal();
    }}>Показать другие виды</button>
  );

  return (
    <Show when={p.contact === undefined} fallback={
      <details class="neighbours" open onToggle={e => setOpen(e.currentTarget.open)}>
        <summary>Первая встреча</summary>
        <Show when={open()}><SpeciesList /></Show>
      </details>
    }>
      <Show when={slot?.()} keyed fallback={<SpeciesButton />}>
        {target => <Portal mount={target}><SpeciesButton /></Portal>}
      </Show>
      <dialog ref={dialog} class="final-log scene-dialog species-dialog" aria-labelledby="species-title"
        onClose={() => setOpen(false)}
        onClick={event => { if (event.target === dialog) dialog.close(); }}>
        <div>
          <header>
            <h2 id="species-title" tabIndex={-1} autofocus>Преобладающие виды на планете</h2>
            <button aria-label="Закрыть список видов" onClick={() => dialog.close()}>×</button>
          </header>
          <div class="journal-content">
            <Show when={open()}><SpeciesList /></Show>
          </div>
        </div>
      </dialog>
    </Show>
  );
}
