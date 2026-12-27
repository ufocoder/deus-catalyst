import { sceneMedium, type Medium } from '../game/settlements.ts';
import type { Future } from '../game/heritage.ts';
import type { StoryArt } from './heritage.ts';
import type { Cast, PerformanceScene } from './epilogueStage.ts';
import { engrave, rediscover } from './tabletEpilogues.ts';
import { festival, workshop } from './cityEpilogues.ts';
import { observers, rewild, wardens } from './habitatEpilogues.ts';
import type { Destiny } from '../game/civilizations.ts';
import { rareBloom, hatching, nursery, dream } from './wildEpilogues.ts';
import { coastline, awakening, recovery, prediction, stormMemory } from './valleyEpilogues.ts';
import { refuge, shipyard, departure } from './orbitEpilogues.ts';
import { digitalEpilogues } from './digitalEpilogues.ts';
import { msg } from '../locales/index.ts';
import { projects } from '../game/horizons.ts';
import type { System } from '../world.ts';
import type { Ending } from './finale.ts';
import type { PixelScene } from './pixelScene.ts';
import { isAlternate } from '../game/alternateEndings.ts';
import { alternateScenes } from './alternate.ts';
import { cityInOrbit } from './orbitalScenes.ts';
import { firstDivision } from './vesicle.ts';
import { moonSong, starChart } from './epilogueScenes.ts';
import { firstContact } from './contact.ts';
import { firstWord } from './firstWord.ts';
import { rhythm, secondVoice, twoWorlds } from './contactSignals.ts';
import { barredWorkshop, controlledWorld, lockdown } from './lastOrder.ts';
import { boarding, ascent, wings, dawn } from './livingArks.ts';
import { metamorphosis, unfurl, firstBrood } from './starborn.ts';
import { machineShots } from './machineShots.ts';
import { seedShots } from './seedShots.ts';
import { flightShots } from './flightShots.ts';
import { digitalCaptions, digitalScene } from './digital.ts';
import { crossing, sailingFamily, wandererCaptions, wandererScene } from './wanderers.ts';
import { blueprint, commonWord } from './legacySignals.ts';
import { lagoon, memoryDawn } from './legacyLandscapes.ts';

// Times are in seconds. Let a complete transmission or launch finish before advancing.
export type Shot = {
  name: string;
  caption: string;
  duration: number;
  stillTime: number;
  smooth?: boolean;
  paint?: PixelScene;
  perform?: PerformanceScene;
  heritage?: StoryArt;
};

const names = msg.finaleScenes;
const openings: Record<Future, Pick<Shot, 'name' | 'caption' | 'heritage' | 'paint'>> = {
  rewild: { name: msg.council.growth, caption: msg.council.city, heritage: 'growth' },
  peers: { name: msg.rare.allyReturns.title, caption: msg.rare.allyReturns.caption, heritage: 'allyReturns' },
  wardens: { name: msg.rare.birthplace.title, caption: msg.council.reserve, paint: lagoon },
  dawn: { name: msg.council.archive, caption: msg.council.ruins, heritage: 'ruins' },
  observers: { name: msg.council.watch, caption: msg.futures.observers.caption, heritage: 'observers' },
};

export function futureShots(id: Future, medium: Medium = 'land'): Shot[] {
  const opening: Shot = { ...openings[id], duration: 7, stillTime: 5.5, smooth: true };
  const outcome: Shot = {
    name: id === 'dawn' ? msg.council.inheritors : msg.futures[id].title,
    caption: id === 'observers' ? msg.rare.birthplace.caption : msg.futures[id].caption,
    duration: 8,
    stillTime: 6,
    smooth: true,
    heritage: id === 'observers' ? 'birthplace' : id,
  };
  switch (id) {
    case 'dawn':
      return [
        { ...names.engrave, duration: 10, stillTime: 6.1, smooth: true, perform: engrave },
        opening,
        outcome,
        { ...names.rediscover, duration: 12, stillTime: 8.5, smooth: true, perform: rediscover },
      ];
    case 'observers':
      return [opening, { ...names.observers, duration: 11, stillTime: 8.9, smooth: true, perform: observers }, outcome];
    case 'wardens':
      if (medium !== 'land') {
        opening.paint = hatching;
        opening.caption = names.wild.seeds.caption;
      }
      return [opening, outcome, { ...names.wardens, duration: 11, stillTime: 5.7, smooth: true, perform: wardens }];
    case 'peers':
      return [opening, outcome, { ...names.festival, duration: 11, stillTime: 7.1, smooth: true, paint: festival(medium) }];
    case 'rewild':
      return [opening, outcome, { ...names.rewild, duration: 11, stillTime: 6, smooth: true, perform: rewild }];
  }
}

const chapters = {
  planetMind: [names.relayWorld, { ...names.shore, duration: 12, stillTime: 10, paint: coastline }],
  engineers: [names.collectors, { ...names.dock, duration: 12, stillTime: 9, paint: shipyard }],
  garden: [names.orbitalGarden, { ...names.habitat, duration: 11, stillTime: 7, paint: refuge }],
  heirs: [names.landing, { ...names.song, duration: 12, stillTime: 8, paint: moonSong }],
  cycle: [
    names.probes,
    { ...names.division, duration: 12, stillTime: 9, paint: firstDivision },
  ],
  network: [names.relay, { ...names.chart, duration: 11, stillTime: 8, paint: starChart }],
} as const;

