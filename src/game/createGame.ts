import { motionTurn, motionSeconds } from './colonyMotion';
import { originFilm, isOriginFilm, originSeconds, type OriginFilm } from './originFilms';
import { resumeTimeline, succession, seedEcosystem, nextGeneration, type Ecosystem } from './ecosystem.ts';
import { freshLegacy } from './formLegacy.ts';
import { evolvedForm } from './formTraits.ts';
import { chapterReport, mindReport, type ChapterTurn, type MindTurn } from './chapterReport.ts';
import { peoples } from './neighbourWorld.ts';
import { adaptedStep } from './adaptations.ts';
import { ambitions, ambition, civilizationStory, fateStory, livingWay, startFate, type Fate } from './civilizations.ts';
import { culturalLessons, inheritedSense, milestones } from './culture.ts';
import { customNames, nameKeys, worldNames, type Names } from './names.ts';
import { playEffect } from '../soundEffects.ts';
import { msg, formatText } from '../locales/index.ts';
import { losses, evolutionDisaster, evolutionMilestone, mindDisaster, type JournalRecord, type Milestone } from './journal.ts';
import { alternateEnding, type Alternate } from './alternateEndings.ts';
import { planetLife } from './planetLife.ts';
import { pastEvent, possibleFutures, societyEvent, type Future } from './heritage.ts';
import {
  discoveryCopy, discoveryEffect, discoveryLegacy, heritageTurn, inheritedScores,
  nextDiscovery, rewardedScores, type RewardWindow,
} from './rareEvents.ts';
import { affinity, aftermath, cellLegacy, climate } from './livingWorlds.ts';
import { encounterOptions, encounterAt, nextRewardWindow, offersReserves, type EncounterPlan } from './encounterPlan.ts';
import { campaign, domains, type LostCity, type Society } from '../society.ts';
import { projectForecast } from './projectRecovery.ts';
import { distributeReserve, nextTradition, reserveOutcomes, traditionEffect, type Tradition } from './tradition.ts';
import { membraneFailure } from '../survival.ts';
import { trialAt, trialStat, validTrialScore } from './evolutionTrials.ts';
import { twinTide } from './satellites.ts';
import { rollMindEvents } from './mindEvents.ts';
import { biologicalDefeat } from './defeat';
import { reinforcedMembrane } from './cellProfile';
import { isolated, neighbourHistory, survivingLineage } from './neighbours';
import { retryAdvice } from './retryAdvice';
import { novaRisks, turnRecovery } from './turnRecovery.ts';
import { turnScene } from './turnScene';
import { canBlendFrames, decisionMode, driftText, hasCellScene, impactFor, type Impact, lifeStage } from './observation';
import { visualChange, type AppearanceFrame } from '../render/visualChange';
import { cellEncounter } from '../render/paint';
import { iceForm, creatureForm, creatureHabitat, rockShelters, habitatScene } from '../morphology';
import { creatureFilm, mindFilm, projectFilm, societyFilm, type Film } from './films';
import { createChoiceMotion } from './choiceMotion.ts';
import type { Course } from './paths';
import { outcome, type Horizon } from './horizons';
import { cityDuration, epilogue, legacyEnding } from './civilizationLegacy';
import { communityOptions, mindOptions, settlementOptions } from './scoreRecovery';
import { meet, socialStory, traits } from './community';
import { societyStrategy, foundationStrategy, cultureStrategy, livingStrategies, fateStrategies, previewVictory, type Preview } from './preview';
import { firstSettlement, foundationStory, resources } from './foundation';
import { cityPlan, settlementPlan } from './settlements';
import { awaken, faculties, curriculum, learn, mindPath, relations, type Mind, type MindEnding } from './mind.ts';
import type { AftermathScene } from './aftermath.ts';
import { chemistryStrategy, discoversLife, inhabitedWorld, playableSystem } from './lifeChance.ts';
import { novaSteps, novaTurn, novaOutcome } from './supernova.ts';
import { stellarEnding, remainingTime } from './stars.ts';
import { movementStep } from '../scenarios/movement.ts';
import type { CityTurn, CivilizationResult } from './cityTurn';
import { report, type Report } from './turnReport.ts';
import { saveProgress, type Progress } from './progress.ts';
import { batch, createEffect, createSignal, createMemo, onCleanup, onMount } from 'solid-js';
import { generateWorld, systemAt, startingConditions, atmosphere } from '../world.ts';
import { splitPrompt } from '../presentation.ts';
import { planetRoutes, steps } from '../scenarios/chemistry.ts';
import { cellStrategy, creatureStrategy, iceStrategy } from './flightCheck.ts';
import { anatomyPath, bodyTurn, cellTurns, colonyTurn, evolutionFor, feedingGrounds, successionTurn, survivorChoices } from '../scenarios/evolution.ts';
import { biologyRoutes } from '../scenarios/biology.ts';
import type { EpisodeNumber, Stat, Stats, Choice, Step, Difficulty, Era, View } from './types.ts';
import { chemistryStats, biologyStats, biologyStatsAt, planetNames } from './indicators.ts';
import { initialPopulation, inheritedTraits, resolveTurn, waitingChoice } from './turn.ts';

