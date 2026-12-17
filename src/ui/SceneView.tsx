import { Portal } from 'solid-js/web';
import { MobileDetailsSlot } from './GamePanels';
import { decisionText } from '../game/observation';
import type { CellProfile } from '../game/cellProfile';
import type { Report } from '../game/progress';
import { orbitalClimate } from '../game/orbitalClimate';
import { climateWithTides, tideLabel } from '../game/satellites';
import { planetNames } from '../game/indicators';
import { creatureForm, creatureHabitat, speciesName } from '../morphology';
import Lineage from './Lineage';
import { swipe } from './swipe';
import type { Game } from '../game/createGame';
import { createMemo, For, Show, useContext, type JSX } from 'solid-js';
import { remainingTime } from '../game/stars';
import { formatAge } from '../presentation';
import { systemNotes, type System } from '../world';

function starLifetime(world: System) {
  const left = world.remaining;
  return left >= 10000 && !world.late ? 'около ' + Math.round(left / 1000) + ' млрд лет' : remainingTime(left);
}

export function SceneView(props: { game: Game; caption?: readonly string[]; cell?: CellProfile; creature?: boolean; stage?: number; planet: boolean; system: boolean; emergency?: boolean; children: JSX.Element }) {
  const caption = () => props.creature ? creatureFacts(props.game, props.stage) : props.cell?.caption ?? props.caption;
  const age = () => props.game.screen() === 'game' ? props.game.shownAge() : props.game.age();
  let panel!: HTMLDivElement;
  const gestures = swipe(direction => {
    if (document.querySelector('dialog[open]')) return;
    const tabs = Array.from(panel.closest('.world-panel')!.querySelectorAll<HTMLButtonElement>('.view-switch button:not(:disabled)'));
    const index = tabs.findIndex(tab => tab.getAttribute('aria-pressed') === 'true');
    tabs[(index + direction + tabs.length) % tabs.length]?.click();
  });
  return (
    <>
      <Show when={props.system || props.planet}>
        <div class="scene-time scene-caption">
          <Show when={props.system} fallback={<>Возраст планеты · <b>{formatAge(age())}</b></>}>
            <span classList={{ urgent: props.game.planet().late }}>Звезда просуществует ещё <b>{starLifetime(props.game.planet())}</b></span>
          </Show>
        </div>
      </Show>
      <Show when={caption()?.length}>
        <div class="scene-facts scene-caption">
          <For each={caption()}>{(fact, index) => <>
            <Show when={(props.creature || props.cell) && index() > 0}><span aria-hidden="true">·</span></Show>
            <span>{fact}</span>
          </>}</For>
        </div>
      </Show>
      <div ref={panel} {...gestures} class="viewport" classList={{ system: props.system, emergency: props.emergency }}>
        {props.children}
      </div>
      <Show when={props.creature && props.game.lineage().length}>
        <Lineage game={props.game} />
      </Show>
    </>
  );
}

const habitats = { water: 'Водная среда', land: 'Наземная среда', air: 'Воздушная среда' };

function creatureFacts(game: Game, stage?: number) {
  const home = game.origin(), choices = game.biology();
  return [speciesName(creatureForm(home, choices)), habitats[creatureHabitat(home, choices, stage)]];
}

export function SceneScores(props: { labels: string[]; values: number[] }) {
  return (
    <span class="scene-note scene-scores">
      <For each={props.labels}>{(label, i) => <span>{label} · {props.values[i()]}/100</span>}</For>
    </span>
  );
}

type Details = {
  cell?: CellProfile;
  facts?: readonly string[];
  world: System;
  planet: boolean;
  system: boolean;
  chemistry: number[];
  children: JSX.Element;
  news?: string;
  mode: string;
  turn?: Report;
  tidalEvent?: boolean;
  threat?: string;
  detail?: string;
};

