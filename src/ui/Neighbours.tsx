import { msg } from '../locales/index.ts';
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
      if (trust < 0) return msg.neighboursView.singers.hostile;
      if (trust > 0) return msg.neighboursView.singers.neutral;
      return p.stage >= 7 && !isolated(p.game.origin())
        ? msg.neighboursView.singers.allied
        : msg.neighboursView.singers.young;
    }
    if (trust < 0) return msg.neighboursView.weavers.hostile;
    if (trust > 0) return msg.neighboursView.weavers.neutral;
    return p.stage >= 7 && !isolated(p.game.origin())
      ? msg.neighboursView.weavers.allied
      : msg.neighboursView.weavers.young;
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
    }}>{msg.actions.neighbours}</button>
  );

  return (
    <Show when={p.contact === undefined} fallback={
      <details class="neighbours" open onToggle={e => setOpen(e.currentTarget.open)}>
        <summary>{msg.neighboursView.known}</summary>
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
            <h2 id="species-title" tabIndex={-1} autofocus>{msg.neighboursView.discovered}</h2>
            <button aria-label={msg.neighboursView.close} onClick={() => dialog.close()}>×</button>
          </header>
          <div class="journal-content">
            <Show when={open()}><SpeciesList /></Show>
          </div>
        </div>
      </dialog>
    </Show>
  );
}
