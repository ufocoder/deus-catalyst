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
import { machineShots } from './machineShots.ts';
import { seedShots } from './seedShots.ts';
import { flightShots } from './flightShots.ts';
import { digitalCaptions, digitalScene } from './digital.ts';
import { crossing, wandererCaptions, wandererScene } from './wanderers.ts';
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
};

const names = msg.finaleScenes;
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

const contactShots = [
  {
    name: msg.finale.skyReply,
    caption: projects.contact.caption,
    duration: 9,
    stillTime: 6,
    paint: firstContact,
  },
  {
    name: msg.finale.firstWord,
    caption: msg.finale.octopus,
    duration: 18,
    stillTime: 11,
    paint: firstWord,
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

const wildScenes: Record<Destiny, PixelScene> = {
  garden: rareBloom, living: recovery, seeds: hatching, alliance: nursery,
  sleep: awakening, watch: prediction, merge: dream, planetMind: stormMemory,
};

export function natureShots(id: Destiny): Shot[] {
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

export function shotsFor(scene: Ending, world: System, legacy = false, biology: readonly number[] = []): Shot[] {
  if (scene === 'flight') {
    const shots = flightShots(world);
    return legacy ? closeWith(shots, names.orbitalCity, cityInOrbit, 12, 9) : shots;
  }
  if (scene === 'contact') return legacy ? closeWith(contactShots, names.echo, commonWord, 14, 11) : contactShots;
  if (scene === 'seeds') return legacy ? closeWith(seedShots, names.lagoon, lagoon, 13, 10) : seedShots;
  if (scene === 'machines') return legacy ? closeWith(machineShots, names.blueprint, blueprint, 12, 9) : machineShots;
  if (scene === 'wanderers') {
    const form = wandererScene(world, biology);
    const caption = form === 'wanderers' ? projects.wanderers.caption : wandererCaptions[form];
    const family = { name: names.sails, caption, duration: 10, stillTime: 6 };
    if (legacy) return closeWith([family], names.crossing, crossing(form), 14, 8);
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
    return scene === 'garden' ? [extra, original] : [original, extra];
  }
  return [];
}
