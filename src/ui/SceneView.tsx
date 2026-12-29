import { ScienceText } from './Glossary';
import { msg, formatText } from '../locales/index.ts';
import { Portal } from 'solid-js/web';
import { MobileDetailsSlot } from './GamePanels';
import { decisionText } from '../game/observation';
import type { CellProfile } from '../game/cellProfile';
import type { Report } from '../game/turnReport';
import { orbitalClimate } from '../game/orbitalClimate';
import { climateWithTides, tideLabel } from '../game/satellites';
import { planetNames } from '../game/indicators';
import { creatureForm, creatureHabitat, speciesName } from '../morphology';
import Lineage from './Lineage';
import { swipe } from './swipe';
import type { Game } from '../game/createGame';
import { createMemo, createSignal, onCleanup, For, Match, Show, Switch, useContext, type JSX } from 'solid-js';
import { remainingTime } from '../game/stars';
import { formatAge } from '../presentation';
import { systemNotes, type System } from '../world';

function starLifetime(world: System) {
  const left = world.remaining;
  return left >= 10000 && !world.late ? formatText(msg.sceneView.billions, { count: Math.round(left / 1000) }) : remainingTime(left);
}

export function SceneView(props: {
  game: Game;
  caption?: readonly string[];
  cell?: CellProfile;
  creature?: boolean;
  stage?: number;
  planet: boolean;
  system: boolean;
  emergency?: boolean;
  children: JSX.Element;
}) {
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
      <Switch>
        <Match when={props.system || props.planet}>
          <div class="scene-time scene-caption">
            <Show when={props.system} fallback={
              <div class="planet-caption">
                <div><b>{props.game.names().planet}</b> · {planetNames[props.game.planet().kind]}</div>
                <span><span class="planet-age-label">{msg.sceneView.age} </span>{formatAge(age())} · {formatText(msg.sceneView.moonCount, { count: props.game.planet().moons.length || msg.sceneView.none })}</span>
              </div>
            }>
              <span classList={{ urgent: props.game.planet().late }}>
                {props.game.planet().late ? msg.sceneView.late : msg.sceneView.remaining}
                {' '}<b>{starLifetime(props.game.planet())}</b>
              </span>
            </Show>
          </div>
        </Match>
        <Match when={caption()?.length}>
          <div class="scene-facts scene-caption">
            <For each={caption()?.filter(Boolean)}>{(fact, index) =>
              <span><Show when={index() > 0}><span class="caption-separator" aria-hidden="true">·</span></Show>{fact}</span>
            }</For>
          </div>
        </Match>
      </Switch>
      <div ref={panel} {...gestures} class="viewport" classList={{ system: props.system, emergency: props.emergency }}>
        {props.children}
      </div>
      <Show when={props.creature && props.game.lineage().length}>
        <Lineage game={props.game} />
      </Show>
    </>
  );
}

const habitats = { water: msg.sceneView.water, land: msg.sceneView.land, air: msg.sceneView.air };

function creatureFacts(game: Game, stage?: number) {
  const home = game.origin(), choices = game.biology();
  return [game.names().species + ' · ' + speciesName(creatureForm(home, choices)), habitats[creatureHabitat(home, choices, stage)]];
}

type Details = {
  life: ReturnType<Game['surface']>;
  cell?: CellProfile;
  facts?: readonly string[];
  mobileStory?: string;
  sceneStory?: string;
  infoTitle?: string;
  cellInfo?: string;
  world: System;
  planet: boolean;
  system: boolean;
  chemistry: number[];
  children: JSX.Element;
  mode: string;
  turn?: Report;
  tidalEvent?: boolean;
  event?: { title: string; story: string; danger?: boolean };
};

