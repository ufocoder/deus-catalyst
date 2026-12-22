import { epoch, news, peoples } from './neighbourWorld.ts';
import { adaptedStep } from './adaptations.ts';
import { ambitions, ambition, civilizationStory, fateStory, livingWay, startFate, type Fate } from './civilizations.ts';
import { culturalLessons, inheritedSense, milestones } from './culture.ts';
import { customNames, nameKeys, worldNames, type Names } from './names.ts';
import { playEffect } from '../soundEffects.ts';
import { msg, formatText } from '../locales/index.ts';
import { losses, evolutionDisaster, evolutionMilestone, mindDisaster, type JournalRecord, type Milestone } from './journal.ts';
import type { Alternate } from './alternateEndings.ts';
import { planetLife } from './planetLife.ts';
import { pastEvent, possibleFutures, societyEvent, type Future } from './heritage.ts';
import { questAt, heritageTurn, nextEncounter, discoveryAt, discoveryEffect, discoveryLegacy, discoveryOptions, inheritedScores, nextDiscovery, rewardedScores, type RewardWindow } from './rareEvents.ts';
import { campaign, domains, type Society } from '../society.ts';
import { projectForecast } from './projectRecovery.ts';
import { distributeReserve, nextTradition, reserveOutcomes, traditionEffect, type Tradition } from './tradition.ts';
import { membraneFailure } from '../survival.ts';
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
import { creatureForm, creatureHabitat, rockShelters, habitatScene } from '../morphology';
import { creatureFilm, societyFilm, type Film } from './films';
import { createChoiceMotion } from './choiceMotion.ts';
import type { Course } from './paths';
import { outcome, type Horizon } from './horizons';
import { cityDuration, epilogue, legacyEnding } from './civilizationLegacy';
import { communityOptions, mindOptions, settlementOptions } from './scoreRecovery';
import { meet, socialStory, traits } from './community';
import { societyStrategy, foundationStrategy, cultureStrategy, livingStrategies, fateStrategies, previewVictory, type EpisodeNumber, type Preview } from './preview';
import { firstSettlement, foundationStory, resources } from './foundation';
import { cityPlan, settlementPlan } from './settlements';
import { awaken, faculties, curriculum, learn, mindPath, relations, type Mind, type MindEnding } from './mind.ts';
import type { AftermathScene } from './aftermath.ts';
import { chemistryStrategy, discoversLife, inhabitedWorld, playableSystem } from './lifeChance.ts';
import { novaSteps, novaTurn, novaOutcome } from './supernova.ts';
import { stellarEnding, remainingTime } from './stars.ts';
import { movementStep } from '../scenarios/movement.ts';
import type { LostCity } from '../render/incident';
import { saveProgress, report, type Progress, type Report } from './progress.ts';
import { batch, createEffect, createSignal, createMemo, onCleanup, onMount } from 'solid-js';
import { seaLevel, generateWorld, systemAt, startingConditions, atmosphere, orbitalCollision } from '../world.ts';
import { splitPrompt } from '../presentation.ts';
import { planetRoutes, steps } from '../scenarios/chemistry.ts';
import { cellStrategy, creatureStrategy } from './flightCheck.ts';
import { anatomyPath, bodyTurn, cellTurns, colonyTurn, evolutionFor, feedingGrounds, successionTurn, survivorChoices } from '../scenarios/evolution.ts';
import { biologyRoutes } from '../scenarios/biology.ts';
import type { Stat, Stats, Choice, Step, Difficulty, Era, View } from './types.ts';
import { chemistryStats, biologyStats, biologyStatsAt, planetNames } from './indicators.ts';
import { initialPopulation, inheritedTraits, resolveTurn, waitingChoice } from './turn.ts';

