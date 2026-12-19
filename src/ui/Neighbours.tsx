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
      id: other.id, name: other.name, ...neighbourStage(home, other.path, player),
    }));
  });
  function note(id: 'singers' | 'weavers') {
    const trust = p.game.neighbours()[id];
    if (id === 'singers') {
      if (trust < 0) return 'При приближении твоего вида трели обрываются. Стая уходит в укрытие.';
      if (trust > 0) return 'Певцы замедляют ход и ждут, пока твои существа догонят стаю.';
      return p.stage >= 7 && !isolated(p.game.origin())
        ? 'Молодые перенимают мелодии старших и узнают по ним дорогу.'
        : 'Стая узнаёт своих по коротким трелям.';
    }
    if (trust < 0) return 'Заметив твоих существ, ткачи сворачивают сети и уносят улов.';
    if (trust > 0) return 'Ткачи спокойно чинят сети рядом с твоими существами.';
    return p.stage >= 7 && !isolated(p.game.origin())
      ? 'Семьи вместе плетут сети и обучают этому детёнышей.'
      : 'Гибкие нити задерживают частицы пищи.';
  }
  const slot = useContext(MobileDetailsSlot);
  let dialog!: HTMLDialogElement;
  const SpeciesList = () => (
    <For each={species()}>{(other, i) =>
      <Show when={p.contact === undefined
        ? !p.game.current().chapter || p.game.neighbours().known.has(other.id)
        : p.contact === i()}>
        <div class="neighbour">
          <Specimen home={p.game.origin()} chemistry={p.game.decisions()}
            biology={other.biology} stage={p.stage}
            kind="creature" solitary portrait phase={0} intellect={0} title={other.title} />
          <p><strong>{other.name} · {other.title}</strong><br/>{note(other.id)}</p>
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
        <summary>Знакомый вид</summary>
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
            <h2 id="species-title" tabIndex={-1} autofocus>Открытые виды</h2>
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
