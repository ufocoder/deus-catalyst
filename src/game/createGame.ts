import type { Course } from './paths';
import type { Horizon } from './horizons';
import { awaken, curriculum, learn, mindPath, relations, type Mind, type MindEnding } from './mind.ts';
import type { AftermathScene } from './aftermath.ts';
import { playableSystem } from './lifeChance.ts';
import { novaSteps, novaTurn, novaOutcome } from './supernova.ts';
import { stellarEnding, remainingTime } from './stars.ts';
import { movementStep } from '../scenarios/movement.ts';
import type { LostCity } from '../render/incident';
import { batch, createSignal, createMemo, onCleanup, onMount } from 'solid-js';
import { generateWorld, systemAt, startingConditions, atmosphere } from '../world.ts';
import { splitPrompt } from '../presentation.ts';
import { planetRoutes, steps } from '../scenarios/chemistry.ts';
import { biologyRoutes } from '../scenarios/biology.ts';
import type { Stat, Stats, Choice, Era, View } from './types.ts';
import { chemistryStats, biologyStats, planetNames } from './indicators.ts';
import { initialPopulation, inheritedTraits, resolveTurn, waitingChoice, influenceFor } from './turn.ts';

export function createGame(previewEpisode?: 2 | 3 | 4) {
  const [mindEnding, setMindEnding] = createSignal<MindEnding>();
  const [heritage, setHeritage] = createSignal<Mind>();
  const [civilTurns, setCivilTurns] = createSignal(0);
  const [course, setCourse] = createSignal<Course>();
  const [horizon, setHorizon] = createSignal<Horizon>('flight');
  const [lostCity, setLostCity] = createSignal<LostCity>();
  const [biology, setBiology] = createSignal<number[]>([]);
  const [decisions, setDecisions] = createSignal<number[]>([]);
  const [episode, setEpisode] = createSignal<1 | 2>(1);
  const [hint, setHint] = createSignal<Stat>();
  const [stepIndex, setStepIndex] = createSignal(0);
  const [selection, setSelection] = createSignal<'system' | 'planet' | null>('system');
  const selecting = () => selection() !== null;
  const [origin, setOrigin] = createSignal(playableSystem());
  const [age, setAge] = createSignal<number>(origin().initialAge);
  const [shownAge, setShownAge] = createSignal(age());
  const planet = createMemo(() => systemAt(origin(), (episode() === 2 ? steps.length : 0) + stepIndex(), age()));
  const [stats, setStats] = createSignal<Stats>(startingConditions(planet()));
  const air = createMemo(() => atmosphere(planet(), decisions()));
  const [rupture, setRupture] = createSignal<{ reason: string; cell: number[] }>();
  const [survived, setSurvived] = createSignal(false);
  const [goal, setGoal] = createSignal<1 | 2 | 3 | 4>();
  const [failureArt, setFailureArt] = createSignal<AftermathScene>();
  const [deathCause, setDeathCause] = createSignal<string | null>(null);
  const [screen, setScreen] = createSignal<
    'game' | 'nova' | 'legacy' | 'ending' | 'mind' | 'civilization' | 'flight' | 'stranded'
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

  const isNova = () => origin().star.type === 'O';
  const activeSteps = createMemo(() =>
    isNova() ? novaSteps : episode() === 1 ? planetRoutes[origin().kind] : biologyRoutes[origin().kind],
  );
  const candidates = createMemo(() => origin().forecast.selectable);
  const orbitNumber = () => planet().bodies.filter((o) => o.slot < planet().home).length + 1;
  function selectOrbit(slot: number) {
    const selected = candidates().find((o) => o.slot === slot);
    if (!selected || !selecting()) return;
    setOrigin((previous) => ({ ...previous, ...selected }));
    setStats(startingConditions(planet()));
  }
  function beginChemistry() {
    setHistory([origin().star.name + ' звезда · Запас времени — ' + remainingTime(planet().remaining), 'Выбор мира · ' + planetNames[origin().kind] + ' · Орбита ' + orbitNumber()]);
    if (origin().organicBonus) setHistory(items => [...items, 'Наследие сверхновой · Органика +' + origin().organicBonus]);
    setSelection(null);
    checkpoint = snapshot(1);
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
  const influence = createMemo(() => isNova() ? undefined : influenceFor(planet(), episode(), stepIndex(), current()));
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
  onMount(() => {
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

  function advanceTime(duration: number, chapter: 1 | 2 | 3 | 4, label: string) {
    const world = planet();
    const next = Math.min(world.lifetime, Math.round((age() + duration) * 1e6) / 1e6);
    setAge(next);
    if (next >= world.lifetime) {
      const ending = stellarEnding(world.star, chapter);
      setHistory(items => [...items, label + ' · ' + ending]);
      setDeathCause(ending);
      window.scrollTo(0, 0);
      return false;
    }
    if (!world.late && planet().late)
      setHistory(items => [...items, 'Звезда стала ярче. Нагрев планеты усилился.']);
    return true;
  }

  function chooseNova(choice: Choice) {
    const option = current().choices.indexOf(choice);
    const result = novaTurn(planet(), stats(), choice, option < 0);
    const entry = choice.label + ' · ' + (result.timely ? choice.note : 'Вспышка опередила действие.');
    setPrevious(stats());
    setStats(result.stats);
    setHistory(items => [...items, entry]);
    if (result.timely) setDecisions(items => [...items, option]);
    if (!result.timely || stepIndex() + 1 === novaSteps.length) {
      setAge(origin().lifetime);
      setHistory(items => [...items, 'Сверхновая · ' + novaOutcome(result.stats).message]);
      setScreen('nova');
      window.scrollTo(0, 0);
      return;
    }
    setAge(age() + result.duration);
    setStepIndex(stepIndex() + 1);
    showChanges();
  }

  const waiting = () => waitingChoice(run(), stepIndex(), stats(), episode());

  function evaluateChoice(choice: Choice) {
    return resolveTurn(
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
  }

  const forecasts = createMemo(() => {
    if (isNova() || selecting() || screen() !== 'game' || deathCause()) return [];
    return [...current().choices, waiting()].map(evaluateChoice);
  });

  function choose(choice: Choice) {
    if (screen() !== 'game' || rupture() || scene() || deathCause()) return;
    clearEffects();
    const indexBefore = stepIndex();
    const cell = episode() === 1 && subject() === 'cell' ? decisions() : undefined;
    setHint(undefined);

    if (isNova()) return chooseNova(choice);
    const result = evaluateChoice(choice);
    if (!advanceTime(result.elapsed, episode(), choice.label)) return;
    const { reason } = result;
    setDecisions(result.chemistry);
    setBiology(result.biology);
    setPrevious(stats());
    setStats(result.stats);
    setHistory((items) => [...items, result.entry]);
    if (reason) {
      setFailureArt(result.art);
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
    choose(waiting());
  }
  function finishRupture() {
    const state = rupture();
    if (!state) return;
    setDeathCause(state.reason);
    setRupture(undefined);
    window.scrollTo(0, 0);
  }

  // Turns replace their arrays and stats, so the entry snapshot stays immutable.
  function snapshot(number: 1 | 2 | 3 | 4) {
    return {
      number,
      stats: stats(),
      age: age(),
      history: history(),
      decisions: decisions(),
      biology: biology(),
      index: stepIndex(),
    };
  }
  let checkpoint: ReturnType<typeof snapshot> | undefined;
  function retryEpisode() {
    const start = checkpoint;
    if (!start || (!deathCause() && screen() !== 'stranded' && screen() !== 'nova')) return;
    batch(() => {
      clearEffects();
      setRupture(undefined);
      setPanel(undefined);
      setHint(undefined);
      setPrevious(undefined);
      setLostCity(undefined);
      setCivilTurns(0);
      setObservation('auto');
      setStats(start.stats);
      setAge(start.age);
      setShownAge(start.age);
      setStepIndex(start.index);
      setHistory(start.history);
      setDecisions(start.decisions);
      setBiology(start.biology);
      setFailureArt(undefined);
      setMindEnding(undefined);
      setDeathCause(null);
      setSurvived(false);
      setScreen(start.number === 4 ? 'civilization' : start.number === 3 ? 'mind' : 'game');
      setGoal(start.number);
    });
    window.scrollTo(0, 0);
  }

  function restart() {
    startSystem(0);
  }

  function startSystem(organicBonus: number, keepScroll = false) {
    checkpoint = undefined;
    setHeritage(undefined);
    setRupture(undefined);
    clearEffects();
    setPanel(undefined);
    const next = playableSystem(organicBonus);
    setShownAge(next.initialAge);
    setAge(next.initialAge);
    setPrevious(undefined);
    setObservation('auto');
    setStepIndex(0);
    setDecisions([]);
    setBiology([]);
    setEpisode(1);
    setSelection('system');
    setOrigin(next);
    if (!keepScroll) window.scrollTo(0, 0);
    setStats(startingConditions(planet()));
    setFailureArt(undefined);
    setMindEnding(undefined);
    setDeathCause(null);
    setSurvived(false);
    setGoal(undefined);
    setScreen('game');
    setHistory([]);
    setRun(run() + 1);
    setCivilTurns(0);
    setCourse(undefined);
    setLostCity(undefined);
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
    checkpoint = snapshot(2);
    setScreen('game');
  }

  // Replay the successful chemistry route from the game test without animations.
  function startPreview() {
    setHint(undefined);
    setOrigin(playableSystem(0, () => generateWorld(() => 0.5)));
    setAge(origin().initialAge);
    setShownAge(age());
    setStats(startingConditions(planet()));
    beginChemistry();
    replay('1121111111111112131111111');
    beginEpisodeTwo();
    if (previewEpisode === 3 || previewEpisode === 4) {
      replay('22212133122232232113322212111123312222213231321121121');
      setShownAge(age());
      beginMind();
      if (previewEpisode === 4) {
        let m = initialMind();
        const lessons = curriculum(m.path, origin().kind);
        for (const [i, lesson] of lessons.entries()) {
          const result = learn(m, lesson, [1,1,1,0,0,1,0,1,0,0][i], i === lessons.length - 1);
          if (result.failure || !advanceTime(result.duration, 3, result.label)) throw new Error('Mind preview failed');
          m = result.next;
        }
        beginCivilization(m);
      }
    }
  }

  function replay(keys: string) {
    for (const index of activeSteps().keys()) {
      setStepIndex(index);
      const step = current();
      if (index > 0) recordSystemEvents();
      const result = resolveTurn(
        {
          episode: episode(),
          world: planet(),
          step,
          stats: stats(),
          chemistry: decisions(),
          biology: biology(),
        },
        step.choices[Number(keys[index]) - 1],
      );
      if (result.reason) throw new Error(result.reason);
      setDecisions(result.chemistry);
      setBiology(result.biology);
      setStats(result.stats);
      setAge((value) => value + result.elapsed);
      setHistory((items) => [...items, result.entry]);
    }
  }

  function initialMind() {
    return awaken(stats(), mindPath(origin(), biology()));
  }
  function beginMind() {
    clearEffects();
    setHistory(items => [...items, 'Третий эпизод · Пробуждение разума']);
    setScreen('mind');
    checkpoint = snapshot(3);
    setGoal(3);
    window.scrollTo(0, 0);
  }
  function loseMind(reason: string, extinct: boolean, ending: MindEnding) {
    setMindEnding(ending);
    setSurvived(!extinct);
    setFailureArt(extinct ? 'famine' : 'extinction');
    setDeathCause(reason);
    setHistory(items => [...items, reason]);
    window.scrollTo(0, 0);
  }
  function beginCivilization(m: Mind) {
    setHeritage(m);
    setLostCity(undefined);
    clearEffects();
    setHistory((items) => [...items, relations(m), 'Четвёртый эпизод · Путь к звёздам']);
    setScreen('civilization');
    checkpoint = snapshot(4);
    setGoal(4);
    window.scrollTo(0, 0);
  }
  function finishCivilization(success: boolean, reason: string, lost?: LostCity, route?: Horizon, policy?: Course) {
    setCourse(policy ?? lost?.society.course);
    setHorizon(route ?? lost?.society.horizon ?? 'flight');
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
  if (previewEpisode) startPreview();
  return {
    activeSteps,
    forecasts,
    biology,
    decisions,
    episode,
    hint,
    setHint,
    stepIndex,
    selecting,
    selection,
    setSelection,
    origin,
    planet,
    stats,
    air,
    rupture,
    goal,
    setGoal,
    failureArt,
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
    influence,
    age,
    shownAge,
    change,
    prompt,
    choose,
    wait,
    finishRupture,
    isNova,
    restart,
    findSystem: () => startSystem(origin().organicBonus, true),
    followDust: () => startSystem(novaOutcome(stats()).bonus),
    retryEpisode,
    nextStats,
    beginEpisodeTwo,
    initialMind,
    mindEnding,
    heritage,
    beginMind,
    loseMind,
    spendMindTime: (duration: number, label: string) => advanceTime(duration, 3, label),
    beginCivilization,
    lostCity,
    horizon,
    course,
    civilTurns,
    finishCivilization,
    spendCivilizationTime: (label: string) => {
      setCivilTurns(n => n + 1);
      return advanceTime(0.01, 4, label);
    },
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