export function createGame(preview: Preview, saved?: Progress, initialDifficulty: Difficulty = saved?.difficulty ?? 'normal') {
  const [difficulty, setDifficulty] = createSignal(initialDifficulty);
  const { episode: previewEpisode, result: previewResult } = preview;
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
    setLast({ ...report(label, note, duration, list.map(s => s.short), list.map(s => stats()[s.id]), list.map(s => next[s.id]), advice, current().title),
      mode });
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
  const [origin, setOrigin] = createSignal(saved?.origin ?? (previewEpisode
    ? playableSystem(0, () => generateWorld(() => 0.5))
    : playableSystem()));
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
    return state && mind ? socialStory(state, mind) : [];
  });
  const settlements = createMemo(() => {
    const mind = heritage();
    return mind ? civilizationStory(foundationStory(settlementPlan(origin(), biology()).medium, mind, foundation()?.charter, creatureForm(origin(), biology())), mind, foundation()) : [];
  });
  const finalStory = createMemo(() => fate() && heritage() ? fateStory(fate()!, heritage()!) : []);
  const finalOptions = createMemo(() => fate() && screen() === 'civilization'
    ? settlementOptions(fate()!, finalStory(), rewardWindow(7, fate()!.choices.length), heritage()).map(o => ({ ...o, duration: cityDuration(foundation()) })) : []);
  const socialOptions = createMemo(() => screen() === 'community' && community() && heritage()
    ? communityOptions(community()!, heritage()!, rewardWindow(5, community()!.choices.length)) : []);
  const townOptions = createMemo(() => screen() === 'foundation' && foundation()
    ? settlementOptions(foundation()!, settlements(), rewardWindow(6, foundation()!.choices.length), heritage()) : []);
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
  function log(text: string, disaster?: string, milestone?: Milestone, loss?: number, legacy?: string) {
    setHistory(items => [...items, { text, age: age(), disaster, milestone, legacy, ...(disaster && loss !== undefined && { loss }) }]);
  }
  function chapter(key: keyof typeof msg.createGame.chapter) {
    setHistory(items => [...items, { text: msg.createGame.chapter[key], age: age(), chapter: key }]);
  }
  let mindEvents = saved?.mindEvents ?? rollMindEvents();
  const [run, setRun] = createSignal(1);
  const [panel, setPanel] = createSignal<'settings' | 'privacy' | 'bugReport' | 'about' | 'restart' | 'testing' | 'collection' | 'collectionIntro' | 'names'>();
  const [scene, setScene] = createSignal<
    View | Film | 'ocean' | 'organic' | 'shell' | 'division' | 'colony' | 'cell-encounter' | 'extinction'
  >();
  const [impact, setImpact] = createSignal<Impact>();
  const [beforeScene, setBeforeScene] = createSignal<AppearanceFrame>();
  const surface = createMemo(() => planetLife(origin(), decisions(), biology(), stats().ecosystem,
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
      window.scrollTo(0, 0);
    } else showChanges();
  }
  function playImpact(kind: Impact) {
    if (reduced()) return;
    setImpact(kind);
    setScene('planet');
    sceneTimer = window.setTimeout(finishScene, 3000);
  }
  function playChange(before: AppearanceFrame, special?: 'ocean' | 'organic' | 'shell' | 'division' | 'colony') {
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
      const film = creatureFilm(stepIndex() - cellTurns, biology()[11]);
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
    sceneTimer = window.setTimeout(finishScene, 3000);
  }
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function startEpisode() {
    if (goal() === 3) {
      playEffect('species');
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
      setLineage(items => items.map((record, i) => i === successionTurn - 1
        ? { ...record, successor: { ...event.successor, previousName: nameOverrides().species } } : record));
      setNameOverrides(({ species, ...others }) => others);
      log(event.story, msg.hazards.catastrophe, 'evolution');
      setLast(undefined);
      window.scrollTo(0, 0);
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
    checkpoint = snapshot(1);
    setGoal(1);
    setSelection(null);
    window.scrollTo(0, 0);
  }
  const activeStats = createMemo(() => (episode() === 1 ? chemistryStats : biologyStatsAt(activeSteps(), stepIndex())));
  const baseStep = createMemo(() => {
    const step = activeSteps()[stepIndex()] ?? activeSteps()[activeSteps().length - 1];
    return episode() === 2 ? adaptedStep(movementStep(step, origin(), biology()), activeChoices()) : step;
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

  function advanceTime(duration: number, chapter: EpisodeNumber, label: string) {
    const world = planet();
    const next = Math.min(world.lifetime, Math.round((age() + duration) * 1e6) / 1e6);
    setAge(next);
    if (next >= world.lifetime) {
      setLast({label, event: msg.createGame.starFades, note: '', duration: world.remaining, changes: [], advice: msg.createGame.advice});
      const ending = stellarEnding(world.star, chapter);
      log(formatText(msg.createGame.fading, { ending }), msg.hazards.catastrophe);
      setDeathCause(ending);
      window.scrollTo(0, 0);
      return false;
    }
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
      window.scrollTo(0, 0);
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
    const index = current().choices.indexOf(choice);
    const slot = index < 0 ? current().choices.length : index;
    setHint(undefined);
    motion.play(slot, choiceDeltas(slot), () => applyChoice(choice));
  }

  function applyChoice(choice: Choice) {
    if (screen() !== 'game' || rupture() || scene() || deathCause() || catastrophe() || rare()) return;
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
    if (!advanceTime(result.elapsed, current().chapter ?? episode(), choice.label)) return;
    const { reason } = result;
    record(choice.label, result.legacy ? choice.note + ' ' + result.legacy : choice.note, result.elapsed, result.stats,
      reason ? retryAdvice(result.art, episode(), indexBefore, alternative) : undefined);
    if (episode() === 2 && !reason) recordLineage(current(), choice, result.stats.intellect);
    setDecisions(result.chemistry);
    setBiology(successor() ? [...biologyChoices(), result.biology.at(-1)!] : result.biology);
    setStats(result.stats);
    const cometImpact = collision === 'comet' || (collision === 'fragments' && before.era === 'comet');
    if (reason) {
      setFailureArt(result.art);
      setSurvived(result.survived);
      const film = !result.survived && biologicalDefeat(current().chapter ?? episode(), indexBefore, result.art);
      if (result.early || (film && !collision)) {
        if (result.early) setLast({ ...last()!, early: true });
        setDeathCause(reason);
        window.scrollTo(0, 0);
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
          window.scrollTo(0, 0);
        }, 1650);
      } else {
        setDeathCause(reason);
        window.scrollTo(0, 0);
      }
      return;
    }
    if (current().chapter === 2 && indexBefore === bodyTurn) {
      setScreen('organism');
      window.scrollTo(0, 0);
    } else if (stepIndex() + 1 >= activeSteps().length) {
      setScreen(episode() === 1 ? 'legacy' : 'ending');
      window.scrollTo(0, 0);
    } else {
      setStepIndex(stepIndex() + 1);
      recordSystemEvents();
      const moment =
        episode() === 2
          ? indexBefore === (splitBiology() ? colonyTurn : 0)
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
      if (moment === 'division') playEffect('division');
      if (episode() === 1 && indexBefore === 23 && decisions()[23] === 2) playEffect('mutation');
      // Finish the impact before showing a question about a different subject.
      if (collision && !reduced()) playImpact(collision);
      else playChange(before, moment);
    }
  }

  function recordSystemEvents(replaying = false) {
    const events = planet().events;
    if (!replaying && events.includes(orbitalCollision)) playEffect('collision');
    for (const text of events) log(formatText(msg.createGame.system, { event: text }), text === orbitalCollision ? msg.hazards.catastrophe : undefined);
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
  function snapshot(number: EpisodeNumber) {
    return {
      number,
      stats: stats(),
      age: age(),
      history: history(),
      decisions: decisions(),
      biology: biologyChoices(),
      index: stepIndex(),
    };
  }
  let checkpoint: ReturnType<typeof snapshot> | undefined;
  function retryEpisode() {
    const start = checkpoint;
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
      if (start.number === 7) prepareFate();
      if (start.number === 5) setCommunity(initialCommunity(heritage()!));
      if (start.number === 6) setFoundation(initialFoundation());
      setScreen(start.number === 7 ? 'civilization' : start.number === 6 ? 'foundation' :
        start.number === 5 ? 'community' : start.number === 4 ? 'mind' : 'game');
      setGoal(start.number);
    });
    window.scrollTo(0, 0);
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
    checkpoint = undefined;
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
    setSplitBiology(true);
    setEpisode(1);
    setSelection(mode === 'change' ? 'planet' : 'system');
    setOrigin(next);
    if (mode !== 'search') window.scrollTo(0, 0);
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
    window.scrollTo(0, 0);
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
    checkpoint = snapshot(2);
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
    checkpoint = snapshot(3);
    setGoal(3);
    setScreen('game');
    window.scrollTo(0, 0);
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
    replay(cellStrategy);
    if (previewEpisode === 2) return showSummary('organism');

    beginCreatures();
    if (previewEpisode === 3 && !previewResult) return;
    replay(creatureStrategy);
    if (previewEpisode === 3) return showSummary('ending');

    setShownAge(age());
    beginMind();
    if (previewEpisode === 4 && !previewResult) return;
    let m = initialMind();
    const lessons = mindCurriculum(m);
    for (const i of lessons.keys()) {
      const lesson = culturalLessons(lessons, m)[i];
      const result = learn(m, lesson, Number(cultureStrategy[i]) - 1, i === lessons.length - 1);
      log(lesson.title + ' · ' + result.label + ' — ' + result.outcome, mindDisaster(lesson), lesson.event === 'visitors' || milestones.includes(i) ? 'decision' : undefined,
        losses(m.scores, result.next.scores), lesson.legacy?.response === result.next.choices[i] ? lesson.legacy?.note : undefined);
      if (result.failure || !advanceTime(result.duration, 4, result.label)) throw new Error('Mind preview failed');
      m = result.next;
    }
    if (previewEpisode === 4) {
      setMind(m);
      return showSummary('mind');
    }

    beginCommunity(m);
    if (previewEpisode === 5 && !previewResult) return;
    for (const key of societyStrategy) applyCommunity(Number(key) - 1);
    if (previewEpisode === 5) return showSummary('community');
    beginFoundation();
    if (previewEpisode === 6 && !previewResult) return;
    for (const key of preview.way ? livingStrategies[preview.way] : foundationStrategy) applySettlement(Number(key) - 1);
    if (previewEpisode === 6) return showSummary('foundation');
    beginCivilization();
    if (preview.way && preview.destiny) {
      for (const key of fateStrategies[ambitions[preview.way].indexOf(preview.destiny)]) applyFate(Number(key) - 1);
      setGoal(undefined);
      return;
    }
    if (!previewResult || previewResult === 'complete') return;
    const { society, entries } = previewVictory(planet(), stats(), biology(), m, previewResult, foundation(), preview.alternate, preview.future);
    setCity({ society, reserves: 0, launch: false });
    setCivilTurns(entries.length);
    for (const entry of entries) {
      log(entry.text, entry.disaster, entry.milestone, entry.loss);
      if (!advanceTime(cityDuration(foundation()), 7, previewResult)) throw new Error('Civilization preview failed');
    }
    setGoal(undefined);
    finishCivilization(true, outcome(society), undefined, society.horizon, society.course, preview.alternate, preview.future);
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
      if (offset > 0) recordSystemEvents(true);
      const result = resolveTurn(
        {
          episode: episode(),
          world: planet(),
          step,
          stats: stats(),
          chemistry: decisions(),
          biology: biologyChoices(),
        },
        step.choices[Number(keys[offset]) - 1],
      );
      if (result.reason) throw new Error(result.reason);
      setDecisions(result.chemistry);
      setBiology(result.biology);
      const loss = losses(activeStats().map(s => stats()[s.id]), activeStats().map(s => result.stats[s.id]));
      setStats(result.stats);
      const impact = impactFor(origin().kind, episode(), index, step.era, Number(keys[offset]) - 1);
      log(result.entry, evolutionDisaster(step, impact), evolutionMilestone(step, episode(), index), loss, result.legacy);
      if (!advanceTime(result.elapsed, step.chapter ?? episode(), step.title)) throw new Error('Evolution preview failed');
      if (episode() === 2) recordLineage(step, step.choices[Number(keys[offset]) - 1], result.stats.intellect);
    }
  }

  function mindCurriculum(m: Mind) {
    const marine = m.habitat === 'water' || origin().biosphere === 'ocean' || seaLevel(origin(), decisions()) >= .65;
    const steps = curriculum(m.path, origin().kind, m.isolated, !!m.expanded, mindEvents, marine);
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
    return { ...state, sense: inheritedSense(biology()), habitat: creatureHabitat(origin(), biology()), scores: inheritedScores(state.scores, history(), 4), isolated: alone,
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
    checkpoint = snapshot(4);
    setGoal(4);
    window.scrollTo(0, 0);
  }
  function loseMind(reason: string, extinct: boolean, ending: MindEnding) {
    setMindEnding(ending);
    setSurvived(!extinct);
    setFailureArt(extinct ? 'famine' : 'extinction');
    setDeathCause(reason);
    log(reason);
    window.scrollTo(0, 0);
  }
  function beginCommunity(m: Mind) {
    resetChapter();
    setHeritage(m);
    setCommunity(initialCommunity(m));
    clearEffects();
    log(relations(m));
    chapter('society');
    setScreen('community');
    checkpoint = snapshot(5);
    setGoal(5);
    window.scrollTo(0, 0);
  }

  function applyCommunity(choice: number) {
    const state = community();
    if (!state || scene() || deathCause() || screen() !== 'community') return;
    const step = meetings()[state.choices.length];
    if (!step) return;
    const turn = socialOptions()[choice];
    if (!advanceTime(turn.duration, 5, turn.label)) return;
    const note = turn.note + (turn.failure ? '' : news(heritage()!, epoch(heritage()!, turn.next.choices.length)));
    const entry = report(turn.label, note, turn.duration, traits, state.scores, turn.next.scores, turn.advice, step.title);
    setLast({ ...entry, early: turn.early, mode: msg.tabs.society });
    log(step.title + ' · ' + turn.label + ' — ' + note, step.danger,
      [0, 4, 7, 9, 11, 12, 15].includes(state.choices.length) ? 'decision' : undefined, losses(state.scores, turn.next.scores));
    setCommunity(turn.next);
    if (turn.failure) {
      setSurvived(true);
      setDeathCause(turn.failure);
      log(turn.failure);
    } else if (!goal() && !reduced()) {
      // Preview replays run while the episode goal is still open.
      setScene(societyFilm(turn.next.choices));
    }
    if (turn.failure || turn.next.choices.length === meetings().length) window.scrollTo(0, 0);
  }

  function beginFoundation() {
    resetChapter();
    setFoundation(initialFoundation());
    clearEffects();
    chapter('civilization');
    setScreen('foundation');
    checkpoint = snapshot(6);
    setGoal(6);
    window.scrollTo(0, 0);
  }

  function applySettlement(choice: number) {
    const state = foundation();
    if (!state || scene() || deathCause() || screen() !== 'foundation') return;
    const step = settlements()[state.choices.length];
    if (!step) return;
    const turn = townOptions()[choice];
    if (!advanceTime(turn.duration, 6, turn.label)) return;
    const note = turn.note + (turn.failure ? '' : news(heritage()!, epoch(heritage()!, undefined, turn.next.choices.length)));
    const entry = report(turn.label, note, turn.duration, resources, state.scores, turn.next.scores, turn.advice, step.title);
    setLast({ ...entry, early: turn.early, mode: msg.tabs.settlements });
    log(step.title + ' · ' + turn.label + ' — ' + note, turn.warning ? msg.regroup.title : step.danger,
      [0, 1, 2, 13, 15].includes(state.choices.length) ? 'decision' : undefined, losses(state.scores, turn.next.scores), turn.warning);
    setFoundation(turn.next);
    if (turn.failure) {
      setSurvived(true);
      setDeathCause(turn.failure);
      log(turn.failure);
    } else if (turn.film && !goal() && !reduced()) {
      setScene(turn.film);
    }
    if (turn.failure || turn.next.choices.length === settlements().length) window.scrollTo(0, 0);
  }

  function prepareFate() {
    const path = livingWay(foundation());
    if (!path) return;
    const state = startFate(foundation()!, path, heritage()!);
    setFate({ ...state, scores: inheritedScores(state.scores, history(), 7) });
  }
  function applyFate(choice: number) {
    const state = fate();
    if (!state || screen() !== 'civilization') return;
    const i = state.choices.length, step = finalStory()[i];
    const turn = finalOptions()[choice];
    if (!turn || !step || (i === 0 && choice === 3)) return;
    if (!advanceTime(turn.duration, 7, turn.label)) return;
    setCivilTurns(i + 1);
    const next = { ...turn.next, path: state.path };
    const note = turn.note + (turn.failure ? '' : news(heritage()!, epoch(heritage()!, undefined, undefined, next.choices.length)));
    setLast({ ...report(turn.label, note, turn.duration, resources, state.scores, next.scores,
      turn.advice, step.title), early: turn.early, mode: msg.tabs.settlements });
    log(step.title + ' · ' + turn.label + ' — ' + note, turn.warning ? msg.regroup.title : step.danger,
      !i || i === finalStory().length - 1 ? 'decision' : undefined, losses(state.scores, next.scores), turn.warning);
    setFate(next);
    if (turn.failure) finishCivilization(false, turn.failure);
    else if (next.choices.length === finalStory().length && !finalCouncil())
      resolveFate();
  }
  const futures = () => possibleFutures(history());
  function finalCouncil() {
    return screen() === 'civilization' && fate() && fate()!.choices.length === finalStory().length && futures().length > 0;
  }
  function resolveFate(selected?: Future) {
    const state = fate();
    if (!state || screen() !== 'civilization' || state.choices.length !== finalStory().length ||
        (selected && !futures().includes(selected))) return;
    finishCivilization(true, msg.culture.destinies[ambition(state)].text, undefined, undefined, undefined, undefined, selected);
  }
  function beginCivilization() {
    resetChapter();
    setLostCity(undefined);
    prepareFate();
    clearEffects();
    chapter('space');
    setScreen('civilization');
    checkpoint = snapshot(7);
    setGoal(7);
    window.scrollTo(0, 0);
  }
  function finishCivilization(success: boolean, reason: string, lost?: LostCity, route?: Horizon, policy?: Course, variant?: Alternate, selected?: Future) {
    setFuture(success ? selected : undefined);
    setAlternate(success ? variant : undefined);
    setCourse(policy ?? lost?.society.course);
    setHorizon(route ?? lost?.society.horizon ?? 'flight');
    setLostCity(lost);
    const ending = success && route ? (variant ? msg.alternate[variant] : legacyEnding(foundation(), route)) : undefined;
    if (success && selected) log(msg.futures[selected].title + ' · ' + msg.futures[selected].text, undefined, 'decision');
    else log(success && !fate() ? epilogue(heritage(), foundation(), ending?.text ?? reason, creatureForm(origin(), biology())) : reason);
    setScreen(success ? 'flight' : 'stranded');
    window.scrollTo(0, 0);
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
  function encounterId(number: EpisodeNumber, turn: number, path: number[], journal: JournalRecord[], project = city()?.society.horizon) {
    const living = number === 7 && !!fate();
    const memory = turn === heritageTurn(number, living);
    const story = !memory ? undefined : number === 5 ? societyEvent(origin(), biology(), heritage()!.path)
      : number === 6 ? past()?.id : living ? 'oldSun' : project === 'contact' ? 'deepSignal' : 'orbitalView';
    if (story && journal.some(({ encounter: e }) => e?.id === story || (e?.episode === number && e.turn === turn))) return;
    return story ?? questAt(origin(), number, turn, journal) ?? (!living &&
      discoveryAt(origin(), number, turn, path, journal, creatureHabitat(origin(), biology()) === 'air'));
  }
  function rewardWindow(number: EpisodeNumber, turn: number, journal = history()): number | RewardWindow {
    const living = number === 7 && !!fate();
    const at = nextEncounter(origin(), number, turn, living);
    if (!Number.isFinite(at)) return Infinity;
    return {
      at, until: nextEncounter(origin(), number, at, living),
      // A regular discovery gives five points. Deferring it for the
      // continuation gives six instead of claiming both rewards.
      bonus: number === 4 ? (Number.isFinite(nextDiscovery(origin(), number, at)) ? 10 : 6) : undefined,
      follow(choices, option) {
        const id = encounterId(number, at, choices, journal);
        // All reserve distributions follow the same discovery response.
        const choice = number === 7 && at === heritageTurn(7, living)
          ? Math.floor(option / reserveOutcomes([0,0,0,0], living).length) : option;
        const next = id ? [...journal, { text: '', encounter: { episode: number, turn: at, id, choice } }] : journal;
        return rewardWindow(number, at, next);
      },
      alternatives(scores, choices, project) {
        const id = encounterId(number, at, choices, journal, project);
        if (!id) return [scores];
        const rewards = discoveryOptions(id, scores, [], Number.isFinite(nextDiscovery(origin(), number, at)), living)
          .map(reward => rewardedScores(scores, reward));
        return number === 7 && at === heritageTurn(7, living)
          ? rewards.flatMap(values => reserveOutcomes(values, living)) : rewards;
      },
    };
  }
  // Stop between turns, once any film or impact has finished. The journal lives
  // in the checkpoint, so reloading cannot award a discovery twice.
  const rare = createMemo(() => {
    if (goal() || selecting() || scene() || deathCause() || rupture() || pendingDeath() || isNova()) return;
    const page = screen();
    const number: EpisodeNumber | undefined = page === 'game' ? current().chapter ?? episode()
      : page === 'mind' ? 4 : page === 'community' ? 5 : page === 'foundation' ? 6 : page === 'civilization' ? 7 : undefined;
    if (!number || (number === 2 && !splitBiology()) || (number === 4 && !mind()?.expanded)) return;
    const town = city()?.society;
    const state = number === 4 ? mind() : number === 5 ? community() : number === 6 ? foundation() : undefined;
    const path = state?.choices ?? (number === 7 ? town?.path ?? [] : number === 1 ? decisions() : number === 2 ? biologyChoices() : biology());
    const turn = number === 7 ? civilTurns() : state ? path.length : stepIndex() - (number === 3 ? cellTurns : 0);
    const living = number === 7 && !!fate();
    const recollection = number === 6 && turn === heritageTurn(number) ? past() : undefined;
    const id = encounterId(number, turn, path, history());
    if (!id) return;
    const meters = number === 1 ? chemistryStats : biologyStats;
    const scores = living ? fate()!.scores : state?.scores ?? town?.levels ?? meters.map(({ id }) => stats()[id]);
    const labels = number === 4 ? faculties : number === 5 ? traits : number === 6 || living ? resources : number === 7 ? domains : meters.map(s => s.short);
    const canDefer = Number.isFinite(nextDiscovery(origin(), number, turn));
    const options = discoveryOptions(id, scores, labels, canDefer, living);
    const blocked = options.map((reward, choice) => {
      const journal: JournalRecord[] = [...history(), { text: '', age: age(), encounter: { episode: number, turn, id, choice } }];
      const after = rewardedScores(scores, reward);
      if (number <= 3) {
        const before = { ...stats() };
        meters.forEach((meter, i) => { before[meter.id] = after[i]; });
        return forecastTurns(before, journal).every(result => !!result.reason);
      }
      const window = rewardWindow(number, turn, journal);
      if (number === 4 && mind()) {
        const m = { ...mind()!, scores: after };
        return mindOptions(m, culturalLessons(mindCurriculum(m), m), window).every(o => !!o.failure);
      }
      if (number === 5 && community())
        return communityOptions({ ...community()!, scores: after }, heritage()!, window).every(o => !!o.failure);
      if (number === 7) {
        const choices = turn === heritageTurn(7, living) ? reserveOutcomes(after, living) : [after];
        return choices.every(scores => !canContinueFinal(scores, window));
      }
      if (number === 6)
        return settlementOptions({ ...foundation()!, scores: after }, settlements(), window).every(o => !!o.failure);
      return false;
    });
    return { id, number, turn, other: recollection?.other, name: recollection?.name, options,
      blocked: blocked.every(Boolean) ? [] : blocked } as const;
  });
  function acceptDiscovery(choice: number) {
    const event = rare();
    const reward = event?.options[choice];
    if (!event || !reward || event.blocked[choice]) return;
    const { id, number, turn } = event;
    batch(() => {
      setHistory(items => [...items, { text: msg.rare[id].title + ' · ' + reward.label + ' — ' + reward.note + ' ' + discoveryEffect(reward),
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
  if (previewEpisode) startPreview();
  if (saved) {
    checkpoint = saved.checkpoint;
    setSelection(null);
    setEpisode(saved.episode);
    setStepIndex(saved.index);
    setObservation(subject());
    setStats(saved.stats);
    setAge(saved.age);
    setShownAge(saved.age);
    setDecisions(saved.decisions);
    setBiology(saved.biology);
    setLineage(saved.lineage);
    setHistory(saved.history);
    setRun(saved.run);
    setMind(saved.mind);
    setHeritage(saved.heritage);
    setCommunity(saved.community);
    setFoundation(saved.foundation);
    setFate(saved.fate);
    setCity(saved.city);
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
  if (!previewEpisode) createEffect(() => {
    const page = screen();
    if (page === 'flight' || selecting()) {
      if (page === 'flight' || run() > 1) setSaveError(!saveProgress());
      return;
    }
    if (!checkpoint) return;
    setSaveError(!saveProgress({
      language: msg.prologue.storage.language,
      ...snapshot(checkpoint.number), checkpoint, names: nameOverrides(), difficulty: difficulty(), origin: origin(), episode: episode(), splitBiology: splitBiology(), screen: page,
      goal: goal(), run: run(), mindEvents, mind: mind(), heritage: heritage(), community: community(), foundation: foundation(), fate: fate(), city: city(), civilTurns: civilTurns(),
      last: last(), death: deathCause() ?? rupture()?.reason ?? pendingDeath(), survived: survived(),
      art: failureArt(), mindEnding: mindEnding(), lost: lostCity(), lineage: lineage(),
    }));
  });
  return {
    names, visibleNames, defaultNames, rename,
    get showForecasts() { return difficulty() !== 'hard'; },
    episodeElapsed: () => age() - (checkpoint?.age ?? origin().initialAge),
    mindEvents: () => mindEvents,
    last, setLast, lineage, mind, setMind, city, setCity, saveError,
    activeSteps, rare, acceptDiscovery, tradition, finishTradition, reserveAtRisk,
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
    startEpisode,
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
    loseMind,
    spendMindTime: (duration: number, label: string) => advanceTime(duration, 4, label),
    communityOptions: socialOptions, settlementOptions: townOptions,
    community, meetings, beginCommunity, applyCommunity,
    fate, finalStory, finalOptions, applyFate,
    foundation, settlements, beginFoundation, applySettlement, beginCivilization,
    lostCity,
    horizon, alternate, future, finalCouncil, futures, resolveFate,
    course,
    civilTurns,
    finishCivilization,
    spendCivilizationTime: (label: string) => {
      setCivilTurns(n => n + 1);
      return advanceTime(cityDuration(foundation()), 7, label);
    },
    subject,
    setObservation,
    lifeView,
    view,
    planetEra,
    log,
  };
}
export type Game = ReturnType<typeof createGame>;
