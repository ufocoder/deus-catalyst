import { msg } from '../locales/index.ts';
import { projects } from '../game/horizons.ts';
import type { System } from '../world.ts';
import type { Ending } from './finale.ts';
import type { PixelScene } from './pixelScene.ts';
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
  heirs: [names.landing, { ...names.song, duration: 12, stillTime: 8, paint: moonSong }],
  cycle: [
    names.probes,
    { ...names.division, duration: 12, stillTime: 9, smooth: true, paint: firstDivision },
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

export function shotsFor(scene: Ending, world: System, legacy = false, biology: readonly number[] = []): Shot[] {
  if (scene === 'flight') {
    const shots = flightShots(world);
    return legacy ? closeWith(shots, names.orbitalCity, cityInOrbit, 12, 9) : shots;
  }
  if (scene === 'contact') return legacy ? closeWith(contactShots, names.echo, commonWord, 14, 11) : contactShots;
  if (scene === 'seeds') return legacy ? closeWith(seedShots, names.lagoon, lagoon, 13, 10) : seedShots;
  if (scene === 'machines') return legacy ? closeWith(machineShots, names.blueprint, blueprint, 12, 9) : machineShots;
  if (legacy && scene === 'wanderers') {
    const form = wandererScene(world, biology);
    const caption = form === 'wanderers' ? projects.wanderers.caption : wandererCaptions[form];
    return closeWith([{ name: names.sails, caption, duration: 10, stillTime: 6 }], names.crossing, crossing(form), 14, 8);
  }
  if (legacy && scene === 'digital') {
    const caption = digitalCaptions[digitalScene(world, biology)];
    return closeWith([{ name: names.network, caption, duration: 12, stillTime: 6 }], names.memory, memoryDawn, 14, 10);
  }
  if (scene === 'heirs' || scene === 'cycle' || scene === 'network') {
    const [opening, closing] = chapters[scene];
    return [
      {
        name: opening,
        caption: msg.alternate[scene].caption,
        duration: 8,
        stillTime: 4,
        smooth: scene === 'heirs',
        paint: alternateScenes[scene],
      },
      closing,
    ];
  }
  return [];
}
