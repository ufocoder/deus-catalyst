import { createMemo, createSignal, For, Show, onMount, onCleanup } from 'solid-js';
import { advance, campaign, domains, founding, goals, readiness, repair, repairs, setbacks } from './society';
import type { System } from './world';
import Planet from './Planet';
import { forms, bodyForm } from './morphology';

const explanations = [
  'Певцам важны открытые пути миграции и право голоса в совете.',
  'Ткачам нужны мастерские и возможность передавать световые узоры.',
  'Показывает, смогут ли города снабжать жителей и строить корабль.',
  'Показывает, насколько надёжно три вида могут обмениваться сообщениями.',
  'Запас для полёта и работы городов после отлёта экипажа.',
];
import Specimen from './Specimen';
import Skyline from './Skyline';

type Props = {
  world: System;
  biology: number[];
  chemistry: number[];
  stats: Record<'intellect' | 'ecosystem' | 'energy' | 'concentration' | 'complexity' | 'stability', number>;
  paused: boolean;
  log: (text: string) => void;
  end: (success: boolean, reason: string) => void;
};
export default function Civilization(p: Props) {
  const story = campaign(p.world);
  const [society, setSociety] = createSignal(
    founding(p.stats.intellect, p.stats.ecosystem, p.biology[17] === 0),
  );
  const [view, setView] = createSignal('Союз');
  const [launch, setLaunch] = createSignal(false);
  const [reserves, setReserves] = createSignal(2);
  const [changes, setChanges] = createSignal<number[]>([]);
  const [hint, setHint] = createSignal<number>();
  let timer = 0;
  const path = () => society().path;
  const step = () => story[path().length];
  const missing = createMemo(() => readiness(society().levels));
  const family = forms.findIndex((group) => group.some((form) => form === bodyForm(p.world, p.biology)));
  const neighbours = [1, 2].map((n) => {
    const route = p.biology.slice();
    route[3] = (family + n) % 3;
    route[12] = n === 1 ? 2 : 0;
    route[17] = 2;
    return route;
  });
  const labels = ['Ваш вид', 'Певцы', 'Ткачи'];
  const actions = createMemo(() => {
    if (step()) return step().options.map((o) => o[0]);
    if (!missing().length) return ['Покинуть планету'];
    if (!reserves()) return ['Завершить экспедицию'];
    return missing().map((i) => repairs[i]);
  });
  function act(i: number) {
    if (launch() || p.paused || !actions()[i]) return;
    setHint(undefined);
    const before = society();
    const decision = step();
    if (decision) {
      const next = advance(before, decision, i);
      const [label, , note] = decision.options[i];
      p.log(decision.title + ' · ' + label + ' — ' + note);
      if (next.failure) {
        p.end(false, next.failure);
        return;
      }
      setSociety(next);
      if (next.path.length === 3 || next.path.length === 11) setView('Города');
      if (next.path.length === 10) setView('Союз');
    } else if (!missing().length) {
      setLaunch(true);
    } else if (!reserves()) {
      p.end(false, setbacks[missing()[0]]);
      return;
    } else {
      const k = missing()[i];
      p.log('Подготовка к полёту · ' + repairs[k]);
      setSociety(repair(before, k));
      setReserves((v) => v - 1);
    }
    clearTimeout(timer);
    setChanges(society().levels.map((n, j) => n - before.levels[j]));
    timer = window.setTimeout(() => setChanges([]), 2500);
    window.scrollTo(0, 0);
  }
  onMount(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') setHint(undefined);
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || !/^\d$/.test(e.key)) return;
      act(Number(e.key) - 1);
    }
    window.addEventListener('keydown', key);
    onCleanup(() => {
      window.removeEventListener('keydown', key);
      clearTimeout(timer);
    });
  });
  const city = () => <Skyline world={p.world} city={society().levels[2]} path={path()} />;
  return (
    <Show
      when={!launch()}
      fallback={
        <div class="departure">
          <Skyline
            world={p.world}
            city={society().levels[2]}
            path={path()}
            launch={() => p.end(true, 'Корабль трёх видов покинул планету.')}
          />
        </div>
      }
    >
      <section class="play-screen civilization">
        <div class="game-panels">
          <section class="story-panel" aria-live="polite">
            <h1 id="decision-prompt">
              {step()?.question ??
                (missing().length ? 'Что ещё нужно для полёта?' : 'Готовы покинуть планету?')}
            </h1>
            <p class="stage-copy">
              {step()?.story ??
                (!missing().length
                  ? 'Три делегации подтвердили согласие. Города обеспечены энергией, связь проверена. Экипаж ждёт вашего решения.'
                  : reserves()
                    ? (reserves() === 2
                        ? 'Есть время на два срочных проекта.'
                        : 'Осталось время на один проект.') + ' Каждый прибавит 15 к выбранному показателю.'
                    : 'Окно запуска закрылось. Совет отменил полёт.')}
            </p>
            <Show when={path().length === 9 && (path()[7] === 1 || path()[4] === 2)}>
              <p class="world-risk">
                {path()[7] === 1 ? 'Единственное хранилище теряет часть заряда. ' : ''}
                {path()[4] === 2 ? 'Без центрального порта связь между городами прерывается.' : ''}
              </p>
            </Show>
            <Show when={!step() && missing().length}>
              <p class="world-risk">
                {missing()
                  .map((i) => domains[i] + ' — нужно ' + goals[i])
                  .join(' · ')}
              </p>
            </Show>
          </section>
          <section class="world-panel">
            <div class="world-head">
              <div class="view-switch" role="group" aria-label="Объект наблюдения">
                <For each={['Звезда', 'Планета', 'Союз', 'Города']}>
                  {(name) => (
                    <button aria-pressed={view() === name} onClick={() => setView(name)}>
                      {name}
                    </button>
                  )}
                </For>
              </div>
            </div>
            <div class="viewport" classList={{ system: view() === 'Звезда' }}>
              <Show when={view() === 'Союз'}>
                <div class="delegates">
                  <For each={[p.biology, ...neighbours]}>
                    {(route, i) => (
                      <figure>
                        <Specimen
                          home={p.world}
                          kind="creature"
                          chemistry={p.chemistry}
                          biology={route}
                          title={labels[i()]}
                          stage={10}
                          phase={4}
                          intellect={p.stats.intellect}
                        />
                        <figcaption>{labels[i()]}</figcaption>
                      </figure>
                    )}
                  </For>
                </div>
              </Show>
              <Show when={view() === 'Города'}>{city()}</Show>
              <Show when={view() === 'Звезда' || view() === 'Планета'}>
                <Planet
                  world={p.world}
                  decisions={p.chemistry}
                  stats={p.stats}
                  live
                  star={view() === 'Звезда'}
                  era={path().length >= 4 ? 'city' : 'biosphere'}
                />
              </Show>
            </div>
            <div class="age">
              Третий эпизод <b>За пределы планеты</b>
            </div>
          </section>
          <aside class="control-panel">
            <div class="stats-row">
              <For each={domains}>
                {(domain, i) => (
                  <button
                    class={'stat stat--' + ['cyan', 'orange', 'ice', 'blue', 'cyan'][i()]}
                    classList={{ critical: society().levels[i()] < 15 }}
                    aria-expanded={hint() === i()}
                    aria-controls="stat-description"
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') setHint(i());
                    }}
                    onPointerLeave={() => setHint(undefined)}
                    onBlur={() => setHint(undefined)}
                    onClick={() => setHint(i())}
                    onFocus={() => setHint(i())}
                  >
                    <div class="stat-top">
                      <span>{domain}</span>
                      <strong>
                        <Show when={changes()[i()]} keyed>
                          {(n) => (
                            <small classList={{ negative: n < 0 }}>
                              {n > 0 ? '+' : ''}
                              {n}
                            </small>
                          )}
                        </Show>
                        {society().levels[i()]}
                      </strong>
                    </div>
                    <span class="meter">
                      <span style={{ width: society().levels[i()] + '%' }} />
                    </span>
                  </button>
                )}
              </For>
              <div id="stat-description" aria-live="polite">
                <Show when={hint() !== undefined}>
                  <span>
                    {explanations[hint()!]} <b>Для полёта нужно не меньше {goals[hint()!]} из 100.</b>
                  </span>
                </Show>
              </div>
            </div>
            <section class="decision-area choices">
              <For each={actions()}>
                {(action, i) => (
                  <button class="choice" onClick={() => act(i())} aria-keyshortcuts={String(i() + 1)}>
                    <span class="choice-index">{i() + 1}</span>
                    <span>{action}</span>
                    <span class="direction">→</span>
                  </button>
                )}
              </For>
            </section>
          </aside>
        </div>
      </section>
    </Show>
  );
}