export function createGame(preview: Preview, saved?: Progress, initialDifficulty: Difficulty = saved?.difficulty ?? 'normal', rehearsing = false) {
  const [difficulty, setDifficulty] = createSignal(initialDifficulty);
  const { episode: previewEpisode, result: previewResult } = preview;
  const scrollTop = () => { if (!rehearsing) window.scrollTo(0, 0); };
  function finishRehearsal() {
    rehearsing = false;
    setShownAge(age());
  }
  const motion = createChoiceMotion();
  const [pendingDeath, setPendingDeath] = createSignal<string | null>(null);
  const [last, setLast] = createSignal<Report>();
  const [lineage, setLineage] = createSignal<Progress['lineage']>([]);
  const [mind, setMind] = createSignal<Progress['mind']>();
  const [community, setCommunity] = createSignal<Progress['community']>();
  const [foundation, setFoundation] = createSignal<Progress['foundation']>();
  const [fate, setFate] = createSignal<Fate>();
  const [city, setCity] = createSignal<Progress['city']>();
  const [saveError, setSaveError] = createSignal(false);
  function resetChapter() {
    setLast(undefined);
    setMind(undefined);
    setCity(undefined);
    setFate(undefined);
    setAlternate(undefined);
    setFuture(undefined);
  }
  function record(label: string, note: string, duration: number, next: Stats, advice?: string) {
    const list = activeStats();
    const mode = isNova() ? 'star' : decisionMode(episode(), current().era, subject());
    if (label === msg.actions.wait) note = driftText(stats(), next, list);
    setLast(report({ label, note, duration, advice, event: current().title, mode },
      list.map(s => s.short), list.map(s => stats()[s.id]), list.map(s => next[s.id])));
  }
  const [mindEnding, setMindEnding] = createSignal<MindEnding>();
  const [heritage, setHeritage] = createSignal<Mind>();
  const [civilTurns, setCivilTurns] = createSignal(0);
  const [course, setCourse] = createSignal<Course>();
  const [future, setFuture] = createSignal<Future>();
  const [alternate, setAlternate] = createSignal<Alternate>();
  const [horizon, setHorizon] = createSignal<Horizon>('flight');
  const [lostCity, setLostCity] = createSignal<LostCity>();
  const [splitBiology, setSplitBiology] = createSignal(saved?.splitBiology ?? true);
  const [biologyChoices, setBiology] = createSignal<number[]>([]);
  const successor = () => lineage()[successionTurn - 1]?.successor;
  const activeChoices = createMemo(() => survivorChoices(biologyChoices(), successor()?.path));
  const biology = createMemo(() => splitBiology() ? anatomyPath(activeChoices()) : biologyChoices());
  const [decisions, setDecisions] = createSignal<number[]>([]);
  const [episode, setEpisode] = createSignal<1 | 2>(1);
  const [hint, setHint] = createSignal<Stat>();
  const [stepIndex, setStepIndex] = createSignal(0);
  const [selection, setSelection] = createSignal<'system' | 'planet' | null>('system');
  const selecting = () => selection() !== null;
  function initialSystem() {
    if (!previewEpisode) return playableSystem();
    if (preview.route) return preview.route.home;
    const system = playableSystem(0, () => generateWorld(() => 0.5));
    const ocean = preview.ice && system.forecast.selectable.find(body => body.kind === 'icy');
    return ocean ? { ...system, ...ocean } : system;
  }
  const [origin, setOrigin] = createSignal(saved?.origin ?? initialSystem());
  const [age, setAge] = createSignal<number>(origin().initialAge);
  const [shownAge, setShownAge] = createSignal(age());
  const planet = createMemo(() => systemAt(origin(), (episode() === 2 ? steps.length : 0) + stepIndex(), age()));
  const [stats, setStats] = createSignal<Stats>(startingConditions(planet()));
  const air = createMemo(() => atmosphere(planet(), decisions()));
  const [rupture, setRupture] = createSignal<{ reason: string; cell: number[] }>();
  const [survived, setSurvived] = createSignal(false);
  const [goal, setGoal] = createSignal<EpisodeNumber>();
  const [failureArt, setFailureArt] = createSignal<AftermathScene>();
  const [deathCause, setDeathCause] = createSignal<string | null>(null);
  const [screen, setScreen] = createSignal<Progress['screen'] | 'flight'>('game');
  const meetings = createMemo(() => {
    const state = community(), mind = heritage();
    // Older saves can lack mind.habitat. Use the same habitat as the scene.
    return state && mind ? socialStory(state, mind, creatureHabitat(origin(), biology())) : [];
  });
  const settlements = createMemo(() => {
    const mind = heritage();
    if (!mind) return [];
    const state = foundation();
    const world = origin();
    const body = biology();
    const { medium } = settlementPlan(world, body);
    const story = foundationStory(medium, mind, state?.charter, creatureForm(world, body));
    return civilizationStory(story, mind, state);
  });
  const finalStory = createMemo(() => {
    const state = fate();
    const mind = heritage();
    return state && mind ? fateStory(state, mind) : [];
  });
  const socialOptions = createMemo(() => {
    if (screen() !== 'community') return [];
    const state = community();
    const mind = heritage();
    if (!state || !mind) return [];
    return communityOptions(state, mind, rewardWindow(5, state.choices.length));
  });
  const townOptions = createMemo(() => {
    if (screen() !== 'foundation') return [];
    const state = foundation();
    if (!state) return [];
    return settlementOptions(state, settlements(), rewardWindow(6, state.choices.length), heritage());
  });
  const finalOptions = createMemo(() => {
    if (screen() !== 'civilization') return [];
    const state = fate();
    if (!state) return [];
    const options = settlementOptions(state, finalStory(), rewardWindow(7, state.choices.length), heritage());
    const duration = cityDuration(foundation());
    return options.map(option => ({ ...option, duration }));
  });
  const [nameOverrides, setNameOverrides] = createSignal(customNames(saved?.names));
  const defaultNames = createMemo(() => {
    const names = worldNames(origin(), biology(), foundation()?.charter);
    const next = successor();
    return next ? { ...names, species: msg.species[next.id] } : names;
  });
  const names = createMemo(() => ({ ...defaultNames(), ...nameOverrides() }));
  const visibleNames = () => nameKeys.filter(key => {
    switch (key) {
      case 'planet': return true;
      case 'species': return biology()[3] !== undefined;
      case 'settlement': return !!foundation() && (!heritage()?.habitat || foundation()?.way === 'engineer');
      case 'civilization': return ['civilization', 'flight', 'stranded'].includes(screen()) ||
        (!!foundation() && !deathCause() && foundation()!.choices.length === settlements().length);
      case 'ship': return city()?.society.horizon === 'flight';
    }
  });
  function rename(values: Partial<Names>) {
    setNameOverrides(customNames({ ...nameOverrides(), ...values }));
  }
  const [history, setHistory] = createSignal<JournalRecord[]>([]);
  const rediscovery = createMemo(() => history().find(h => h.encounter?.id === 'refound')?.encounter);
  function appendRecord(record: JournalRecord) {
    setHistory(items => [...items, { ...record, age: age() }]);
  }
  function log(text: string, disaster?: string, milestone?: Milestone, loss?: number, legacy?: string) {
    appendRecord({ text, disaster, milestone, legacy, ...(disaster && loss !== undefined && { loss }) });
  }
  function chapter(key: keyof typeof msg.createGame.chapter) {
    appendRecord({ text: msg.createGame.chapter[key], chapter: key });
  }
  let mindEvents = saved?.mindEvents ?? rollMindEvents(preview.route ? () => preview.mindRoll ?? .5 : Math.random);
  const [run, setRun] = createSignal(1);
  const [panel, setPanel] = createSignal<'settings' | 'privacy' | 'bugReport' | 'about' | 'restart' | 'testing' | 'collection' | 'collectionIntro' | 'census' | 'names'>();
  const [scene, setScene] = createSignal<
    View | Film | OriginFilm | 'colony-motion' | 'organic' | 'colony' | 'cell-encounter' | 'extinction'
  >();
  const [impact, setImpact] = createSignal<Impact>();
  const [beforeScene, setBeforeScene] = createSignal<AppearanceFrame>();
  const surface = createMemo(() => planetLife(origin(), episode() === 1 && screen() !== 'legacy' ? [] : decisions(), biology(), stats().ecosystem,
    history(), community(), foundation(), city(), heritage() ?? mind(), fate()?.choices.length));
  function appearanceFrame(): AppearanceFrame {
    const kind = subject();
    return {
      subject: kind, world: planet(), life: surface(), stats: stats(), era: planetEra(),
      specimen: {
        home: origin(), kind: lifeView(),
        title: current().title, chemistry: decisions(), biology: biology(),
        reinforced: reinforced(),
        cellTurn: current().chapter === 2 ? stepIndex() : undefined,
        stage: episode() === 1 ? 0 : current().stage ?? 0,
        phase: current().phase ?? 0, intellect: stats().intellect,
      },
    };
  }
  function encounterSpecimen() {
    const specimen = appearanceFrame().specimen;
    const hazard = current().hazard;
    if (hazard === 'impurities' || hazard === 'tear') specimen.hazard = hazard;
    return specimen;
  }
  function finishScene() {
    if (!scene() || scene() === 'extinction') return;
    clearTimeout(sceneTimer);
    setScene(undefined);
    setImpact(undefined);
    setBeforeScene(undefined);
    const reason = pendingDeath();
    if (reason) {
      setDeathCause(reason);
      setPendingDeath(null);
      scrollTop();
    } else showChanges();
  }
  function playImpact(kind: Impact) {
    if (reduced()) return;
    setImpact(kind);
    setScene('planet');
    sceneTimer = window.setTimeout(finishScene, 3000);
  }
  function playChange(before: AppearanceFrame, special?: OriginFilm | 'organic' | 'colony') {
    if (reduced()) return showChanges();
    // Introduce the new question once, in place of the generic appearance crossfade.
    if (!special && current().chapter === 2) {
      const encounter = cellEncounter(encounterSpecimen());
      if (encounter) {
        setScene('cell-encounter');
        sceneTimer = window.setTimeout(finishScene, encounter.seconds * 1000);
        return;
      }
    }
    if (current().chapter === 3) {
      const film = creatureFilm(stepIndex() - cellTurns, biology()[11], biology()[12], biology()[15]);
      if (film) return setScene(film);
    }
    if (before.specimen.kind === 'creature' && before.specimen.stage === 6) {
      const transition = habitatScene(origin(), before.specimen.biology, biology());
      if (transition) {
        setScene(transition);
        return;
      }
    }
    const change = special ? undefined : visualChange(before, appearanceFrame());
    const kind = special ?? change;
    if (!kind) return showChanges();
    setBeforeScene(change && canBlendFrames(before.subject, change) ? before : undefined);
    setScene(kind);
    sceneTimer = window.setTimeout(finishScene, isOriginFilm(kind) ? originSeconds[kind] * 1000 : 3000);
  }
  const reduced = () => rehearsing || matchMedia('(prefers-reduced-motion: reduce)').matches;

  function startEpisode() {
    if (goal() === 3) {
      if (!rehearsing) playEffect('species');
      if (!reduced()) setScene(creatureFilm(0));
    }
    setGoal(undefined);
  }
  let sceneTimer = 0,
    ageFrame = 0;
  function clearEffects() {
    clearTimeout(sceneTimer);
    cancelAnimationFrame(ageFrame);
    setScene(undefined);
    setImpact(undefined);
    setBeforeScene(undefined);
  }
  onCleanup(clearEffects);

  const isNova = () => origin().star.type === 'O';
  const biologyRoute = createMemo(() => splitBiology()
    ? evolutionFor(origin(), stats().ecosystem, successor() ? { neighbourPlan: 'pair' } : lineage()[feedingGrounds])
    : biologyRoutes[origin().kind]);
  const neighbours = createMemo(() => neighbourHistory(biologyRoute(), lineage()));
  const past = createMemo(() => heritage() ? pastEvent(origin(), biology(), heritage()!, neighbours(), !!successor()) : undefined);
  const sighting = createMemo(() => {
    if (screen() !== 'game' || episode() !== 2 || !splitBiology() || successor()) return;
    // The last movement choice can still drop food below the Weavers' threshold.
    if (stepIndex() + 1 === feedingGrounds) return;
    if (stepIndex() + 1 === successionTurn && survivingLineage(origin(), biology(), neighbours().known)) return;
    return biologyRoute()[stepIndex() + 1];
  });
  const catastrophe = createMemo(() => {
    if (screen() !== 'game' || episode() !== 2 || !splitBiology() || stepIndex() !== successionTurn ||
        lineage().length !== successionTurn || successor() || deathCause() || scene() || goal() || selecting()) return;
    return survivingLineage(origin(), biology(), neighbours().known);
  });
  function followSurvivor() {
    const event = catastrophe();
    if (!event) return;
    batch(() => {
      const lost = currentForm();
      setLineage(items => items.map((record, i) => i === successionTurn - 1
        ? { ...record, successor: { ...event.successor, previousName: nameOverrides().species } } : record));
      setEcosystem(state => state && succession(state, lost, currentForm()));
      setNameOverrides(({ species, ...others }) => others);
      log(event.story, msg.hazards.catastrophe, 'evolution');
      setLast(undefined);
      scrollTop();
    });
  }
  function recordLineage(step: Step, choice: Choice, intellect: number) {
    setLineage(items => [...items, { age: age(), intellect, choice: choice.label, affinity: choice.affinity,
      neighbourPlan: items.length === feedingGrounds ? step.neighbourPlan : undefined }]);
  }
  const activeSteps = createMemo(() =>
    isNova() ? novaSteps : episode() === 1 ? planetRoutes[origin().kind] : biologyRoute(),
  );
  const candidates = createMemo(() => origin().forecast.selectable);
  const orbitNumber = () => planet().bodies.filter((o) => o.slot < planet().home).length + 1;
  function selectOrbit(slot: number) {
    const selected = candidates().find((o) => o.slot === slot);
    if (!selected || !selecting()) return;
    setOrigin((previous) => ({ ...previous, ...selected, biosphere: selected.biosphere }));
    setStats(startingConditions(planet()));
  }
  function beginChemistry() {
    setHistory([]);
    log(formatText(msg.createGame.journalStar, { star: origin().star.name, time: remainingTime(planet().remaining) }));
    log(formatText(msg.createGame.journalPlanet, { planet: planetNames[origin().kind], orbit: orbitNumber() }));
    if (origin().organicBonus) log(formatText(msg.createGame.journalLegacy, { bonus: origin().organicBonus }));
    setCheckpoint(snapshot(1));
    setGoal(1);
    setSelection(null);
    scrollTop();
  }
  const activeStats = createMemo(() => (episode() === 1 ? chemistryStats : biologyStatsAt(activeSteps(), stepIndex())));
  const baseStep = createMemo(() => {
    const step = activeSteps()[stepIndex()] ?? activeSteps()[activeSteps().length - 1];
    return episode() === 2 ? adaptedStep(movementStep(step, origin(), biology(), planet(), decisions()), activeChoices(), origin().kind) : step;
  });
  const path = () => (episode() === 1 ? decisions() : biologyChoices());

  const unlocked = createMemo(() => inheritedTraits(stats()));
  const reinforced = () => current().chapter === 2 && reinforcedMembrane(biologyChoices(), unlocked());
  const event = createMemo(() => isNova() ? undefined :
    turnScene(baseStep(), planet(), episode(), stepIndex(), decisions()));
  const current = createMemo(() => event()?.step ?? baseStep());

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
  }
  const prompt = createMemo(() => {
    const step = current();
    if (episode() === 2 && step.stage === 1 && step.phase === 3) {
      const w = origin();
      const habitat =
        w.kind === 'giant'
          ? msg.createGame.specialRules
          : w.kind === 'icy'
            ? msg.createGame.iceHabitat
            : w.gravity >= 10
              ? msg.createGame.tidalHabitat
              : w.water === 0
                ? msg.createGame.shallows
                : msg.createGame.aquatic;
      return {
        story: formatText(msg.createGame.primitiveBody, { habitat }),
        question: msg.createGame.bodyQuestion,
      };
    }
    return splitPrompt(step.text);
  });
  onMount(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setHint(undefined);
        // Only the topmost dialog closes. The menu clears its panel in onClose.
        return;
      }
      if (
        document.querySelector('dialog[open]') || e.repeat ||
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
        !/^[1-9]$/.test(e.key) ||
        Number(e.key) > current().choices.length + 1 ||
        !document.querySelector('.control-panel')?.getClientRects().length
      )
        return;
      e.preventDefault();
      if (Number(e.key) === current().choices.length + 1) wait();
      else choose(current().choices[Number(e.key) - 1]);
    }
    window.addEventListener('keydown', shortcut);
    onCleanup(() => window.removeEventListener('keydown', shortcut));
  });

  const [ecosystem, setEcosystem] = createSignal<Ecosystem>();
  const currentForm = () => evolvedForm(origin(), biology());
  function growEcosystem(hazard?: string) {
    const previous = ecosystem();
    if (previous) setEcosystem(nextGeneration(previous, planet(), decisions(), stats().ecosystem,
      stats().vitality, currentForm(), hazard, biologyChoices().length <= successionTurn));
  }

  function advanceTime(duration: number, chapter: EpisodeNumber, label: string, hazard?: string) {
    const world = planet();
    const next = Math.min(world.lifetime, Math.round((age() + duration) * 1e6) / 1e6);
    setAge(next);
    if (next >= world.lifetime) {
      setLast({label, event: msg.createGame.starFades, note: '', duration: world.remaining, changes: [], advice: msg.createGame.advice});
      const ending = stellarEnding(world.star, chapter);
      log(formatText(msg.createGame.fading, { ending }), msg.hazards.catastrophe);
      setDeathCause(ending);
      scrollTop();
      return false;
    }
    if (chapter >= 4) growEcosystem(hazard);
    if (!world.late && planet().late)
      log(msg.createGame.brightening);
    return true;
  }

  function chooseNova(choice: Choice, before: AppearanceFrame) {
    const option = current().choices.indexOf(choice);
    const result = novaTurn(planet(), stats(), choice, option < 0);
    const blocked = novaWarnings()[option < 0 ? current().choices.length : option];
    const entry = current().title + ' · ' + choice.label + ' — ' + (result.timely ? choice.note : msg.createGame.late);
    record(choice.label, choice.note, result.timely ? result.duration : planet().remaining, result.stats);
    setStats(result.stats);
    log(entry);
    if (result.timely) setDecisions(items => [...items, option]);
    if (!result.timely || blocked?.length || stepIndex() + 1 === novaSteps.length) {
      setAge(origin().lifetime);
      log(formatText(msg.createGame.nova, { outcome: novaOutcome(result.stats).message }), msg.hazards.catastrophe);
      setScreen('nova');
      scrollTop();
      return;
    }
    setAge(age() + result.duration);
    setStepIndex(stepIndex() + 1);
    playChange(before);
  }

  const waiting = () => waitingChoice(run(), stepIndex(), stats(), episode());

  const novaWarnings = createMemo(() => isNova() && !selecting() && screen() === 'game'
    ? novaRisks(origin(), stepIndex(), age(), run(), stats()) : []);

  function evaluateChoice(choice: Choice, before = stats()) {
    return resolveTurn(
      {
        world: planet(),
        episode: episode(),
        stats: before,
        step: current(),
        chemistry: decisions(),
        biology: activeChoices(),
      },
      choice,
    );
  }

  function forecastTurns(before: Stats, journal: JournalRecord[]) {
    const chapter = current().chapter ?? episode();
    const offset = chapter === 3 ? cellTurns : 0;
    const boundary = episode() === 2 && !splitBiology() ? Infinity :
      offset + nextDiscovery(origin(), chapter, stepIndex() - offset);
    const assess = turnRecovery(origin(), activeSteps(), episode(), stepIndex(), age(), run(), boundary, journal);
    return [...current().choices, waitingChoice(run(), stepIndex(), before, episode())].map(c => assess(evaluateChoice(c, before)));
  }
  const forecasts = createMemo(() => isNova() || selecting() || screen() !== 'game' || deathCause()
    ? [] : forecastTurns(stats(), history()));

  function choiceDeltas(index: number) {
    const choice = current().choices[index];
    const forecast = forecasts()[index];
    const next = isNova()
      ? novaTurn(planet(), stats(), choice ?? waiting(), !choice).stats
      : forecast && forecast.elapsed < planet().remaining ? forecast.stats : stats();
    return activeStats().map(({ id }) => next[id] - stats()[id]);
  }

  function choose(choice: Choice) {
    if (!choice || motion.pending() || scene() || rupture() || deathCause()) return;
    if (rehearsing) return applyChoice(choice);
    const index = current().choices.indexOf(choice);
    const slot = index < 0 ? current().choices.length : index;
    setHint(undefined);
    motion.play(slot, choiceDeltas(slot), () => applyChoice(choice));
  }

  function applyChoice(choice: Choice) {
    if (screen() !== 'game' || rupture() || scene() || deathCause() || catastrophe() || trial() || rare()) return;
    clearEffects();
    const indexBefore = stepIndex();
    const cell = episode() === 1 && subject() === 'cell' ? decisions() : undefined;
    setHint(undefined);

    const before = appearanceFrame();
    if (isNova()) return chooseNova(choice, before);
    const slot = current().choices.indexOf(choice);
    const result = forecasts()[slot < 0 ? current().choices.length : slot];
    if (!result) return;
    const collision = impactFor(origin().kind, episode(), indexBefore, current().era, current().choices.indexOf(choice));
    // Check other actions against the same world, before advancing the clock.
    const safeIndex = result.reason
      ? forecasts().findIndex(next => !next.reason && next.elapsed < planet().remaining)
      : -1;
    const alternative = safeIndex < 0 ? undefined : current().choices[safeIndex]?.label ?? msg.actions.wait;
    log(result.entry, evolutionDisaster(current(), collision), evolutionMilestone(current(), episode(), indexBefore),
      losses(activeStats().map(s => stats()[s.id]), activeStats().map(s => result.stats[s.id])), result.legacy);
    const habitatEvent = current().era ?? current().hazard;
    if (!advanceTime(result.elapsed, current().chapter ?? episode(), choice.label)) return;
    const { reason } = result;
    record(choice.label, result.legacy ? choice.note + ' ' + result.legacy : choice.note, result.elapsed, result.stats,
      reason ? retryAdvice(result.art, episode(), indexBefore, alternative) : undefined);
    if (episode() === 2 && !reason) recordLineage(current(), choice, result.stats.intellect);
    setDecisions(result.chemistry);
    setBiology(successor() ? [...biologyChoices(), result.biology.at(-1)!] : result.biology);
    setStats(result.stats);
    if (episode() === 2 && indexBefore >= cellTurns) growEcosystem(habitatEvent);
    const cometImpact = collision === 'comet' || (collision === 'fragments' && before.era === 'comet');
    if (reason) {
      // A forecast can end the stage before any physical disaster takes place.
      const shortage = result.critical[0];
      setFailureArt(result.early && episode() === 1
        ? shortage === 'energy' ? 'energy' : shortage === 'concentration' ? 'dilute' : 'fragments'
        : result.art);
      setSurvived(result.survived);
      const film = !result.survived && biologicalDefeat(current().chapter ?? episode(), indexBefore, result.art);
      if (result.early || (film && !collision)) {
        if (result.early) setLast({ ...last()!, early: true });
        setDeathCause(reason);
        scrollTop();
      } else if (collision && !cometImpact && !reduced()) {
        setPendingDeath(reason);
        playImpact(collision);
      } else if (cell && cell.length > 15 && !reduced()) {
        setRupture({ reason, cell });
      } else if (episode() === 2 && !result.survived && !reduced()) {
        setPendingDeath(reason);
        setScene('extinction');
        sceneTimer = window.setTimeout(() => {
          setDeathCause(reason);
          setPendingDeath(null);
          setScene(undefined);
          scrollTop();
        }, 1650);
      } else {
        setDeathCause(reason);
        scrollTop();
      }
      return;
    }
    const moment = episode() === 1 ? originFilm(planet().kind, decisions())
      : indexBefore === (splitBiology() ? colonyTurn : 0) ? 'colony' : undefined;
    if (!rehearsing && moment && !collision) {
      const sound = { reactions: 'chemical', chains: 'organic', birth: 'complete' } as const;
      playEffect(moment === 'reactions' || moment === 'chains' || moment === 'birth' ? sound[moment] : moment);
    }
    if (current().chapter === 2 && indexBefore === bodyTurn) {
      setScreen('organism');
      scrollTop();
    } else if (stepIndex() + 1 >= activeSteps().length) {
      // The final anatomy is only known after the last choice of episode III.
      if (current().chapter === 3 && !reduced()) setScene('lineage');
      if (moment === 'birth' && !reduced()) playChange(before, moment);
      setScreen(episode() === 1 ? 'legacy' : 'ending');
      scrollTop();
    } else {
      setStepIndex(stepIndex() + 1);
      recordSystemEvents();
      if (!rehearsing && episode() === 1 && indexBefore === 23 && decisions()[23] === 2) playEffect('mutation');
      // Finish the impact before showing a question about a different subject.
      if (collision && !reduced()) playImpact(collision);
      else if (current().chapter === 2 && indexBefore === motionTurn && slot >= 0 && !reduced()) {
        setScene('colony-motion');
        sceneTimer = window.setTimeout(finishScene, motionSeconds * 1000);
      } else playChange(before, moment);
    }
  }

  function recordSystemEvents(replaying = false) {
    const { events, planetLoss, merger } = planet();
    if (!rehearsing && !replaying && merger) playEffect('collision');
    for (const event of events) {
      log(formatText(msg.createGame.system, { event }), event === planetLoss?.text ? msg.hazards.catastrophe : undefined);
    }
  }

  function wait() {
    choose(waiting());
  }
  function finishRupture() {
    const state = rupture();
    if (!state) return;
    setDeathCause(state.reason);
    setRupture(undefined);
    scrollTop();
  }

  // Turns replace their arrays and stats, so the entry snapshot stays immutable.
  function snapshot(number: EpisodeNumber): Progress['checkpoint'] {
    return {
      number,
      ecosystem: ecosystem(),
      stats: stats(),
      age: age(),
      history: history(),
      decisions: decisions(),
      biology: biologyChoices(),
      index: stepIndex(),
    };
  }
  function restoreSnapshot(start: Progress | Progress['checkpoint']) {
    setStats(start.stats);
    setAge(start.age);
    setShownAge(start.age);
    setStepIndex(start.index);
    setHistory(start.history);
    setDecisions(start.decisions);
    setBiology(start.biology);
    setEcosystem(start.ecosystem ? resumeTimeline(start.ecosystem, currentForm(), start.age)
      : start.biology.length >= cellTurns ? seedEcosystem(planet(), decisions(), currentForm()) : undefined);
  }

  const [checkpoint, setCheckpoint] = createSignal<Progress['checkpoint']>();
  function retryEpisode() {
    const start = checkpoint();
    if (!start) return;
    const finished = ['legacy', 'organism', 'ending', 'flight', 'stranded', 'nova'].includes(screen()) ||
      (screen() === 'community' && community()?.choices.length === meetings().length) ||
      (screen() === 'foundation' && foundation()?.choices.length === settlements().length) ||
      (screen() === 'mind' && mind()?.choices.length === curriculum(initialMind().path, origin().kind, mind()?.isolated, !!mind()?.expanded).length);
    if (!deathCause() && !finished) return;
    batch(() => {
      clearEffects();
      resetChapter();
      const transition = successor();
      if (transition && start.biology.length < successionTurn) rename({ species: transition.previousName });
      setLineage(items => items.slice(0, start.biology.length));
      setRupture(undefined);
      setPanel(undefined);
      setHint(undefined);
      setLostCity(undefined);
      setCourse(undefined);
      setHorizon('flight');
      setCivilTurns(0);
      setObservation(start.number === 2 ? 'cell' : start.number === 3 ? 'creature' : 'planet');
      restoreSnapshot(start);
      setFailureArt(undefined);
      setMindEnding(undefined);
      setDeathCause(null);
      setSurvived(false);
      if (start.number === 7) prepareFate();
      if (start.number === 5) setCommunity(initialCommunity(heritage()!));
      if (start.number === 6) setFoundation(initialFoundation());
      setScreen(start.number === 7 ? 'civilization' : start.number === 6 ? 'foundation' :
        start.number === 5 ? 'community' : start.number === 4 ? 'mind' : 'game');
      setGoal(start.number);
    });
    scrollTop();
  }

  function restart(nextDifficulty: Difficulty) {
    const bonus = screen() === 'nova' ? novaOutcome(stats()).bonus : 0;
    batch(() => {
      setDifficulty(nextDifficulty);
      startSystem(playableSystem(bonus));
    });
  }

  function changePlanet() {
    const other = candidates().find(body => body.slot !== origin().slot);
    if (other) startSystem({ ...origin(), ...other, biosphere: other.biosphere }, 'change');
  }

  let searches = 0;
  function findSystem() {
    const found = discoversLife(++searches);
    startSystem(playableSystem(origin().organicBonus, found ? inhabitedWorld : undefined), 'search');
  }

  function startSystem(next: ReturnType<typeof playableSystem>, mode: 'new' | 'change' | 'search' = 'new') {
    if (mode !== 'search' || next.inhabited) searches = 0;
    setCheckpoint(undefined);
    setNameOverrides({});
    resetChapter();
    setLineage([]);
    setHeritage(undefined);
    setCommunity(undefined);
    setFoundation(undefined);
    setRupture(undefined);
    clearEffects();
    setPanel(undefined);
    setShownAge(next.initialAge);
    setAge(next.initialAge);
    setObservation('planet');
    setStepIndex(0);
    setDecisions([]);
    setBiology([]);
    setEcosystem(undefined);
    setSplitBiology(true);
    setEpisode(1);
    setSelection(mode === 'change' ? 'planet' : 'system');
    setOrigin(next);
    if (mode !== 'search') scrollTop();
    setStats(startingConditions(planet()));
    setFailureArt(undefined);
    setMindEnding(undefined);
    setDeathCause(null);
    setSurvived(false);
    setGoal(undefined);
    setScreen('game');
    setHistory([]);
    mindEvents = rollMindEvents();
    setRun(run() + 1);
    setCivilTurns(0);
    setCourse(undefined);
    setLostCity(undefined);
  }

  function inheritPopulation<T extends ReturnType<typeof initialPopulation>>(population: T, number: 2 | 3) {
    const bonus = discoveryLegacy(history(), number);
    if (!bonus) return population;
    const key = biologyStats[bonus.index].id;
    return { ...population, [key]: Math.min(100, population[key] + bonus.gain) };
  }
  const nextStats = createMemo(() => inheritPopulation(initialPopulation(stats(), origin().biosphere), 2));
  function beginEpisodeTwo() {
    resetChapter();
    scrollTop();
    clearEffects();
    setShownAge(age());
    setObservation('cell');
    const inherited = nextStats();
    setStats({ ...stats(), ...inherited });
    setEpisode(2);
    chapter('cells');
    setGoal(2);
    setStepIndex(0);
    recordSystemEvents();
    setCheckpoint(snapshot(2));
    setScreen('game');
  }

  function beginCreatures() {
    resetChapter();
    clearEffects();
    setStats(s => inheritPopulation(s, 3));
    setShownAge(age());
    setStepIndex(cellTurns);
    setObservation('creature');
    chapter('creatures');
    recordSystemEvents();
    setEcosystem(seedEcosystem(planet(), decisions(), currentForm()));
    setCheckpoint(snapshot(3));
    setGoal(3);
    setScreen('game');
    scrollTop();
  }

  function beginInhabited(chapter: 2 | 3) {
    if (selection() !== 'planet' || !origin().inhabited) return;
    batch(() => {
      beginChemistry();
      replay(chemistryStrategy);
      beginEpisodeTwo();
      if (chapter === 3) {
        replay(cellStrategy);
        beginCreatures();
      }
    });
  }

  // Stop the replay at the selected goal, episode summary or victory.
  function startPreview() {
    setHint(undefined);
    setAge(origin().initialAge);
    setShownAge(age());
    setStats(startingConditions(planet()));
    beginChemistry();
    if (previewEpisode === 1 && !previewResult) return;
    replay(chemistryStrategy);
    if (previewEpisode === 1) return showSummary('legacy');

    beginEpisodeTwo();
    if (previewEpisode === 2 && !previewResult) return;
    const path = preview.route?.path;
    const frozen = path ? { cells: path.slice(0, cellTurns), creatures: path.slice(cellTurns) }
      : preview.ice && iceStrategy(preview.ice);
    replay(frozen?.cells ?? cellStrategy);
    if (previewEpisode === 2) return showSummary('organism');

    beginCreatures();
    if (previewEpisode === 3 && !previewResult) return;
    replay(frozen?.creatures ?? creatureStrategy);
    if (preview.route && currentForm() !== preview.route.form) throw new Error('Creature route mismatch');
    if (previewEpisode === 3) return showSummary('ending');

    setShownAge(age());
    beginMind();
    if (previewEpisode === 4 && !previewResult) return;
    let m = initialMind();
    const lessons = mindCurriculum(m);
    for (const i of lessons.keys()) {
      const lesson = culturalLessons(lessons, m)[i];
      const result = learn(m, lesson, Number(cultureStrategy[i]) - 1, i === lessons.length - 1);
      log(lesson.title + ' · ' + result.label + ' — ' + [result.outcome, result.support].filter(Boolean).join(' '), mindDisaster(lesson), lesson.event === 'visitors' || milestones.includes(i) ? 'decision' : undefined,
        losses(m.scores, result.next.scores), lesson.legacy?.response === result.next.choices[i] ? lesson.legacy?.note : undefined);
      if (result.failure || !advanceTime(result.duration, 4, result.label, lesson.event ?? (lesson.scarcity ? 'hunger' : undefined))) throw new Error('Mind preview failed');
      m = result.next;
    }
    if (previewEpisode === 4) {
      setMind(m);
      return showSummary('mind');
    }

    beginCommunity(m);
    if (previewEpisode === 5 && !previewResult) return;
    for (const key of societyStrategy) applyCommunity(Number(key) - 1);
    if (deathCause() || community()?.choices.length !== meetings().length) throw new Error('Community route failed');
    if (previewEpisode === 5) return showSummary('community');
    beginFoundation();
    if (previewEpisode === 6 && !previewResult) return;
    for (const key of preview.way ? livingStrategies[preview.way] : foundationStrategy) applySettlement(Number(key) - 1);
    if (deathCause() || foundation()?.way !== (preview.way ?? 'engineer') ||
        foundation()?.choices.length !== settlements().length) throw new Error('Settlement route failed');
    if (previewEpisode === 6) return showSummary('foundation');
    beginCivilization();
    if (preview.way && preview.destiny) {
      const strategy = fateStrategies[ambitions[preview.way].indexOf(preview.destiny)];
      if (!strategy) throw new Error('Unavailable destiny');
      for (const key of strategy) applyFate(Number(key) - 1);
      if (finalCouncil()) resolveFate();
      if (screen() !== 'flight' || !fate() || ambition(fate()!) !== preview.destiny) throw new Error('Fate route failed');
      setGoal(undefined);
      return;
    }
    if (!previewResult || previewResult === 'complete') return;
    const { society, entries } = previewVictory(planet(), stats(), biology(), m, previewResult, foundation(), preview.alternate, preview.future);
    if (preview.way || society.horizon !== previewResult || society.failure ||
        (preview.alternate && preview.alternate !== 'lastOrder' &&
          alternateEnding(society, stats().ecosystem, foundation(), history()) !== preview.alternate) ||
        (preview.future && !possibleFutures(history(), previewResult).includes(preview.future)))
      throw new Error('Unavailable project ending');
    setCity({ society, reserves: 0, launch: false });
    setCivilTurns(entries.length);
    for (const entry of entries) {
      log(entry.text, entry.disaster, entry.milestone, entry.loss);
      if (!advanceTime(cityDuration(foundation()), 7, previewResult)) throw new Error('Civilization preview failed');
    }
    setGoal(undefined);
    finishCivilization({ success: true, reason: outcome(society), society, alternate: preview.alternate, future: preview.future });
  }

  function showSummary(page: 'legacy' | 'organism' | 'ending' | 'mind' | 'community' | 'foundation') {
    setGoal(undefined);
    setShownAge(age());
    setScreen(page);
  }

  function replay(keys: string) {
    const start = stepIndex();
    for (let offset = 0; offset < keys.length; offset++) {
      const index = start + offset;
      setStepIndex(index);
      const step = current();
      if (!step.choices[Number(keys[offset]) - 1]) throw new Error('Unavailable evolution choice');
      if (offset > 0) recordSystemEvents(true);
      const result = evaluateChoice(step.choices[Number(keys[offset]) - 1]);
      if (result.reason) throw new Error(result.reason);
      setDecisions(result.chemistry);
      setBiology(result.biology);
      const loss = losses(activeStats().map(s => stats()[s.id]), activeStats().map(s => result.stats[s.id]));
      setStats(result.stats);
      const impact = impactFor(origin().kind, episode(), index, step.era, Number(keys[offset]) - 1);
      log(result.entry, evolutionDisaster(step, impact), evolutionMilestone(step, episode(), index), loss, result.legacy);
      if (!advanceTime(result.elapsed, step.chapter ?? episode(), step.title)) throw new Error('Evolution preview failed');
      if (episode() === 2 && index >= cellTurns) growEcosystem(step.era ?? step.hazard);
      if (episode() === 2) recordLineage(step, step.choices[Number(keys[offset]) - 1], result.stats.intellect);
    }
  }

  function mindCurriculum(m: Mind) {
    const habitat = m.habitat ?? creatureHabitat(origin(), biology());
    const steps = curriculum(m.path, origin().kind, m.isolated, !!m.expanded, mindEvents, habitat);
    const index = steps.findIndex(step => step.event === 'flood');
    if (index >= 0 && twinTide(origin())) {
      const flood = steps[index];
      steps[index] = { ...flood, title: msg.succession.tidalTitle, story: msg.succession.tidalStory };
    }
    return steps;
  }
  function initialMind(): Mind {
    const alone = !!successor() || isolated(origin()) || lineage()[feedingGrounds]?.neighbourPlan === 'single';
    const state = awaken(stats(), mindPath(origin(), biology()), alone ? undefined : neighbours());
    return { ...state, ...freshLegacy(evolvedForm(origin(), biology())), ice: iceForm(origin(), biology()), sense: inheritedSense(biology()), habitat: creatureHabitat(origin(), biology()), scores: inheritedScores(state.scores, history(), 4), isolated: alone,
      peoples: alone ? [] : peoples(origin(), neighbours().known),
      photosynthesis: surface().photosynthesis, displacedRivals: biology()[17] === 2,
      shelters: rockShelters(origin(), biology()) };
  }
  function initialCommunity(m: Mind) {
    const state = meet(m, origin().terrainSeed & 3);
    return { ...state, scores: inheritedScores(state.scores, history(), 5) };
  }
  function initialFoundation() {
    const state = firstSettlement(heritage()!, community());
    return { ...state, scores: inheritedScores(state.scores, history(), 6) };
  }
  function beginMind() {
    resetChapter();
    clearEffects();
    chapter('mind');
    setScreen('mind');
    setCheckpoint(snapshot(4));
    setGoal(4);
    scrollTop();
  }
  function applyMind(choice: MindTurn) {
    if (scene() || deathCause() || screen() !== 'mind') return;
    const { turn, length } = choice;
    const { record, entry } = mindReport(choice);
    appendRecord(record);
    if (!advanceTime(turn.duration, 4, turn.label, choice.step.event ?? (choice.step.scarcity ? 'hunger' : undefined))) return;
    setLast(entry);
    if (turn.failure && turn.ending) return loseMind(turn.failure, turn.extinct, turn.ending);
    setMind(turn.next);
    const film = turn.next.expanded && turn.next.habitat ? mindFilm(turn.next.choices) : undefined;
    finishChapterTurn(undefined, turn.next.choices.length === length, film);
  }

  function loseMind(reason: string, extinct: boolean, ending: MindEnding) {
    setMindEnding(ending);
    setSurvived(!extinct);
    setFailureArt(extinct ? 'famine' : 'extinction');
    setDeathCause(reason);
    log(reason);
    scrollTop();
  }
  function beginCommunity(m: Mind) {
    resetChapter();
    setHeritage(m);
    setCommunity(initialCommunity(m));
    clearEffects();
    log(relations(m));
    chapter('society');
    setScreen('community');
    setCheckpoint(snapshot(5));
    setGoal(5);
    scrollTop();
  }

  function recordChapterTurn(chapter: ChapterTurn) {
    const mind = heritage();
    const { turn, episode } = chapter;
    if (!mind || !advanceTime(turn.duration, episode, turn.label)) return false;
    const { entry, record } = chapterReport(mind, chapter);
    setLast(entry);
    appendRecord(record);
    return true;
  }

  function finishChapterTurn(failure: string | undefined, complete: boolean, film?: Film) {
    if (failure) {
      setSurvived(true);
      setDeathCause(failure);
      log(failure);
    } else if (film && !goal() && !reduced()) {
      // Preview replays run while the episode goal is still open.
      setScene(film);
    }
    if (failure || complete) scrollTop();
  }

  function applyCommunity(choice: number) {
    const state = community();
    if (!state || scene() || deathCause() || screen() !== 'community') return;
    const step = meetings()[state.choices.length];
    const turn = socialOptions()[choice];
    if (!step || !turn || !recordChapterTurn({ episode: 5, state, step, turn })) return;
    setCommunity(turn.next);
    const complete = turn.next.choices.length === meetings().length;
    finishChapterTurn(turn.failure, complete, societyFilm(turn.next.choices));
  }

  function beginFoundation() {
    resetChapter();
    setFoundation(initialFoundation());
    clearEffects();
    chapter('civilization');
    setScreen('foundation');
    setCheckpoint(snapshot(6));
    setGoal(6);
    scrollTop();
  }

  function applySettlement(choice: number) {
    const state = foundation();
    if (!state || scene() || deathCause() || screen() !== 'foundation') return;
    const step = settlements()[state.choices.length];
    const turn = townOptions()[choice];
    if (!step || !turn || !recordChapterTurn({ episode: 6, state, step, turn })) return;
    setFoundation(turn.next);
    const complete = turn.next.choices.length === settlements().length;
    finishChapterTurn(turn.failure, complete, turn.film);
  }

  function prepareFate() {
    const town = foundation();
    const mind = heritage();
    const path = livingWay(town);
    if (!town || !mind || !path) return;
    const state = startFate(town, path, mind);
    setFate({ ...state, scores: inheritedScores(state.scores, history(), 7) });
  }

  function applyFate(choice: number) {
    const state = fate();
    if (!state || screen() !== 'civilization' || scene() || deathCause()) return;
    const index = state.choices.length;
    const story = finalStory();
    const step = story[index];
    const turn = finalOptions()[choice];
    if (!turn || !step) return;
    if (!recordChapterTurn({ episode: 7, state, step, turn, length: story.length })) return;
    setCivilTurns(index + 1);
    setFate({ ...turn.next, path: state.path });
    if (turn.failure) finishCivilization({ success: false, reason: turn.failure });
    else if (turn.next.choices.length === finalStory().length && !finalCouncil()) resolveFate();
    else if (turn.film && !goal() && !reduced()) setScene(turn.film);
  }

  const futures = () => possibleFutures(history());
  function finalCouncil() {
    const state = fate();
    return screen() === 'civilization' && state && state.choices.length === finalStory().length && futures().length > 0;
  }
  function resolveFate(selected?: Future) {
    const state = fate();
    if (!state || screen() !== 'civilization' || state.choices.length !== finalStory().length ||
        (selected && !futures().includes(selected))) return;
    finishCivilization({ success: true, reason: msg.culture.destinies[ambition(state)].text, future: selected });
  }
  function beginCivilization() {
    resetChapter();
    setLostCity(undefined);
    prepareFate();
    clearEffects();
    chapter('space');
    setScreen('civilization');
    setCheckpoint(snapshot(7));
    setGoal(7);
    scrollTop();
  }
  function applyCityTurn(label: string, turn: CityTurn) {
    // Record the choice at the old age, even if the star fades before its effects.
    const { record } = turn;
    if (record) appendRecord(record);
    setCivilTurns(n => n + 1);
    if (!advanceTime(cityDuration(foundation()), 7, label)) return false;
    if (turn.last) setLast(turn.last);
    const previous = city()?.society;
    if (turn.city) setCity(turn.city);
    if (turn.ending) finishCivilization(turn.ending);
    else if (turn.city && !reduced() && !goal()) {
      const film = projectFilm(previous, turn.city.society);
      if (film) setScene(film);
    }
    return true;
  }

  function finishCivilization(result: CivilizationResult) {
    const { success, reason } = result;
    const lost = success ? undefined : result.lost;
    const society = success ? result.society : lost?.society;
    const selected = success ? result.future : undefined;
    const variant = success ? result.alternate : undefined;
    setFuture(selected);
    setAlternate(variant);
    setCourse(society?.course);
    setHorizon(society?.horizon ?? 'flight');
    setLostCity(lost);

    if (selected) {
      const ending = msg.futures[selected];
      log(ending.title + ' · ' + ending.text, undefined, 'decision');
    } else if (success && society) {
      const ending = variant ? msg.alternate[variant] : society.horizon && legacyEnding(foundation(), society.horizon);
      log(epilogue(heritage(), foundation(), ending?.text ?? reason, creatureForm(origin(), biology())));
    } else {
      log(reason);
    }
    setScreen(success ? 'flight' : 'stranded');
    scrollTop();
  }

  const subject = createMemo<View>(() =>
    episode() === 1
      ? (hasCellScene(current()) ? 'cell' : 'planet')
      : (current().view ?? 'planet'),
  );
  const [selectionView, setObservation] = createSignal<View | 'star'>('planet');
  const lifeView = createMemo(() => episode() === 2 ? lifeStage(activeSteps(), stepIndex()) : 'cell');
  const view = createMemo(() => {
    const selected = selectionView();
    return selected === 'cell' || selected === 'creature' ? lifeView() : selected;
  });
  const planetEra = createMemo<Era>(() =>
    episode() === 1 ? 'origins' : (current().era ?? (current().stage === 8 ? 'ice' : 'biosphere')),
  );
  function encounterPlan(number: EpisodeNumber): EncounterPlan {
    const world = origin();
    const body = biology();
    const ancestor = heritage();
    const plan: EncounterPlan = {
      climate: climate(world),
      inherited: cellLegacy(splitBiology(), biologyChoices()),
      world,
      episode: number,
      airborne: creatureHabitat(world, body) === 'air',
      living: number === 7 && !!fate(),
    };
    if (number === 5 && ancestor) plan.memory = societyEvent(world, body, ancestor.path);
    if (number === 6) plan.memory = past()?.id;
    if (number === 7) plan.project = city()?.society.horizon;
    return plan;
  }

  function rewardWindow(number: EpisodeNumber, turn: number) {
    return nextRewardWindow(encounterPlan(number), turn, history());
  }

  // The first three chapters share one screen and two step counters.
  // Later chapters track progress by the decisions stored in their own state.
  function encounterState(): {
    number: EpisodeNumber;
    turn: number;
    path: readonly number[];
    scores: number[];
    labels: readonly string[];
  } | undefined {
    switch (screen()) {
      case 'game': {
        const number = current().chapter ?? episode();
        if (number === 2 && !splitBiology()) return;
        const meters = number === 1 ? chemistryStats : biologyStats;
        return {
          number,
          turn: stepIndex() - (number === 3 ? cellTurns : 0),
          path: number === 3 ? biology() : path(),
          scores: meters.map(meter => stats()[meter.id]),
          labels: meters.map(meter => meter.short),
        };
      }
      case 'mind': {
        const state = mind();
        if (!state?.expanded) return;
        return { number: 4, turn: state.choices.length, path: state.choices, scores: state.scores, labels: faculties };
      }
      case 'community': {
        const state = community();
        if (!state) return;
        return { number: 5, turn: state.choices.length, path: state.choices, scores: state.scores, labels: traits };
      }
      case 'foundation': {
        const state = foundation();
        if (!state) return;
        return { number: 6, turn: state.choices.length, path: state.choices, scores: state.scores, labels: resources };
      }
      case 'civilization': {
        const society = city()?.society;
        const living = fate();
        const scores = living?.scores ?? society?.levels;
        if (!scores) return;
        return {
          number: 7,
          turn: civilTurns(),
          path: society?.path ?? [],
          scores,
          labels: living ? resources : domains,
        };
      }
    }
  }

  function blocksContinuation(plan: EncounterPlan, turn: number, scores: number[], journal: JournalRecord[]) {
    const number = plan.episode;
    if (number <= 3) {
      const meters = number === 1 ? chemistryStats : biologyStats;
      const next = { ...stats() };
      meters.forEach((meter, i) => { next[meter.id] = scores[i]; });
      return forecastTurns(next, journal).every(result => !!result.reason);
    }

    const window = nextRewardWindow(plan, turn, journal);
    switch (number) {
      case 4: {
        const state = { ...mind()!, scores };
        const lessons = culturalLessons(mindCurriculum(state), state);
        return mindOptions(state, lessons, window).every(option => !!option.failure);
      }
      case 5:
        return communityOptions({ ...community()!, scores }, heritage()!, window).every(option => !!option.failure);
      case 6:
        return settlementOptions({ ...foundation()!, scores }, settlements(), window).every(option => !!option.failure);
      case 7: {
        const allocations = offersReserves(plan, turn) ? reserveOutcomes(scores, plan.living) : [scores];
        return allocations.every(values => !canContinueFinal(values, window));
      }
    }
    return false;
  }

  const betweenTurns = () => !goal() && !selecting() && !scene() && !deathCause() &&
    !rupture() && !pendingDeath() && !isNova();

  const trial = createMemo(() => {
    if (screen() !== 'game' || !betweenTurns()) return;
    return trialAt(episode(), stepIndex(), splitBiology(), decisions(), biology(), history());
  });

  function finishTrial(points: number) {
    const kind = trial();
    if (!kind || !validTrialScore(kind, points)) return;
    const key = trialStat[kind];
    const gain = Math.min(points, 100 - stats()[key]);
    const copy = msg.trials[kind];
    const text = points ? formatText(copy.journal, { bonus: gain }) : copy.skipped;
    batch(() => {
      if (gain) setStats(s => ({ ...s, [key]: s[key] + gain }));
      setHistory(items => [...items, { text, trial: kind, trialWon: points > 0, age: age(), milestone: 'decision' }]);
    });
    return gain;
  }

  // Stop between turns, once any film or impact has finished. The journal lives
  // in the checkpoint, so reloading cannot award a discovery twice.
  const rare = createMemo(() => {
    if (!betweenTurns()) return;
    const state = encounterState();
    if (!state) return;
    const { number, turn, scores, labels } = state;
    const plan = encounterPlan(number);
    const id = encounterAt(plan, turn, state.path, history());
    if (!id) return;

    const recollection = number === 6 && turn === heritageTurn(number) ? past() : undefined;
    const affected = turn === (plan.living ? heritageTurn(7, true) : nextDiscovery(plan.world, number, 0));
    const rule = affected && plan.climate ? affinity(plan.climate, number, plan.inherited, plan.living) : undefined;
    const memory = rule?.memory;
    const echo = number === 7 && affected && aftermath(history());
    const copy = discoveryCopy(id, number === 6 && creatureHabitat(origin(), biology()) === 'water');
    const options = encounterOptions(plan, turn, id, scores, labels, copy);
    const [first, second] = options;
    const preferred = rule && !first.deferred && !second.deferred
      ? Number(!rule.preferred(first.index, second.index)) : undefined;
    const blocked = options.map((reward, choice) => {
      const encounter = { episode: number, turn, id, choice };
      const journal = [...history(), { text: '', age: age(), encounter }];
      return blocksContinuation(plan, turn, rewardedScores(scores, reward), journal);
    });
    return {
      id, number, turn, copy, preferred, climate: affected ? plan.climate : undefined, memory, echo,
      other: recollection?.other,
      name: recollection?.name,
      options,
      // Never disable every response if the player is already in a dead end.
      blocked: blocked.every(Boolean) ? [] : blocked,
    } as const;
  });

  function acceptDiscovery(choice: number) {
    const event = rare();
    const reward = event?.options[choice];
    if (!event || !reward || event.blocked[choice]) return;
    const { id, number, turn } = event;
    batch(() => {
      const response = event.copy.title + ' · ' + reward.label + ' — ' + reward.note + ' ' + discoveryEffect(reward);
      const text = [response, event.memory, event.echo].filter(Boolean).join(' · ');
      setHistory(items => [...items, { text,
        age: age(), milestone: 'decision', encounter: { episode: number, turn, id, choice } }]);
      if (reward.deferred) return;
      const { index, gain } = reward;
      const boost = <T extends number[]>(values: T) => rewardedScores(values, reward);
      if (number === 4) setMind(m => m && { ...m, scores: boost(m.scores) });
      else if (number === 5) setCommunity(c => c && { ...c, scores: boost(c.scores) });
      else if (number === 6) setFoundation(f => f && { ...f, scores: boost(f.scores) });
      else if (number === 7 && fate()) setFate(f => f && { ...f, scores: boost(f.scores) });
      else if (number === 7) setCity(c => c && { ...c, society: { ...c.society, levels: boost(c.society.levels) } });
      else {
        const key = (number === 1 ? chemistryStats : biologyStats)[index].id;
        setStats(s => ({ ...s, [key]: s[key] + gain }));
      }
    });
  }
  const tradition = createMemo(() => !goal() && !deathCause() && nextTradition(history()));
  function canContinueFinal(scores: number[], window: number | RewardWindow) {
    const state = fate();
    if (state) return settlementOptions({ ...state, scores }, finalStory(), window).some(o => !o.failure);
    const town = city();
    if (!town) return true;
    const society = { ...town.society, levels: scores as Society['levels'] };
    const world = planet();
    const base = campaign(society.horizon ? world : { ...world, sunlight: 2 },
      heritage(), society.course, cityPlan(world, biology()).site, foundation());
    return !projectForecast(world, base, society, town.reserves, window, civilTurns()).failure;
  }
  function reserveAtRisk(shares: number[]) {
    const scores = fate()?.scores ?? city()?.society.levels;
    if (!scores) return false;
    const window = rewardWindow(7, civilTurns());
    return !canContinueFinal(distributeReserve(scores, shares, !!fate()), window)
      && reserveOutcomes(scores, !!fate()).some(candidate => canContinueFinal(candidate, window));
  }
  function finishTradition(action?: Tradition) {
    if (!tradition()) return;
    if (!action) {
      setHistory(items => [...items.slice(0, -1), { ...items.at(-1)!, skippedTradition: true }]);
      return;
    }
    if (action.kind !== tradition()) return;
    const effect = traditionEffect(action, history(), !!fate());
    if (!effect) return;
    batch(() => {
      let text = effect.text;
      if (effect.changes && action.kind === 'reserve') {
        const distribute = <T extends number[]>(values: T) => {
          const next = distributeReserve(values, action.shares, !!fate()) as T;
          for (const { index, label } of effect.changes!) {
            const amount = next[index] - values[index];
            if (amount) text += ' · ' + label + ' +' + amount;
          }
          return next;
        };
        if (fate()) setFate(s => s && { ...s, scores: distribute(s.scores) });
        else setCity(c => c && { ...c, society: { ...c.society, levels: distribute(c.society.levels) } });
      }
      setHistory(items => [...items, { text, tradition: action, age: age(), milestone: 'decision' }]);
    });
  }
  function restoreGame(saved: Progress) {
    setCheckpoint(saved.checkpoint);
    setSelection(null);
    setEpisode(saved.episode);
    setLineage(saved.lineage);
    restoreSnapshot(saved);
    setObservation(subject());
    setRun(saved.run);
    // Older saves start tracking on the next decision, without replaying spent resources.
    const lineage = freshLegacy(evolvedForm(origin(), biology()));
    setMind(saved.mind && { ...lineage, ...saved.mind });
    setHeritage(saved.heritage && { ...lineage, ...saved.heritage });
    setCommunity(saved.community && { ...lineage, ...saved.community });
    setFoundation(saved.foundation && { ...lineage, ...saved.foundation });
    setFate(saved.fate && { ...lineage, ...saved.fate });
    setCity(saved.city && { ...saved.city, society: { ...lineage, ...saved.city.society } });
    setCivilTurns(saved.civilTurns);
    setLast(saved.last);
    setDeathCause(saved.death);
    setFailureArt(saved.art);
    setSurvived(saved.survived);
    setMindEnding(saved.mindEnding);
    setLostCity(saved.lost);
    setCourse(saved.lost?.society.course);
    setScreen(saved.screen);
    setGoal(saved.goal);
    // Older games could reach the cargo question without a compartment.
    if (!saved.death && saved.screen === 'game' && saved.episode === 1 && saved.index === 16) {
      const failure = membraneFailure(saved.decisions);
      if (failure) {
        setFailureArt(failure.art);
        setDeathCause(failure.reason);
      }
    }
  }

  function persistGame() {
    const page = screen();
    if (page === 'flight' || selecting()) {
      if (page === 'flight' || run() > 1) setSaveError(!saveProgress());
      return;
    }
    const start = checkpoint();
    if (!start) return;
    const progress: Progress = {
      ...snapshot(start.number),
      language: msg.prologue.storage.language,
      checkpoint: start,
      names: nameOverrides(),
      difficulty: difficulty(),
      origin: origin(),
      episode: episode(),
      splitBiology: splitBiology(),
      screen: page,
      goal: goal(),
      run: run(),
      mindEvents,
      mind: mind(),
      heritage: heritage(),
      community: community(),
      foundation: foundation(),
      fate: fate(),
      city: city(),
      civilTurns: civilTurns(),
      last: last(),
      death: deathCause() ?? rupture()?.reason ?? pendingDeath(),
      survived: survived(),
      art: failureArt(),
      mindEnding: mindEnding(),
      lost: lostCity(),
      lineage: lineage(),
    };
    setSaveError(!saveProgress(progress));
  }

  if (previewEpisode) startPreview();
  if (saved) restoreGame(saved);
  if (!previewEpisode) createEffect(persistGame);

  return {
    ecosystem, currentForm, names, visibleNames, defaultNames, rename,
    get showForecasts() { return difficulty() !== 'hard'; },
    // The first three episodes share a screen, but each has its own checkpoint.
    startedEpisode: () => checkpoint()?.number ?? 0,
    episodeElapsed: () => age() - (checkpoint()?.age ?? origin().initialAge),
    mindEvents: () => mindEvents,
    last, lineage, mind, city, saveError,
    activeSteps, rare, acceptDiscovery, trial, finishTrial, tradition, finishTradition, reserveAtRisk,
    motion, choiceDeltas, forecasts, novaWarnings,
    biology, biologyChoices, biologyRoute, neighbours, past, rediscovery, reinforced, sighting, successor, catastrophe, followSurvivor,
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
    surface,
    stats,
    air,
    rupture,
    goal,
    startEpisode, finishRehearsal,
    failureArt,
    survived,
    deathCause,
    screen,
    history,
    panel,
    setPanel,
    scene, impact, playImpact, beforeScene, appearanceFrame, encounterSpecimen, finishScene,
    candidates,
    orbitNumber,
    selectOrbit,
    beginChemistry,
    activeStats,
    current,
    path,
    unlocked,
    event,
    age,
    shownAge,
    prompt,
    choose,
    wait,
    finishRupture,
    isNova,
    restart,
    findSystem, beginInhabited,
    retryEpisode, changePlanet,
    beginEpisodeTwo, beginCreatures,
    initialMind, mindCurriculum, rewardWindow,
    mindEnding,
    heritage,
    beginMind,
    applyMind,
    communityOptions: socialOptions, settlementOptions: townOptions,
    community, meetings, beginCommunity, applyCommunity,
    fate, finalStory, finalOptions, applyFate,
    foundation, settlements, beginFoundation, applySettlement, beginCivilization,
    lostCity,
    horizon, alternate, future, finalCouncil, futures, resolveFate,
    course,
    civilTurns,
    finishCivilization, applyCityTurn,
    subject,
    setObservation,
    lifeView,
    view,
    planetEra,
  };
}
export type Game = ReturnType<typeof createGame>;