export function SceneDetails(props: Details) {
  const count = (kind: System['kind']) => props.world.bodies.filter(b => b.kind === kind).length;
  const orbit = () => props.world.bodies.filter(b => b.slot < props.world.home).length + 1;
  let dialog!: HTMLDialogElement;
  const title = () => props.cell ? 'О клетке' : props.planet ? 'О планете' : 'О системе';
  const slot = useContext(MobileDetailsSlot);
  const DetailsButton = () => (
    <button class="scene-details-button" aria-haspopup="dialog" onClick={() => dialog.showModal()}>
      {title()}
    </button>
  );
  const alert = () => [
    props.system && props.world.late && 'Звезда всё сильнее нагревает планету.',
    props.news,
  ].filter(Boolean).join(' ');
  const names = { rocky: 'Каменистые', giant: 'Газовые', icy: 'Ледяные' };
  const facts = createMemo(() => {
    const w = props.world;
    if (props.system) return [w.star.name + ' звезда', 'Планет: ' + (w.bodies.length + 1)];
    if (props.planet) return [planetNames[w.kind], 'Спутники: ' + (w.moons.length || 'нет')];
    return props.cell?.caption ?? props.facts ?? [];
  });
  const planetText = () => {
    const w = props.world;
    const geology = w.kind === 'giant'
      ? 'В глубине облаков растут давление и температура.'
      : w.kind === 'icy'
        ? 'Лёд задерживает свет и сохраняет тепло.'
        : ['Редкие извержения пополняют запас минералов.',
           'Горячая вода растворяет минералы в трещинах коры.',
           'Извержения обогащают атмосферу газами.'][w.volcanism];
    const climate = orbitalClimate(w, props.chemistry);
    return geology + ' ' + climateWithTides(w, climate, props.tidalEvent);
  };
  const Facts = () => (
    <div class="scene-facts">
      <For each={facts()}>{fact => <span>{fact}</span>}</For>
    </div>
  );

  const Description = () => (
    <>
      <Show when={props.cell}>{profile =>
        <dl class="scene-attributes cell-attributes" aria-label="Характеристики клетки">
          <For each={profile().attributes}>{([label, value]) =>
            <div><dt>{label}</dt><dd>{value}</dd></div>
          }</For>
        </dl>
      }</Show>
      <Show when={props.system}>
        <p class="scene-description">
          {{ M: 'Красная звезда слабо греет планеты.', K: 'Звезда долго светит ровно.',
             G: 'На средних орбитах вода дольше остаётся жидкой.', A: 'На мелководье ультрафиолет разрушает органику.',
             B: 'Звезда быстро расходует топливо.', O: 'Скоро звезда вспыхнет сверхновой.' }[props.world.star.type]}
          {' '}{['Вспышки редки.', 'Иногда случаются вспышки.', 'Частые вспышки опасны для органики.'][props.world.flares]}
        </p>
        <section class="scene-info" aria-label="Состав системы">
          <div class="system-key">
            <p><b>Класс {props.world.star.type}</b><span>Наша орбита · {orbit()}</span></p>
            <For each={['rocky', 'giant', 'icy'] as const}>
              {kind => <Show when={count(kind)}>
                <p class={kind}><b>{names[kind]} × {count(kind)}</b><span>{systemNotes(props.world)[kind]}</span></p>
              </Show>}
            </For>
          </div>
        </section>
      </Show>
      <Show when={props.planet}>
        <p class="scene-description">{planetText()}</p>
        <dl class="scene-attributes">
          <div><dt>Запас воды</dt><dd>{['Малый', 'Средний', 'Большой'][props.world.water]}</dd></div>
          <div><dt>Притяжение</dt><dd>{props.world.gravity < 6 ? 'Слабое' : props.world.gravity >= 10 ? 'Сильное' : 'Умеренное'}</dd></div>
          <div><dt>Свет звезды</dt><dd>{['Слабый', 'Умеренный', 'Яркий'][props.world.sunlight]}</dd></div>
          <div><dt>Приливы от спутников</dt><dd>{tideLabel(props.world.tide)}</dd></div>
        </dl>
      </Show>
    </>
  );

  return (
    <>
      <Show when={props.threat}>
        <div class="threat" role="alert">
          <strong>⚠ {props.threat}</strong>
          <Show when={props.detail}>{text => <span> · {text()}</span>}</Show>
        </div>
      </Show>
      <Show when={props.planet || props.system} fallback={<>
        <Show when={!props.cell && facts().length}><Facts /></Show>
        <p class="scene-description">{props.children}</p>
      </>}>
        <Show when={!slot?.()}><Facts /></Show>
      </Show>
      <Show when={props.turn?.mode === props.mode && decisionText(props.turn)}>{text =>
        <p class="scene-decision" role="status">{text()}</p>
      }</Show>
      <Show when={!props.threat && alert()}>
        <p class="scene-alert" classList={{ advisory: !props.world.late }} role="status">{alert()}</p>
      </Show>
      <Show when={props.planet || props.system || props.cell}>
        <Show when={slot?.()} keyed fallback={<Description />}>
          {target => <>
            <Portal mount={target}><DetailsButton /></Portal>
            <dialog ref={dialog} class="final-log scene-dialog" aria-labelledby="scene-title"
              onClick={event => { if (event.target === dialog) dialog.close(); }}>
              <div>
                <header>
                  <h2 id="scene-title" tabIndex={-1} autofocus>{title()}</h2>
                  <button aria-label="Закрыть описание" onClick={() => dialog.close()}>×</button>
                </header>
                <div class="journal-content">
                  <Facts />
                  <Description />
                </div>
              </div>
            </dialog>
          </>}
        </Show>
      </Show>
    </>
  );
}
