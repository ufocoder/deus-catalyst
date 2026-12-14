import { moonSummary } from '../game/satellites';
import { difficulty } from '../game/lifeChance';
import StableText from './StableText';
import { systemAt, type System } from '../world';
import StarGuide, { SystemSummary } from './StarGuide';
import { selectionClimateHint } from '../game/orbitalClimate';
import type { Game } from '../game/createGame';
import Planet from '../Planet';
import { createMemo, on, onCleanup, onMount, Show } from 'solid-js';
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

function description(world: System) {
  return climateDescription(world) + ' ' + moonSummary(world);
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
  const descriptions = createMemo(on(candidates, bodies =>
    [...new Set(bodies.map(body => description(systemAt({ ...origin(), ...body }, 0))))],
  ));
  const move = (delta: number) => {
    const worlds = candidates();
    const index = worlds.findIndex((body) => body.slot === origin().slot);
    selectOrbit(worlds[(index + delta + worlds.length) % worlds.length].slot);
  };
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
    const zoom = (scale: number, pan: number) =>
      `scale(${scale}) translate(${dx * pan}%, ${dy * pan}%)`;
    approach = canvas.animate([
      { transform: zoom(1, 0), opacity: 1 },
      { transform: zoom(2.4, .94), opacity: 1, offset: .62 },
      { transform: zoom(7, 1), opacity: 0 },
    ], { duration: 650, easing: 'ease-in-out', fill: 'forwards' });
    approach.onfinish = enter;
  }

  function navigate(screen: 'planet' | 'system') {
    setSelection(screen);
    window.scrollTo(0, 0);
  }
  onMount(() => {
    function key(e: KeyboardEvent) {
      if (selection() !== 'planet' || game.panel() || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)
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
          <p><StableText variants={descriptions()}>{description(planet())}</StableText></p>
          <Show when={!game.isNova()}>
            <div class="planet-chance">
              <StableText variants={['Шанс зарождения жизни — 99,9%']}>
                Шанс зарождения жизни — <b>{chance().toLocaleString('ru-RU')}%</b>
              </StableText>
              <span class="planet-difficulty">{difficulty(chance())}</span>
            </div>
          </Show>
        </div>
        <div class="planet-carousel">
          <button disabled={candidates().length < 2} aria-label="Предыдущая планета" aria-keyshortcuts="ArrowLeft" onClick={() => move(-1)}>
            ←
          </button>
          <Planet world={planet()} decisions={[]} stats={stats()} era="origins" live />
          <button disabled={candidates().length < 2} aria-label="Следующая планета" aria-keyshortcuts="ArrowRight" onClick={() => move(1)}>
            →
          </button>
        </div>
        <div class="planet-info">
          <PlanetProfile game={game} />
          <div class="cosmos-actions">
            <button class="primary-action" onClick={beginChemistry}>
              Выбрать планету
            </button>
            <button class="primary-action secondary" onClick={() => navigate('system')}>
              Вернуться к звёздной системе
            </button>
          </div>
        </div>
      </section>
    </Show>
  );
}
