import { movementStep } from '../scenarios/movement.ts';
import type { LostCity } from '../render/incident';
import { createSignal, createMemo, onCleanup, onMount } from 'solid-js';
import { generateWorld, systemAt, systemNotes, startingConditions, atmosphere } from '../world.ts';
import { splitPrompt } from '../presentation.ts';
import { planetRoutes, steps } from '../scenarios/chemistry.ts';
import { biologyRoutes } from '../scenarios/biology.ts';
import type { Stat, Stats, Choice, Era, View } from './types.ts';
import { chemistryStats, biologyStats, planetNames } from './indicators.ts';
import { initialPopulation, inheritedTraits, resolveTurn, waitingChoice, influenceFor } from './turn.ts';

export function createGame() {
  const [lostCity, setLostCity] = createSignal<LostCity>();
  const [biology, setBiology] = createSignal<number[]>([]);
  const [decisions, setDecisions] = createSignal<number[]>([]);
  const [episode, setEpisode] = createSignal<1 | 2>(1);
  const [hint, setHint] = createSignal<Stat>();
  const [stepIndex, setStepIndex] = createSignal(0);
  const [selecting, setSelecting] = createSignal(true);
  const [origin, setOrigin] = createSignal(generateWorld());
  const planet = createMemo(() => systemAt(origin(), (episode() === 2 ? steps.length : 0) + stepIndex()));
  const [stats, setStats] = createSignal<Stats>(startingConditions(planet()));
  const air = createMemo(() => atmosphere(planet(), decisions()));
  const [rupture, setRupture] = createSignal<{ reason: string; cell: number[] }>();
  const [survived, setSurvived] = createSignal(false);
  const [goal, setGoal] = createSignal<1 | 2 | 3>();
  const [deathCause, setDeathCause] = createSignal<string | null>(null);
  const [screen, setScreen] = createSignal<
    'game' | 'legacy' | 'ending' | 'civilization' | 'flight' | 'stranded'
  >('game');
  const [history, setHistory] = createSignal<string[]>([]);
  const [run, setRun] = createSignal(1);
  const [panel, setPanel] = createSignal<'volume' | 'settings'>();
  function togglePanel(name: 'volume' | 'settings') {
    setPanel((current) => (current === name ? undefined : name));
  }
  const [scene, setScene] = createSignal<
    'ocean' | 'organic' | 'shell' | 'division' | 'colony' | 'extinction'
  >();
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let deltaTimer = 0,
    sceneTimer = 0,
    ageFrame = 0;
  function clearEffects() {
    clearTimeout(deltaTimer);
    clearTimeout(sceneTimer);
    cancelAnimationFrame(ageFrame);
    setScene(undefined);
  }
  onCleanup(clearEffects);

  const activeSteps = createMemo(() =>
    episode() === 1 ? planetRoutes[origin().kind] : biologyRoutes[origin().kind],
  );
  const candidates = createMemo(() => origin().candidates);
  const orbitNumber = () => planet().bodies.filter((o) => o.slot < planet().home).length + 1;
  function selectOrbit(slot: number) {
    const selected = candidates().find((o) => o.slot === slot);
    if (!selected || !selecting()) return;
    setOrigin((previous) => ({ ...previous, ...selected }));
    setStats(startingConditions(planet()));
  }
  function beginChemistry() {
    setHistory(['Выбор мира · ' + planetNames[origin().kind] + ' · Орбита ' + orbitNumber()]);
    setSelecting(false);
    setGoal(1);
    window.scrollTo(0, 0);
  }
  const activeStats = createMemo(() => (episode() === 1 ? chemistryStats : biologyStats));
  const current = createMemo(() => {
    const step = activeSteps()[stepIndex()] ?? activeSteps()[activeSteps().length - 1];
    return episode() === 2 ? movementStep(step, origin(), biology()) : step;
  });
  const path = () => (episode() === 1 ? decisions() : biology());

  const unlocked = createMemo(() => inheritedTraits(stats()));
  const influence = createMemo(() => influenceFor(planet(), episode(), stepIndex(), current()));
  const countKind = (kind: 'rocky' | 'icy') => planet().bodies.filter((o) => o.kind === kind).length;
  const neighbors = createMemo(() => systemNotes(planet()));
  const initialAge = 12;
  const [age, setAge] = createSignal(initialAge);
  const [shownAge, setShownAge] = createSignal(initialAge);
  function showChanges() {
    const start = performance.now(),
      from = shownAge(),
      to = age();
    const tick = (now: number) => {
      const t = reduced() ? 1 : Math.min(1, (now - start) / 950);
      setShownAge(from + (to - from) * (1 - (1 - t) ** 3));
      if (t < 1) ageFrame = requestAnimationFrame(tick);
    };
    tick(start);
    deltaTimer = window.setTimeout(() => {
      setPrevious(undefined);
    }, 3000);
  }
  const [previous, setPrevious] = createSignal<Stats>();
  const change = (key: Stat) => stats()[key] - (previous()?.[key] ?? stats()[key]);
  const prompt = createMemo(() => {
    const step = current();
    if (episode() === 2 && step.stage === 1 && step.phase === 3) {
      const w = origin();
      const habitat =
        w.kind === 'giant'
          ? 'По условиям этого мира колонию удерживают восходящие потоки.'
          : w.kind === 'icy'
            ? 'Подо льдом на краях колонии светятся тонкие выросты.'
            : w.gravity >= 10
              ? 'При сильном притяжении колония растёт вширь и остаётся плоской.'
              : w.water === 0
                ? 'В мелких водоёмах клетки образуют плотный слой.'
                : 'В воде клетки образовали гибкий слой и двигаются вместе.';
      return {
        story: habitat + ' У этого простого организма ещё нет головы и органов чувств.',
        question: 'Какую форму примет тело?',
      };
    }
    return splitPrompt(step.text);
  });
  const [intro, setIntro] = createSignal(true);
  const introKey = 'demiurge.firstDecisionSeen';
  onMount(() => {
    try {
      setIntro(localStorage.getItem(introKey) !== 'true');
    } catch {}
    function shortcut(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setHint(undefined);
        setPanel(undefined);
        return;
      }
      if (
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.isComposing ||
        goal() ||
        selecting() ||
        rupture() ||
        panel() ||
        scene() ||
        screen() !== 'game' ||
        deathCause() ||
        !/^[1-4]$/.test(e.key)
      )
        return;
      e.preventDefault();
      if (e.key === '4') wait();
      else choose(current().choices[Number(e.key) - 1]);
    }
    window.addEventListener('keydown', shortcut);
    onCleanup(() => window.removeEventListener('keydown', shortcut));
  });

  function choose(choice: Choice) {
    if (rupture() || scene() || deathCause()) return;
    clearEffects();
    const indexBefore = stepIndex();
    const cell = episode() === 1 && subject() === 'cell' ? decisions() : undefined;
    if (intro()) {
      setIntro(false);
      try {
        localStorage.setItem(introKey, 'true');
      } catch {}
    }
    setHint(undefined);

    const result = resolveTurn(
      {
        world: planet(),
        episode: episode(),
        stats: stats(),
        step: current(),
        chemistry: decisions(),
        biology: biology(),
      },
      choice,
    );
    const { reason } = result;
    setDecisions(result.chemistry);
    setBiology(result.biology);
    setAge((value) => value + result.elapsed);
    setPrevious(stats());
    setStats(result.stats);
    setHistory((items) => [...items, result.entry]);
    if (reason) {
      setSurvived(result.survived);
      if (cell && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setRupture({ reason, cell });
      } else if (episode() === 2 && !result.survived && !reduced()) {
        setScene('extinction');
        sceneTimer = window.setTimeout(() => {
          setDeathCause(reason);
          setScene(undefined);
          window.scrollTo(0, 0);
        }, 1650);
      } else {
        setDeathCause(reason);
        window.scrollTo(0, 0);
      }
      return;
    }
    if (stepIndex() + 1 >= activeSteps().length) {
      setScreen(episode() === 1 ? 'legacy' : 'ending');
      window.scrollTo(0, 0);
    } else {
      setStepIndex(stepIndex() + 1);
      recordSystemEvents();
      const moment =
        episode() === 2
          ? indexBefore === 0
            ? 'colony'
            : undefined
          : indexBefore === 2 && planet().kind === 'rocky'
            ? 'ocean'
            : indexBefore === 4
              ? 'organic'
              : indexBefore === 15 && decisions()[15] !== 2
                ? 'shell'
                : indexBefore === 18 && [0, 2].includes(decisions()[18])
                  ? 'division'
                  : undefined;
      if (moment && !reduced()) {
        setScene(moment);
        sceneTimer = window.setTimeout(
          () => {
            setScene(undefined);
            showChanges();
          },
          moment === 'organic' ? 2600 : 1650,
        );
      } else showChanges();
    }
  }

  function recordSystemEvents() {
    const events = planet().events;
    if (events.length)
      setHistory((items) => [...items, ...events.map((text) => 'Звёздная система · ' + text)]);
  }

  function wait() {
    choose(waitingChoice(run(), stepIndex(), stats(), episode()));
  }
  function finishRupture() {
    const state = rupture();
    if (!state) return;
    setDeathCause(state.reason);
    setRupture(undefined);
    window.scrollTo(0, 0);
  }

  function restart() {
    setRupture(undefined);
    clearEffects();
    setPanel(undefined);
    setShownAge(initialAge);
    setAge(initialAge);
    setPrevious(undefined);
    setObservation('auto');
    setStepIndex(0);
    setDecisions([]);
    setBiology([]);
    setEpisode(1);
    setSelecting(true);
    setOrigin(generateWorld());
    window.scrollTo(0, 0);
    setStats(startingConditions(planet()));
    setDeathCause(null);
    setSurvived(false);
    setGoal(undefined);
    setScreen('game');
    setHistory([]);
    setRun(run() + 1);
  }

  const nextStats = createMemo(() => initialPopulation(stats()));
  function beginEpisodeTwo() {
    window.scrollTo(0, 0);
    clearEffects();
    setShownAge(age());
    setObservation('auto');
    setPrevious(undefined);
    const inherited = nextStats();
    setStats({ ...stats(), ...inherited });
    setEpisode(2);
    setGoal(2);
    setStepIndex(0);
    recordSystemEvents();
    setScreen('game');
  }

  function beginCivilization() {
    setLostCity(undefined);
    clearEffects();
    setHistory((items) => [...items, 'Третий эпизод · За пределы планеты']);
    setScreen('civilization');
    setGoal(3);
    window.scrollTo(0, 0);
  }
  function finishCivilization(success: boolean, reason: string, lost?: LostCity) {
    setLostCity(lost);
    setHistory((items) => [...items, reason]);
    setScreen(success ? 'flight' : 'stranded');
    window.scrollTo(0, 0);
  }

  const subject = createMemo<View>(() =>
    episode() === 1
      ? current().scene === 'cell' || current().scene === 'lineage'
        ? 'cell'
        : 'planet'
      : (current().view ?? 'planet'),
  );
  const musicTheme = createMemo(() => {
    if (selecting()) return 'void';
    if (rupture() || scene() === 'extinction' || deathCause()) return 'loss';
    if (screen() === 'stranded') return 'loss';
    if (screen() === 'flight') return 'stars';
    if (episode() === 2) return 'mind';
    return screen() === 'legacy' || subject() === 'cell' ? 'cell' : 'stars';
  });
  const [observation, setObservation] = createSignal<'auto' | 'planet' | 'star'>('auto');
  const view = createMemo(() =>
    observation() === 'auto' ? subject() : observation() === 'star' ? 'star' : 'planet',
  );
  const planetEra = createMemo<Era>(() =>
    episode() === 1 ? 'origins' : (current().era ?? (current().stage === 8 ? 'ice' : 'biosphere')),
  );
  const spaceNews = createMemo(() => [...planet().events, influence()?.hint].filter(Boolean).join(' '));
  return {
    biology,
    decisions,
    episode,
    hint,
    setHint,
    stepIndex,
    selecting,
    origin,
    planet,
    stats,
    air,
    rupture,
    goal,
    setGoal,
    survived,
    deathCause,
    screen,
    history,
    panel,
    setPanel,
    togglePanel,
    scene,
    candidates,
    orbitNumber,
    selectOrbit,
    beginChemistry,
    activeStats,
    current,
    path,
    unlocked,
    countKind,
    neighbors,
    influence,
    age,
    shownAge,
    change,
    prompt,
    intro,
    choose,
    wait,
    finishRupture,
    restart,
    nextStats,
    beginEpisodeTwo,
    beginCivilization,
    lostCity,
    finishCivilization,
    subject,
    musicTheme,
    setObservation,
    view,
    planetEra,
    spaceNews,
    log: (entry: string) => setHistory((items) => [...items, entry]),
  };
}
export type Game = ReturnType<typeof createGame>;
