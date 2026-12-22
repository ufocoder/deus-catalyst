import EvolutionTrail from './EvolutionTrail';
import { msg } from '../locales/index.ts';
import { Show, createSignal, useContext } from 'solid-js';
import { Portal } from 'solid-js/web';
import { MobileDetailsSlot } from './GamePanels';
import type { Game } from '../game/createGame';
import { formatAge } from '../presentation';
import { creatureText } from './sceneText';

export default function Lineage({ game }: { game: Game }) {
  const [open, setOpen] = createSignal(false);
  const slot = useContext(MobileDetailsSlot);
  let dialog!: HTMLDialogElement;
  const HistoryButton = () => (
    <button class="scene-details-button" aria-haspopup="dialog"
      onClick={() => { setOpen(true); dialog.showModal(); }}>{msg.actions.history}</button>
  );
  return <>
    <Show when={slot?.('lineage')} keyed fallback={<div class="lineage-action"><HistoryButton /></div>}>
      {target => <Portal mount={target}><HistoryButton /></Portal>}
    </Show>
    <dialog class="lineage" ref={dialog} aria-labelledby="lineage-title" onClose={() => setOpen(false)}>
      <Show when={open()}>
        <header>
          <h2 id="lineage-title" tabIndex={-1} autofocus>{msg.actions.history}</h2>
          <button aria-label={msg.lineageView.close} onClick={() => dialog.close()}>×</button>
        </header>
        <div class="lineage-entries">
          <p>{creatureText(game.origin(), game.biology(), game.screen() === 'game' ? game.current().stage : undefined)}</p>
          <p>{msg.lineageView.elapsed} {formatAge(game.age() - game.lineage()[0].age)}</p>
          <EvolutionTrail game={game} />
        </div>
      </Show>
    </dialog>
  </>;
}
