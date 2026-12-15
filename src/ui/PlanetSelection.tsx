import { swipe } from './swipe';
import { difficulty } from '../game/lifeChance';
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
    return 'Твёрдой поверхности нет. Жизнь могла бы возникнуть в каплях воды, если восходящие потоки удержат их над горячими глубинами.';
  if (world.kind === 'icy') return 'Под ледяной корой могут сохраняться карманы жидкой воды.';
  return [
    'Воды мало. В небольших озёрах легче накапливается органика.',
    'Когда кора остынет, здесь могут появиться моря с мелкими заливами.',
    'После остывания планеты обширные океаны могут скрыть почти всю сушу. В таком объёме воды органические вещества легко рассеиваются.',
  ][world.water];
}

function climateDescription(world: System) {
  if (world.star.type === 'O')
    return 'Чем меньше воды, тем выше начальная концентрация органики. Сильное притяжение повышает устойчивость молекул, а частые вспышки её снижают.';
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
        <section ref={overview} class="cosmos" aria-label="Выбор звёздной системы">
          <StarGuide world={planet()} />
          <Planet
            world={planet()}
            decisions={[]}
            stats={stats()}
            star="overview"
            selectable={candidates()}
            onOrbit={approachPlanet}
          />
          <SystemSummary world={origin()} average={forecast().average} />
          <div class="cosmos-actions">
            <button class="primary-action secondary" onClick={onSearch}>
              Найти другую
            </button>
            <button class="primary-action" onClick={() => approachPlanet(origin().slot)}>
              Выбрать текущую
            </button>
          </div>
        </section>
      }
    >
      <section class="planet-picker" aria-label="Выбор планеты">
        <div class="picker-heading" aria-live="polite">
          <div class="orbit-order">{game.orbitNumber()}-я планета от звезды</div>
          <h1>
            <StableText variants={Object.values(planetNames)}>{planetNames[planet().kind]}</StableText>
          </h1>
          <Show when={!game.isNova()}>
            <div class="planet-chance">
              <StableText variants={['Шанс зарождения жизни — 99,9%']}>
                Шанс зарождения жизни — <b>{chance().toLocaleString('ru-RU')}%</b>
              </StableText>
              <span class="planet-difficulty">{difficulty(chance())}</span>
            </div>
          </Show>
        </div>
        <div class="planet-carousel" {...gestures}>
          <button disabled={candidates().length < 2} aria-label="Предыдущая планета" aria-keyshortcuts="ArrowLeft" onClick={() => move(-1)}>
            ←
          </button>
          <Planet world={planet()} decisions={[]} stats={stats()} era="origins" live />
          <button disabled={candidates().length < 2} aria-label="Следующая планета" aria-keyshortcuts="ArrowRight" onClick={() => move(1)}>
            →
          </button>
        </div>
        <div class="planet-info">
          <ul class="conditions">
            <li data-risk={planet().water === 0}>{['Мало воды', 'Умеренный запас воды', 'Большой запас воды'][planet().water]}</li>
            <li data-risk={planet().gravity < 6}>{planet().gravity < 6 ? 'Слабое притяжение' : planet().gravity >= 10 ? 'Сильное притяжение' : 'Умеренное притяжение'}</li>
            <li data-risk={planet().sunlight !== 1}>{['Слабый нагрев', 'Умеренный нагрев', 'Сильный нагрев'][planet().sunlight]}</li>
            <li data-risk={planet().flares === 2}>{['Редкие вспышки', 'Иногда бывают вспышки', 'Частые вспышки'][planet().flares]}</li>
          </ul>
          <Show when={mobile()} fallback={<FullProfile />}>
            <dialog ref={profile} class="final-log" aria-labelledby="profile-title">
              <header>
                <h2 id="profile-title" tabIndex={-1} autofocus>{planetNames[planet().kind]}</h2>
                <button aria-label="Закрыть характеристики" onClick={() => profile?.close()}>×</button>
              </header>
              <div class="journal-content"><FullProfile /></div>
            </dialog>
          </Show>
          <div class="cosmos-actions">
            <button class="primary-action" onClick={enterEpisode}>
              Выбрать планету
            </button>
            <Show when={mobile()}>
              <button class="primary-action profile-button" aria-haspopup="dialog" onClick={() => profile?.showModal()}>
                Все характеристики
              </button>
            </Show>
            <button class="primary-action secondary" onClick={() => navigate('system')}>
              Вернуться к звёздной системе
            </button>
          </div>
        </div>
      </section>
    </Show>
  );
}
