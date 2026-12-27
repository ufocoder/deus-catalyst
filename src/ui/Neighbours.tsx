import { msg } from '../locales/index.ts';
import { For, Show, createMemo, createSignal, useContext } from 'solid-js';
import { Portal } from 'solid-js/web';
import { MobileDetailsSlot } from './GamePanels';
import { contactZone, neighbours, neighbourStage, neighbourFate, neighbourProgress } from '../game/neighbours';
import type { Mind } from '../game/mind';
import type { Affinity } from '../game/types';
import type { Game } from '../game/createGame';
import Specimen from '../Specimen';

export default function Neighbours(p: { game: Game; stage: number; mind?: Mind; contact?: number }) {
  const [open, setOpen] = createSignal(false);
  const fate = createMemo(() => p.game.biology()[44] === undefined || !p.game.neighbours().known.has('weavers')
    ? undefined : neighbourFate(p.game.origin(), p.game.biology()));
  const species = createMemo(() => {
    const home = p.game.origin(), player = p.game.biology();
    return neighbours(home, player, p.mind?.guide ?? p.game.neighbours().guide).filter(other =>
      p.game.rediscovery() ? other.id === p.game.past()?.other : other.id !== fate()?.lost).map(other => ({
      id: other.id, name: other.name, ...neighbourStage(home, other.path, player),
    }));
  });
  function note(id: keyof Affinity, biology: readonly number[]) {
    const found = p.game.rediscovery();
    if (found && id === p.game.past()?.other) return (found.choice === 0 ? msg.rare.refound.first : msg.rare.refound.second).note;
    if (p.mind) return neighbourProgress(p.mind, id, p.game.community()?.choices,
      p.game.foundation(), p.game.city()?.society, p.game.fate()?.choices.length);
    const trust = (p.game.mind() ?? p.game.neighbours())[id] ?? 0;
    if (id !== 'guides' && fate()?.pioneer === id && p.contact === undefined) return msg.neighbourEvents.pioneer[id];
    const notes = id === 'guides' ? msg.guides[p.game.neighbours().guide!] : msg.neighboursView[id];
    if (trust < 0) return notes.hostile;
    if (trust >= 8) return notes.allied;
    if (trust > 0) return notes.neutral;
    if (id === 'guides') return notes.young;
    const zone = msg.contactHabitat[contactZone(p.game.origin(), biology)];
    return id === 'singers' ? zone.calls : zone.nets;
  }
  const slot = useContext(MobileDetailsSlot);
  let dialog!: HTMLDialogElement;
  const SpeciesList = () => (
    <For each={species()}>{(other, i) =>
      <Show when={p.contact === undefined
        ? p.mind || !p.game.current().chapter || p.game.neighbours().known.has(other.id)
        : p.contact === i()}>
        <div class="neighbour">
          <Specimen home={p.game.origin()} chemistry={p.game.decisions()}
            biology={other.biology} stage={p.stage}
            kind="creature" solitary={other.biology[17] !== 0} portrait phase={0} intellect={0} title={other.title} />
          <p><strong><Show when={p.game.surface().settlements.find(site => site.id === other.id)}>{site =>
            <span class="neighbour-mark" style={{ color: site().color }} title={msg.colonies[site().stage]}>◆ </span>
          }</Show>{other.name} · {other.title}</strong><br/>{note(other.id, other.biology)}</p>
        </div>
      </Show>
    }</For>
  );
  const contact = () => p.contact === undefined ? undefined : species()[p.contact];
  const SpeciesButton = () => (
    <button class="scene-details-button species-action" aria-haspopup="dialog" onClick={() => {
      setOpen(true);
      dialog.showModal();
    }}>{contact() ? msg.neighboursView.known + ' · ' + contact()!.name : msg.actions.neighbours}</button>
  );

  return (
    <Show when={p.contact === undefined || slot?.()} fallback={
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
            <h2 id="species-title" tabIndex={-1} autofocus>{contact() ? msg.neighboursView.known : msg.neighboursView.discovered}</h2>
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