export function SceneDetails(props: Details) {
  const count = (kind: System['kind']) => props.world.bodies.filter(b => b.kind === kind).length;
  const orbit = () => props.world.bodies.filter(b => b.slot < props.world.home).length + 1;
  let dialog!: HTMLDialogElement;
  const slot = useContext(MobileDetailsSlot);
  const [infoLines, setInfoLines] = createSignal(0);
  const mobileInfo = () => !!slot?.() && !props.event && !props.system && !props.planet &&
    !!props.infoTitle;
  const infoDialog = () => {
    const city = props.mode === msg.tabs.communities || props.mode === msg.tabs.cities;
    const hasReport = props.turn?.mode === props.mode && decisionText(props.turn);
    return mobileInfo() && infoLines() > (city && props.sceneStory && hasReport ? 2 : 3);
  };
  function measureInfo(text: HTMLParagraphElement) {
    // Keep measuring at the same width when the text moves into the dialog.
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width) setInfoLines(Math.round(entry.contentRect.height / parseFloat(getComputedStyle(text).lineHeight)));
    });
    observer.observe(text);
    onCleanup(() => observer.disconnect());
  }
  const title = () => infoDialog() ? props.infoTitle : props.cell ? msg.sceneView.aboutCell : props.planet ? msg.sceneView.aboutPlanet : msg.sceneView.aboutSystem;
  const inlineDescription = () => !mobileInfo() && (!props.sceneStory || (!!props.infoTitle && !slot?.()));
  const DetailsButton = () => (
    <button class="scene-details-button" aria-haspopup="dialog" onClick={() => dialog.showModal()}>
      {title()}
    </button>
  );
  const names = { rocky: msg.sceneView.rocky, giant: msg.sceneView.gas, icy: msg.sceneView.ice };
  const facts = createMemo(() => {
    const w = props.world;
    if (props.system) return [formatText(msg.sceneView.star, { name: w.star.name }), formatText(msg.sceneView.planetCount, { count: (w.bodies.length + 1) })];
    if (props.planet) return [planetNames[w.kind], formatText(msg.sceneView.moonCount, { count: (w.moons.length || msg.sceneView.none) })];
    return props.cell?.caption ?? props.facts ?? [];
  });
  const starText = () => {
    const w = props.world;
    const flares = [msg.sceneView.flares.rare, msg.sceneView.flares.occasional, msg.sceneView.flares.frequent];
    return msg.sceneView.stars[w.star.type] + ' ' + flares[w.flares];
  };
  const livingWorld = () => {
    const l = props.life, text = msg.planetLife;
    if (!l.life) return;
    if (l.scarred) return text.scars;
    const surface = props.world.kind === 'giant' ? text.air : l.vegetation ? text.land
      : l.photosynthesis ? text.light : text.first;
    const light = l.lights >= .3 ? text.cities : l.lights ? text.settlements : '';
    return <>
      {[light || surface, l.smog && text.smog, l.orbit && text.orbit].filter(Boolean).join(' ')}
      <For each={l.settlements}>{site =>
        <span class="settlement-key"><span style={{color: site.color}} aria-hidden="true">◆</span> {site.name} · {msg.colonies[site.stage]}</span>
      }</For>
    </>;
  };
  const planetText = () => {
    const w = props.world;
    const geology = w.kind === 'giant'
      ? msg.sceneView.clouds
      : w.kind === 'icy'
        ? msg.sceneView.frozen
        : [msg.sceneView.dormant,
           msg.sceneView.vents,
           msg.sceneView.eruptions][w.volcanism];
    const climate = orbitalClimate(w, props.chemistry);
    const firstFrost = w.kind === 'rocky' && props.chemistry.length === 2 && climate.risk === 'freeze';
    return (firstFrost ? msg.sceneView.firstFrost : geology) + ' ' + climateWithTides(w, climate, props.tidalEvent);
  };
  const Facts = () => (
    <div class="scene-facts">
      <For each={facts()}>{fact => <span>{fact}</span>}</For>
    </div>
  );

  const Description = () => (
    <>
      <Show when={props.cellInfo}>{info =>
        <p class="scene-description">{info()}</p>
      }</Show>
      <Show when={props.cell}>{profile =>
        <dl class="scene-attributes cell-attributes" aria-label={msg.sceneView.attributes}>
          <For each={profile().attributes}>{([label, value]) =>
            <div><dt>{label}</dt><dd>{value}</dd></div>
          }</For>
        </dl>
      }</Show>
      <Show when={props.system}>
        <p class="scene-description">{starText()}</p>
        <For each={props.world.events.filter(news => news !== props.world.planetLoss?.text)}>
          {news => <p class="scene-description">{news}</p>}
        </For>
        <section class="scene-info" aria-label={msg.sceneView.system}>
          <div class="system-key">
            <p><b>{msg.sceneView.class} {props.world.star.type}</b><span>{msg.sceneView.orbit} {orbit()}</span></p>
            <For each={['rocky', 'giant', 'icy'] as const}>
              {kind => <Show when={count(kind)}>
                <p class={kind}><b>{names[kind]} × {count(kind)}</b><span>{systemNotes(props.world)[kind]}</span></p>
              </Show>}
            </For>
          </div>
        </section>
      </Show>
      <Show when={props.planet}>
        <PlanetInfo />
        <dl class="scene-attributes">
          <div><dt>{msg.sceneView.waterLabel}</dt><dd>{[msg.sceneView.waterLow, msg.sceneView.waterMedium, msg.sceneView.waterHigh][props.world.water]}</dd></div>
          <div><dt>{msg.sceneView.gravity}</dt><dd>{props.world.gravity < 6 ? msg.sceneView.gravityLow : props.world.gravity >= 10 ? msg.sceneView.gravityHigh : msg.sceneView.gravityMedium}</dd></div>
          <div><dt>{msg.sceneView.light}</dt><dd>{[msg.sceneView.lightLow, msg.sceneView.lightMedium, msg.sceneView.lightHigh][props.world.sunlight]}</dd></div>
          <div><dt>{msg.sceneView.tides}</dt><dd>{tideLabel(props.world.tide)}</dd></div>
        </dl>
      </Show>
    </>
  );

  const PlanetInfo = () => <>
    <Show when={livingWorld()}>{text => <p class="scene-description">{text()}</p>}</Show>
    <p class="scene-description">{planetText()}</p>
  </>;

  return (
    <>
      <Show when={props.event}>{event =>
        <div class="scene-event" classList={{ threat: event().danger !== false }} role="status">
          <strong><Show when={event().danger !== false}>⚠ </Show>{event().title}</strong>
          <p><ScienceText text={event().story} /></p>
        </div>
      }</Show>
      <Show when={!props.event}>
        <Show when={props.sceneStory}>{story =>
          <p class="scene-description current-story"><ScienceText text={story()} /></p>
        }</Show>
        <Show when={props.planet || props.system} fallback={<>
          <Show when={!props.cell && facts().length}><Facts /></Show>
          <Show when={inlineDescription()}>
            <p class="scene-description" classList={{ "prompt-story": !!props.mobileStory }}>
              <Show when={slot?.() && props.mobileStory} fallback={props.children}>
                {story => <ScienceText text={story()} />}
              </Show>
            </p>
          </Show>
        </>}>
          <Show when={slot?.()} fallback={<Show when={props.system}><Facts /></Show>}>
            <Show when={!props.sceneStory}>
              <p class="scene-description">{props.system ? starText() : livingWorld() ?? planetText()}</p>
            </Show>
          </Show>
        </Show>
        <Show when={props.turn?.mode === props.mode && decisionText(props.turn)}>{text =>
          <p class="scene-decision" role="status">
            <strong>{msg.sceneView.previousTurn}</strong><span><ScienceText text={text()} /></span>
          </p>
        }</Show>
        <Show when={mobileInfo()}>
          <div class="scene-extra" aria-hidden={infoDialog()} classList={{ measured: infoDialog() }}>
            <p class="scene-description" ref={measureInfo}>{props.children}</p>
          </div>
        </Show>
      </Show>
      <Show when={props.planet || props.system || props.cell || infoDialog()}>
        <Show when={props.cell || slot?.()} fallback={<Description />}>
          <Show when={slot?.()} keyed fallback={<DetailsButton />}>
            {target => <Portal mount={target}><DetailsButton /></Portal>}
          </Show>
          <dialog ref={dialog} class="final-log scene-dialog" aria-labelledby="scene-title"
            onClick={event => { if (event.target === dialog) dialog.close(); }}>
            <div>
              <header>
                <h2 id="scene-title" tabIndex={-1} autofocus>{title()}</h2>
                <button aria-label={msg.sceneView.close} onClick={() => dialog.close()}>×</button>
              </header>
              <div class="journal-content">
                <Show when={infoDialog()} fallback={<><Facts /><Description /></>}>
                  <p class="scene-description">{props.children}</p>
                </Show>
              </div>
            </div>
          </dialog>
        </Show>
      </Show>
    </>
  );
}
