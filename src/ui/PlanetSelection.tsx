import { climate } from '../game/livingWorlds';
import { msg, formatText } from '../locales/index.ts';
import { swipe } from './swipe';
import { difficulty, difficultyBand } from '../game/lifeChance';
import StableText from './StableText';
import { systemAt, type System } from '../world';
import { worldNames } from '../game/names';
import { playEffect } from '../soundEffects';
import { pickerRadius, planetRadius } from '../render/planet';
import StarGuide, { SystemSummary } from './StarGuide';
import { selectionClimateHint } from '../game/orbitalClimate';
import type { Game } from '../game/createGame';
import Planet from '../Planet';
import { batch, createMemo, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import { planetNames } from '../game/indicators';
import PlanetProfile from './PlanetProfile';


function describe(world: System) {
  if (world.kind === 'giant')
    return msg.planetSelection.gas;
  if (world.kind === 'icy') return msg.planetSelection.ice;
  return [
    msg.planetSelection.dry,
    msg.planetSelection.cooling,
    msg.planetSelection.wet,
  ][world.water];
}

function climateDescription(world: System) {
  if (world.biosphere) return msg.biospheres[world.biosphere].description;
  if (world.inhabited) return msg.planetSelection.inhabited;
  if (world.star.type === 'O')
    return msg.planetSelection.waterLoss;
  return describe(world) + ' ' + selectionClimateHint(world);
}

export default function PlanetSelection({ game, onSearch }: { game: Game; onSearch: () => void }) {
  const {
    origin,
    planet,
    stats,
    candidates,
    selectOrbit,
    beginChemistry,
    selection,
    setSelection,
  } = game;
  const inhabited = () => candidates().find(body => body.inhabited);
  const forecast = () => origin().forecast;
  const chance = () => forecast().planets.get(origin().slot)!;
  // Measure only this system's alternatives, using the same width and font as
  // the active text. These previews do not run the simulation or consume RNG.
  const previews = createMemo(() => candidates().map(body => systemAt({ ...origin(), ...body }, 0)));
  const orbitLabel = (name: string, number: number) =>
    name + ' · ' + formatText(msg.planetSelection.orbit, { number });
  const badge = (w: System) => msg.living.climates[climate(w)];
  const title = (w: System) => w.inhabited
    ? w.biosphere ? msg.biospheres[w.biosphere].title : msg.planetSelection.earthlike
    : planetNames[w.kind];
  const rating = (w: System) => w.inhabited
    ? w.biosphere ? msg.biospheres[w.biosphere].hint : msg.planetSelection.chooseStage
    : difficulty(forecast().planets.get(w.slot)!);
  const move = (delta: number) => {
    const worlds = candidates();
    if (worlds.length < 2) return;
    playEffect('orbitSwitch');
    const index = worlds.findIndex((body) => body.slot === origin().slot);
    selectOrbit(worlds[(index + delta + worlds.length) % worlds.length].slot);
  };
  const gestures = swipe(move);
  const narrow = matchMedia('(max-width: 820px)');
  const [mobile, setMobile] = createSignal(narrow.matches);
  let profile: HTMLDialogElement | undefined;
  const updateLayout = () => {
    profile?.close();
    setMobile(narrow.matches);
  };
  narrow.addEventListener('change', updateLayout);
  onCleanup(() => narrow.removeEventListener('change', updateLayout));
  const FullProfile = () => (
    <div class="profile-more">
      <div class="picker-description">
        <For each={mobile() ? [planet()] : previews()}>{world =>
          <div aria-hidden={world.slot !== origin().slot ? 'true' : undefined}>
            <p>{climateDescription(world)} {msg.living.rule}</p>
          </div>}
        </For>
      </div>
      <PlanetProfile game={game} />
    </div>
  );
  let overview!: HTMLElement;
  let approach: Animation | undefined;
  onCleanup(() => approach?.cancel());

  function approachPlanet(slot: number) {
    if (overview.inert) return;
    const enter = () => {
      if (slot !== origin().slot) selectOrbit(slot);
      navigate('planet');
    };
    const target = overview.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
    const canvas = overview.querySelector('canvas');
    if (!target || !canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return enter();

    const dx = 50 - parseFloat(target.style.left);
    const dy = 50 - parseFloat(target.style.top);
    if (!Number.isFinite(dx + dy)) return enter();
    overview.inert = true;
    // Scale around the selected planet so zooming never pushes it away from the centre.
    canvas.style.transformOrigin = `${target.style.left} ${target.style.top}`;
    approach = canvas.animate([
      { transform: 'translate(0%, 0%) scale(1)', opacity: 1 },
      { opacity: 1, offset: .68 },
      { transform: `translate(${dx}%, ${dy}%) scale(7)`, opacity: 0 },
    ], { duration: 900, easing: 'cubic-bezier(.42, 0, .28, 1)', fill: 'forwards' });
    approach.onfinish = enter;
  }

  function enterEpisode() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return beginChemistry();
    const from = document.querySelector('.planet-carousel canvas')?.getBoundingClientRect();
    const world = planet();
    const relativeSize = pickerRadius(world, 160, 160) / planetRadius(world, 160, 160, true, 'origins');
    batch(beginChemistry);
    const art = document.querySelector('.mission-art');
    const to = art?.querySelector('canvas')?.getBoundingClientRect();
    if (!art || !from?.width || !from.height || !to?.width || !to.height) return;

    // Match the disc, not just the canvas, during the zoom into the episode.
    const scale = relativeSize * Math.min(from.width, from.height) / Math.min(to.width, to.height);
    const dx = from.left - to.left + (from.width - to.width) / 2;
    const dy = from.top - to.top + (from.height - to.height) / 2;
    art.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
      { transform: 'translate(0, 0) scale(1)' },
    ], { duration: 780, easing: 'cubic-bezier(.35, 0, .18, 1)' });
    art.nextElementSibling?.animate([
      { opacity: 0, transform: 'translateY(16px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { delay: 220, duration: 540, easing: 'ease-out', fill: 'backwards' });
  }

  function navigate(screen: 'planet' | 'system') {
    setSelection(screen);
    window.scrollTo(0, 0);
  }
  onMount(() => {
    function key(e: KeyboardEvent) {
      if (selection() !== 'planet' || profile?.open || game.panel() || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)
        return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        move(e.key === 'ArrowLeft' ? -1 : 1);
      }
    }
    window.addEventListener('keydown', key);
    onCleanup(() => window.removeEventListener('keydown', key));
  });
  return (
    <Show
      when={selection() === 'planet'}
      fallback={
        <section ref={overview} class="cosmos" aria-label={msg.planetSelection.system}>
          <StarGuide world={planet()} />
          <Planet
            world={planet()}
            decisions={[]}
            stats={stats()}
            star="overview"
            selectable={candidates()}
            onOrbit={approachPlanet}
          />
          <Show when={inhabited()} fallback={<SystemSummary world={origin()} average={forecast().average} />}>
            <div class="system-caption" role="status"><b>{msg.planetSelection.discovery}</b></div>
          </Show>
          <div class="cosmos-actions">
            <button class="primary-action secondary" onClick={onSearch}>{msg.planetSelection.reroll}</button>
            <button class="primary-action" onClick={() => approachPlanet(inhabited()?.slot ?? origin().slot)}>
              {inhabited() ? msg.planetSelection.visit : msg.planetSelection.accept}
            </button>
          </div>
        </section>
      }
    >
      <section class="planet-picker" aria-label={msg.planetSelection.choose}>
        <div class="picker-heading" aria-live="polite">
          <div class="orbit-order">
            <StableText variants={previews().map(w => orbitLabel(worldNames(w, []).planet, w.bodies.filter(b => b.slot < w.home).length+1))}>
              {orbitLabel(game.names().planet,game.orbitNumber())}
            </StableText>
          </div>
          <div class="world-trait"><StableText variants={previews().map(badge)}>{badge(planet())}</StableText></div>
          <h1><StableText variants={previews().map(title)}>{title(planet())}</StableText></h1>
          <Show when={!game.isNova() || origin().inhabited}>
            <div class="planet-chance" data-rating={origin().inhabited ? 'favourable' : difficultyBand(chance())}>
              <StableText variants={previews().map(rating)}>{rating(planet())}</StableText>
            </div>
          </Show>
        </div>
        <div class="planet-carousel" {...gestures}>
          <button disabled={candidates().length < 2} aria-label={msg.planetSelection.previous} aria-keyshortcuts="ArrowLeft" onClick={() => move(-1)}>
            ←
          </button>
          <Planet world={planet()} decisions={[]} stats={stats()} era={origin().inhabited ? "biosphere" : "origins"} picker live />
          <button disabled={candidates().length < 2} aria-label={msg.planetSelection.next} aria-keyshortcuts="ArrowRight" onClick={() => move(1)}>
            →
          </button>
        </div>
        <div class="planet-info">
          <ul class="conditions">
            <li data-risk={planet().water === 0}><StableText variants={Object.values(msg.planetSelection.water)}>{[msg.planetSelection.water.low, msg.planetSelection.water.medium, msg.planetSelection.water.high][planet().water]}</StableText></li>
            <li data-risk={planet().gravity < 6}><StableText variants={Object.values(msg.planetSelection.gravity)}>{planet().gravity < 6 ? msg.planetSelection.gravity.low : planet().gravity >= 10 ? msg.planetSelection.gravity.high : msg.planetSelection.gravity.medium}</StableText></li>
            <li data-risk={planet().sunlight !== 1}><StableText variants={Object.values(msg.planetSelection.heat)}>{[msg.planetSelection.heat.low, msg.planetSelection.heat.medium, msg.planetSelection.heat.high][planet().sunlight]}</StableText></li>
            <li data-risk={planet().flares === 2}><StableText variants={Object.values(msg.planetSelection.flares)}>{[msg.planetSelection.flares.rare, msg.planetSelection.flares.periodic, msg.planetSelection.flares.frequent][planet().flares]}</StableText></li>
          </ul>
          <Show when={mobile()} fallback={<FullProfile />}>
            <dialog ref={profile} class="final-log" aria-labelledby="profile-title">
              <header>
                <h2 id="profile-title" tabIndex={-1} autofocus>{planetNames[planet().kind]}</h2>
                <button aria-label={msg.planetSelection.close} onClick={() => profile?.close()}>×</button>
              </header>
              <div class="journal-content"><FullProfile /></div>
            </dialog>
          </Show>
          <div class="cosmos-actions">
            <div class="planet-start">
              <button class="primary-action" hidden={origin().inhabited} onClick={enterEpisode}>{msg.planetSelection.select}</button>
              <Show when={inhabited()}>
                <div class="planet-stages" aria-hidden={origin().inhabited ? undefined : 'true'}>
                  <button class="primary-action" onClick={() => game.beginInhabited(2)}>{msg.planetSelection.cells}</button>
                  <button class="primary-action" onClick={() => game.beginInhabited(3)}>{msg.planetSelection.creatures}</button>
                </div>
              </Show>
            </div>
            <Show when={mobile()}>
              <button class="primary-action secondary" aria-haspopup="dialog" onClick={() => profile?.showModal()}>{msg.planetSelection.details}</button>
            </Show>
            <button class="primary-action secondary" onClick={() => navigate('system')}>{msg.planetSelection.back}</button>
          </div>
        </div>
      </section>
    </Show>
  );
}
