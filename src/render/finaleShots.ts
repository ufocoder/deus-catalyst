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

export function shotsFor(scene: Ending, world: System, orbitalCity = false): Shot[] {
  if (scene === 'flight') {
    const shots: Shot[] = flightShots(world);
    if (orbitalCity)
      shots.push({
        ...msg.finaleScenes.orbitalCity,
        duration: 12,
        stillTime: 9,
        smooth: true,
        paint: cityInOrbit,
      });
    return shots;
  }
  if (scene === 'contact') return contactShots;
  if (scene === 'seeds') return seedShots;
  if (scene === 'machines') return machineShots;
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
