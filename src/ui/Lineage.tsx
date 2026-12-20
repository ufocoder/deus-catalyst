import { msg } from '../locales/index.ts';
import { biologyStatsAt } from '../game/indicators';
import { movementStep } from '../scenarios/movement';
import { For, Show, createSignal, useContext } from 'solid-js';
import { Portal } from 'solid-js/web';
import { MobileDetailsSlot } from './GamePanels';
import type { Game } from '../game/createGame';
import { anatomyPath, bodyTurn, colonyTurn } from '../scenarios/evolution';
import { creatureForm, creatureHabitat, speciesName } from '../morphology';
import { formatAge } from '../presentation';
import { creatureText } from './sceneText';

export default function Lineage({ game }: { game: Game }) {
  const [open, setOpen] = createSignal(false);
  const slot = useContext(MobileDetailsSlot);
  let dialog!: HTMLDialogElement;
  const habitat = { water: msg.lineageView.water, land: msg.lineageView.land, air: msg.lineageView.air };
  const route = game.biologyRoute();
  const split = route[0].chapter === 2;
  const traitsAt = (end: number) => {
    const choices = game.biologyChoices().slice(0, end);
    return split ? anatomyPath(choices) : choices;
  };
  const milestones = () => game.lineage().flatMap((record, i, all) => {
    const step = movementStep(route[i], game.origin(), traitsAt(i));
    const firstBody = split ? bodyTurn : 3;
    const milestone = split ? step.period !== route[i - 1]?.period : step.phase === 0;
    if (i !== all.length - 1 && i !== firstBody && !(step.stage === 6 && step.phase === 1) && (step.era || !milestone)) return [];
    const path = traitsAt(i + 1);
    const form = i >= firstBody ? speciesName(creatureForm(game.origin(), path))
      : split && i < colonyTurn ? msg.lineageView.cell : msg.lineageView.colony;
    const medium = i < firstBody ? '' : habitat[creatureHabitat(game.origin(), path, step.stage)];
    const learning = biologyStatsAt(route, i).some(stat => stat.id === 'intellect');
    return [{ record, step, form, medium, learning, elapsed: record.age - all[0].age }];
  });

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
          <For each={milestones()}>{({ step, record, form, medium, learning, elapsed }) => (
            <article>
              <small>{elapsed ? formatAge(elapsed) : msg.lineageView.start}{medium && ' · ' + medium}</small>
              <h3>{form}</h3>
              <p>{step.title} · {record.choice}</p>
              <Show when={learning}><small>{msg.lineageView.learning} {record.intellect}/100</small></Show>
            </article>
          )}</For>
        </div>
      </Show>
    </dialog>
  </>;
}
