import { msg, formatText } from '../locales/index.ts';
import { swipe } from './swipe';
import { difficulty, modelResults } from '../game/lifeChance';
import StableText from './StableText';
import { type System } from '../world';
import StarGuide, { SystemSummary } from './StarGuide';
import { selectionClimateHint } from '../game/orbitalClimate';
import type { Game } from '../game/createGame';
import Planet from '../Planet';
import { batch, createSignal, onCleanup, onMount, Show } from 'solid-js';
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
  const habitat = () => { const id = origin().biosphere; return id && msg.biospheres[id]; };
  const inhabited = () => candidates().find(body => body.inhabited);
  const forecast = () => origin().forecast;
  const chance = () => forecast().planets.get(origin().slot)!;
  const move = (delta: number) => {
    const worlds = candidates();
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
      <p>{climateDescription(planet())}</p>
      <Show when={!game.isNova() && !origin().inhabited}>
        <p>{modelResults(chance())}</p>
      </Show>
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
    batch(beginChemistry);
    const art = document.querySelector('.mission-art');
    const to = art?.querySelector('canvas')?.getBoundingClientRect();
    if (!art || !from?.width || !from.height || !to?.width || !to.height) return;

    // Both canvases size the globe against their shorter side.
    const scale = Math.min(from.width, from.height) / Math.min(to.width, to.height);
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
          <div class="orbit-order">{game.names().planet} · {formatText(msg.planetSelection.orbit, { number: game.orbitNumber() })}</div>
          <h1>
            <Show when={origin().inhabited} fallback={<StableText variants={Object.values(planetNames)}>{planetNames[planet().kind]}</StableText>}>
              {habitat()?.title ?? msg.planetSelection.earthlike}
            </Show>
          </h1>
          <Show when={origin().inhabited}><div class="planet-chance">{habitat()?.hint ?? msg.planetSelection.chooseStage}</div></Show>
          <Show when={!game.isNova() && !origin().inhabited}>
            <div class="planet-chance">
              {msg.planetSelection.conditions}
              <span class="planet-difficulty">{difficulty(chance())}</span>
            </div>
          </Show>
        </div>
        <div class="planet-carousel" {...gestures}>
          <button disabled={candidates().length < 2} aria-label={msg.planetSelection.previous} aria-keyshortcuts="ArrowLeft" onClick={() => move(-1)}>
            ←
          </button>
          <Planet world={planet()} decisions={[]} stats={stats()} era={origin().inhabited ? "biosphere" : "origins"} live />
          <button disabled={candidates().length < 2} aria-label={msg.planetSelection.next} aria-keyshortcuts="ArrowRight" onClick={() => move(1)}>
            →
          </button>
        </div>
        <div class="planet-info">
          <ul class="conditions">
            <li data-risk={planet().water === 0}>{[msg.planetSelection.water.low, msg.planetSelection.water.medium, msg.planetSelection.water.high][planet().water]}</li>
            <li data-risk={planet().gravity < 6}>{planet().gravity < 6 ? msg.planetSelection.gravity.low : planet().gravity >= 10 ? msg.planetSelection.gravity.high : msg.planetSelection.gravity.medium}</li>
            <li data-risk={planet().sunlight !== 1}>{[msg.planetSelection.heat.low, msg.planetSelection.heat.medium, msg.planetSelection.heat.high][planet().sunlight]}</li>
            <li data-risk={planet().flares === 2}>{[msg.planetSelection.flares.rare, msg.planetSelection.flares.periodic, msg.planetSelection.flares.frequent][planet().flares]}</li>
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
            <Show when={origin().inhabited} fallback={
              <button class="primary-action" onClick={enterEpisode}>{msg.planetSelection.select}</button>
            }>
              <button class="primary-action" onClick={() => game.beginInhabited(2)}>{msg.planetSelection.cells}</button>
              <button class="primary-action" onClick={() => game.beginInhabited(3)}>{msg.planetSelection.creatures}</button>
            </Show>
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