const contactShots: Shot[] = [
  {
    name: msg.finale.skyReply,
    caption: projects.contact.caption,
    duration: 9,
    stillTime: 6,
    paint: firstContact,
  },
  {
    name: msg.finale.firstWord,
    caption: msg.finale.firstWordCaption,
    duration: 18,
    stillTime: 10.4,
    perform: firstWord,
    smooth: true,
  },
  {
    name: msg.finale.rhythm,
    caption: msg.finale.antenna,
    duration: 17,
    stillTime: 10.5,
    paint: rhythm,
  },
  {
    name: msg.finale.secondVoice,
    caption: msg.finale.telescope,
    duration: 17,
    stillTime: 12,
    paint: secondVoice,
  },
  {
    name: msg.finale.twoWorlds,
    caption: msg.finale.tower,
    duration: 15,
    stillTime: 9.3,
    paint: twoWorlds,
  },
];

function closeWith(shots: Shot[], text: { name: string; caption: string }, paint: PixelScene, duration: number, stillTime: number): Shot[] {
  return [...shots, { ...text, duration, stillTime, smooth: true, paint }];
}

export function natureShots(id: Destiny, medium: Medium = 'land'): Shot[] {
  if (id === 'starborn') {
    const scenes = msg.starborn.scenes;
    return [
      { ...scenes.change, perform: metamorphosis, duration: 9, stillTime: 3, smooth: true },
      { ...scenes.orbit, paint: unfurl, duration: 9, stillTime: 7, smooth: true },
      { ...scenes.birth, paint: firstBrood, duration: 11, stillTime: 8.65, smooth: true },
    ];
  }
  if (id === 'arks') {
    const scenes = msg.arks.scenes;
    return [
      { ...scenes.boarding, perform: boarding, duration: 9, stillTime: 2, smooth: true },
      { ...scenes.ascent, paint: ascent(medium), duration: 8, stillTime: 4, smooth: true },
      { ...scenes.wings, paint: wings, duration: 10, stillTime: 7, smooth: true },
      { ...scenes.dawn, paint: dawn, duration: 10, stillTime: 6, smooth: true },
    ];
  }
  const wildScenes: Record<Exclude<Destiny, 'arks' | 'starborn'>, PixelScene> = {
    garden: rareBloom, living: recovery(medium), seeds: hatching, alliance: nursery,
    sleep: awakening(medium), watch: prediction(medium), merge: dream, planetMind: stormMemory,
  };
  const { opening, name, caption } = names.wild[id];
  const portrait = {
    name: opening, caption: msg.culture.destinies[id].caption, duration: 10, stillTime: 5,
  };
  const detail = {
    name, caption, paint: wildScenes[id], smooth: true, duration: 12,
    stillTime: id === 'planetMind' ? 7 : id === 'living' ? 6 : 8.5,
  };
  return id === 'living' ? [detail, portrait] : [portrait, detail];
}

export function shotsFor(scene: Ending, world: System, legacy = false, biology: readonly number[] = [], cast?: Cast): Shot[] {
  if (scene === 'flight') {
    const shots = flightShots(world, sceneMedium(world, biology), biology[12]);
    return legacy ? closeWith(shots, names.orbitalCity, cityInOrbit, 12, 9) : shots;
  }
  if (scene === 'contact') return legacy ? closeWith(contactShots, names.echo, commonWord, 14, 11) : contactShots;
  if (scene === 'seeds') return legacy ? closeWith(seedShots, names.lagoon, lagoon, 13, 10) : seedShots;
  if (scene === 'lastOrder') {
    const medium = sceneMedium(world, biology);
    const text = msg.machineCouncil;
    return [
      { ...text.pulse, duration: 8, stillTime: 6, smooth: true, paint: controlledWorld(medium, world.terrainSeed, false) },
      { ...text.lockdown, duration: 9, stillTime: 7.5, smooth: true, paint: lockdown(medium) },
      { ...text.gate, duration: 9, stillTime: 6.3, smooth: true, perform: barredWorkshop },
      { ...text.ring, duration: 11, stillTime: 9, smooth: true, paint: controlledWorld(medium, world.terrainSeed, true) },
    ];
  }
  if (scene === 'machines') return legacy ? closeWith(machineShots, names.blueprint, blueprint, 12, 9) : machineShots;
  if (scene === 'wanderers') {
    const form = wandererScene(world, biology);
    const caption = form === 'wanderers' ? projects.wanderers.caption : wandererCaptions[form];
    const family = { name: names.sails, caption, duration: 10, stillTime: 6,
      ...(cast && { paint: sailingFamily(form, cast), smooth: true }) };
    if (legacy) return closeWith([family], names.crossing, crossing(form, cast), 14, 8);
    return [{ ...names.ancestors, duration: 11, stillTime: 6, paint: departure, smooth: true }, family];
  }
  if (scene === 'digital') {
    const form = digitalScene(world, biology);
    const opening = { name: names.network, caption: digitalCaptions[form], duration: 12, stillTime: 6 };
    if (legacy) return closeWith([opening], names.memory, memoryDawn, 14, 10);
    return closeWith([opening], names.digitalBirth[form], digitalEpilogues[form], 12, 9);
  }
  if (isAlternate(scene)) {
    const [name, detail] = chapters[scene];
    const original = {
      name,
      caption: msg.alternate[scene].caption,
      duration: scene === 'garden' ? 13 : 8,
      stillTime: 4,
      smooth: scene === 'heirs' || scene === 'garden' || scene === 'engineers',
      paint: alternateScenes[scene],
    };
    const extra = { ...detail, smooth: true };
    if (scene === 'heirs') {
      return [original, extra, { ...names.workshop, duration: 10, stillTime: 6.45, perform: workshop, smooth: true }];
    }
    return scene === 'garden' ? [extra, original] : [original, extra];
  }
  return [];
}
