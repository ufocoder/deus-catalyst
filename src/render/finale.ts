import { firstContact } from './contact';
import { firstWord } from './firstWord';
import { rhythm, secondVoice, twoWorlds } from './contactSignals';
import { machineShots } from './machineShots';
import { seedShots } from './seedShots';
import { flightShots } from './flightShots';
import { renderPixels } from './pixelScene';
import { launchBay } from './launchBay';
import { projects, type Horizon } from '../game/horizons';
import { animateHorizon } from './horizons';
import { settlement } from './settlement';
import type { MindEnding } from '../game/mind';
import type { Chemistry, Population } from '../game/types';
import type { System } from '../world';
import { creatureHabitat, specialization } from '../morphology';
import { scenery } from './scenery';
import { hash } from './noise';
import { pixelBrush } from './specimen';
import { paint } from './paint';
import { silhouette } from './habitat';

export type Ending = MindEnding | 'single' | 'reflex' | 'lineage' | 'teaching' | 'village' | Horizon;
export const captions: Record<Ending, string> = {
  memory: 'У расколотой плиты гаснут последние письмена. Рядом остались только детёныши.',
  language: 'Две семьи подают разные световые сигналы из своих убежищ.',
  split: 'Семьи расходятся по разные стороны пропасти.',
  adaptation: 'У заброшенной ловушки больше нет добычи.',
  scarcity: 'Буря уносит последние запасы пищи.',
  exhaustion: 'Опустевшие гнёзда среди увядших растений.',
  single: 'Разрозненные клетки дрейфуют в потоке.',
  reflex: 'Простое существо реагирует на вспышки света.',
  lineage: 'Отдельные поколения ищут пищу порознь.',
  teaching: 'Детёныши повторяют за взрослым путь к пище.',
  village: 'Зажигаются огни первого поселения.',
  flight: projects.flight.caption,
  contact: projects.contact.caption,
  digital: projects.digital.caption,
  seeds: projects.seeds.caption,
  machines: projects.machines.caption,
  wanderers: projects.wanderers.caption,
};

const contactShots = [
  { name: 'Ответ с неба', caption: captions.contact, stillTime: 6, paint: firstContact },
  {
    name: 'Первое слово',
    caption: 'Восьмирукое существо на берегу и светящийся образ лучевого над водой вместе рисуют созвездие.',
    stillTime: 11, paint: firstWord,
  },
  {
    name: 'Общий ритм',
    caption: 'Орбитальная антенна посылает два коротких импульса и один длинный. Далёкая звезда повторяет сигнал.',
    stillTime: 10.5, paint: rhythm,
  },
  {
    name: 'Второй голос',
    caption: 'Радиотелескоп поворачивается к звезде. Над заливом к бирюзовому сиянию присоединяется золотое, и в городе загораются окна.',
    stillTime: 12, paint: secondVoice,
  },
  {
    name: 'Два мира',
    caption: 'Вышка на ледяной планете посылает три импульса. На другой планете отвечают в том же ритме.',
    stillTime: 9.3, paint: twoWorlds,
  },
];

export function shotsFor(scene: Ending, world: System) {
  if (scene === 'flight') return flightShots(world);
  if (scene === 'contact') return contactShots;
  if (scene === 'seeds') return seedShots;
  if (scene === 'machines') return machineShots;
  return [];
}

const { sin, round, abs } = Math;
export function finale(
  c: CanvasRenderingContext2D,
  scene: Ending,
  w: System,
  chemistry: readonly number[],
  biology: readonly number[],
  stats: Chemistry & Population,
  extinct: boolean,
  stage = 10,
  shotIndex = 0,
) {
  const shot = shotsFor(scene, w)[shotIndex];
  if (shot?.paint) return renderPixels(c, shot.paint);
  if (scene === 'flight') return launchBay(c, w);
  if (scene === 'digital' || scene === 'seeds' || scene === 'wanderers')
    return animateHorizon(c, scene, w, biology);
  const env =
      (scene === 'single' || scene === 'reflex') && w.kind === 'rocky'
        ? 'water'
        : creatureHabitat(w, biology),
    water = env === 'water',
    air = env === 'air';
  const form = specialization(w, biology);
  const settled = env === 'land' || form === 'Шестиног' || form === 'Панцирник';
  const abandoned = scene === 'exhaustion' || scene === 'scarcity';
  const split = scene === 'split';
  const tint =
    scene === 'scarcity'
      ? 'violet'
      : scene === 'exhaustion'
        ? 'ember'
        : water
          ? w.kind === 'icy'
            ? 'glacier'
            : 'sea'
          : air
            ? 'violet'
            : 'ember';
  const seed = w.terrainSeed;
  const { box, oval, dot } = pixelBrush(c);
  const { sky, halo, mountain, mist, globe, field, shade } = scenery(c, seed);
  c.imageSmoothingEnabled = false;
  const offset = (400 - c.canvas.width) / 2;
  c.translate(-offset, 0);
  const ink = '#100e29',
    light = '#fff1be',
    gold = '#ffbc63',
    blue = '#6be8ff';
  const rand = (n: number) => hash(n, seed);
  function strand(x: number, y: number, u: number, v: number, color: string, size = 1) {
    const count = Math.ceil(Math.max(1, abs(u - x), abs(v - y)));
    for (let j = 0; j <= count; j++)
      box(x + ((u - x) * j) / count, y + ((v - y) * j) / count, size, size, color);
  }
  function floor(x: number, y: number, r: number) {
    const ramp = water
      ? ['#0b1331', '#14234c', '#225179', '#328f9b', '#81efd8']
      : ['#1b102d', '#3c1b42', '#773550', '#bd5b57', '#f8a968'];
    for (let i = -r; i <= r; i++) {
      const top = y + round((1 - Math.sqrt(1 - (i / r) ** 2)) * 9) + round(rand(i) * 2);
      const depth = air ? 8 + (1 - abs(i) / r) * 18 : 180 - top;
      for (let j = 0; j < depth; j++) {
        const level = field((x + i) / 12, (j + i * 0.25) / 8) * 4 - j / 8 + (j < 2 ? 2 : 0);
        box(x + i, top + j, 1, 1, shade(i, j, ramp, level));
      }
    }
  }
  function grove(x: number, y: number, h: number) {
    for (let j = 0; j < h; j++) {
      const u = x + sin(j * 0.14 + x) * j * 0.19;
      box(u, y - j, 2, 2, '#192442');
      if (j % 5 === 0) {
        const sign = j % 2 ? 1 : -1;
        for (let k = 0; k < 8; k++)
          box(
            u + k * sign,
            y - j - k * 0.6,
            1,
            1 + sin(k * 0.45) * 3,
            abandoned ? '#934852' : water ? '#1b9d9c' : '#ad546b',
          );
      }
      if (j === h - 1 && !abandoned) {
        halo(u, y - j, 9, '#52ede781');
        dot(u, y - j, 2, water ? blue : gold);
        box(u, y - j - 1, 1, 1, light);
      }
    }
  }
  let animateHomes: ((t: number) => void) | undefined;
  sky(tint, 400, 180, true);
  if (water) {
    for (let j = 0; j < 120; j++)
      for (let i = 0; i < 10; i++) {
        const u = 55 + rand(i) * 300 - j * 0.41;
        box(u, j, 5 + rand(i + 55) * 14 + j * 0.13, 1, '#93fdff11');
      }
    if (w.kind === 'icy') for (let i = 0; i < 400; i++) box(i, 0, 1, field(i / 40, 2) * 41, '#8bdced');
  } else globe(260, 61, 32, air ? 'glacier' : 'violet');
  halo(187, 79, 115, abandoned ? '#fe592985' : water ? '#15e1e965' : '#ffb25580');
  if (!air)
    mountain(
      103,
      water ? ['#103052', '#124067', '#346e96', '#51b5b4'] : ['#372045', '#713654', '#ad4d58', '#fb9868'],
      60,
    );
  mist(111, tint, air ? 31 : 14);
  if (split) {
    floor(83, 116, 94);
    floor(317, 116, 94);
    halo(200, 148, 42, '#ff644389');
  } else if (scene !== 'village') floor(200, 122, 163);
  if (!air)
    for (let i = 0; i < 36; i++) {
      const x = 38 + rand(i) * 320;
      if (abs(x - 200) > 95) grove(x, 138 + rand(i + 123) * 21, 17 + rand(i + 456) * 64);
    }
  if (scene === 'village' || scene === 'language')
    animateHomes = settlement(c, w, biology, stage, scene === 'language');
  if (scene === 'memory') {
    // The halves of the archive have slipped apart along a jagged fault.
    for (let j = 0; j < 69; j++) {
      const crack = round(4 * sin(j * 0.19) + j * 0.16);
      for (let i = -32; i < 33; i++) {
        const right = i > crack,
          x = 200 + i + (right ? 4 : -4),
          y = 56 + j + (right ? 10 : 0);
        if (j < abs(i) * 0.27 + rand(i) * 4) continue;
        const rim = abs(i - crack) < 2 || i === -32 || j < abs(i) * 0.27 + 5;
        box(
          x,
          y,
          1,
          1,
          shade(
            i,
            j,
            ['#151632', '#303258', '#46507e', '#738ca1', '#b5e3dc'],
            field(x / 12, y / 11) * 3 - j / 55 + (rim ? 2 : 0),
          ),
        );
      }
    }
    for (let i = 0; i < 18; i++)
      oval(
        160 + rand(i) * 80,
        126 + rand(i + 90) * 9,
        3 + rand(i + 76) * 5,
        3,
        i % 2 ? '#34496a' : '#202143',
      );
  }
  if (scene === 'adaptation') {
    for (const x of [154, 246]) {
      strand(x, 123, x + (x - 200) * 0.18, 63, ink, 5);
      strand(x, 122, x + (x - 200) * 0.18, 63, '#e6905b', 2);
    }
    // Two ragged edges of the broken net.
    for (const d of [-1, 1])
      for (let i = 0; i < 45; i++) {
        const x = 200 + d * (53 - i),
          top = 71 + i * i * 0.021;
        const length = round(43 - i * 0.65 + rand(i) * 6);
        box(x, top, 1, 2, gold);
        for (let j = 2; j < length; j++)
          if ((i + j) % 9 === 0 || (i - j) % 9 === 0) box(x, top + j, 1, 1, '#e7aa7a');
      }
  }
  if (scene === 'scarcity') {
    for (let i = 0; i < 4; i++) {
      let x = 171 + i * 5;
      for (let j = 0; j < 82; j++) {
        x += rand(i * 123 + j) * 4 - 1.6;
        box(x, 31 + j, 2, 1, '#dcfaff');
        if (j % 8 === 0) halo(x, 31 + j, 18, '#8df1ff6a');
      }
    }
    for (let i = 0; i < 39; i++) strand(172 + i, 124, 187 + i, 96 + i * 0.36, i % 3 ? '#8f4851' : gold);
    oval(205, 102, 20, 6, ink);
  }
  if (scene === 'exhaustion') {
    for (const x of [147, 202, 257]) {
      oval(x, 117, 26, 10, ink);
      for (let i = 0; i < 48; i++) {
        const u = rand(i) * 34 - 17,
          v = rand(i + 17) * 9;
        strand(x + u, 113 + v, x + u + 12, 115 + v + sin(i) * 5, i % 3 ? '#a35041' : '#ffaf62');
      }
      oval(x, 113, 18, 5, '#30132d');
    }
    for (let i = 0; i < 14; i++) {
      const x = 125 + rand(i) * 150;
      strand(x, 110, x - 5, 84 - rand(i) * 32, '#38172c', 2);
      strand(x - 5, 84 - rand(i) * 32, x + 3, 91 - rand(i) * 32, '#572239', 2);
    }
  }
  const background = document.createElement('canvas');
  background.width = c.canvas.width;
  background.height = 180;
  background.getContext('2d')!.drawImage(c.canvas, 0, 0);
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 180;
  const ctx = sprite.getContext('2d', { willReadFrequently: true })!;
  const state = {
    home: w,
    kind: scene === 'single' ? ('cell' as const) : ('creature' as const),
    title: captions[scene],
    chemistry,
    biology,
    solitary: true,
    stage: scene === 'reflex' ? 3 : scene === 'single' ? 0 : 10,
    phase: 4,
    intellect: stats.intellect,
  };
  return (t: number) => {
    c.drawImage(background, offset, 0);
    animateHomes?.(t);
    for (let i = 0; i < 106; i++) {
      const v = (rand(i + 268) * 180 + t * (3 + (i % 5))) % 180;
      const x = scene === 'scarcity' ? (rand(i) * 400 + t * 70) % 400 : rand(i) * 400 + sin(i + t) * 3;
      box(x, water ? 180 - v : v, scene === 'scarcity' ? 7 : 1, 1, i % 3 ? '#cbfaff99' : '#ffd78b');
    }
    if (scene === 'memory') {
      for (let i = 0; i < 12; i++) {
        const x = 172 + (i % 4) * 16 + (i % 4 > 1 ? 8 : 0),
          y = 76 + Math.floor(i / 4) * 15 + (i % 4 > 1 ? 10 : 0);
        const power = 0.53 + 0.42 * sin(t * 1.3 + i * 0.7);
        c.globalAlpha = power;
        halo(x + 3, y + 3, 14, '#ffc347b0');
        for (let k = 0; k < 5; k++)
          strand(x + k * 2, y + sin(k + i) * 3, x + 2 + k * 2, y + sin(k + i + 1) * 3, gold, 2);
        box(x + 3, y + 6, 3, 1, light);
      }
      c.globalAlpha = 1;
    }
    if (scene === 'scarcity')
      for (let i = 0; i < 17; i++) {
        const u = (i * 0.67 + t * 0.32) % 1;
        oval(203 + u * 137, 100 - u * 55 + sin(i * 17) * u * 24, 3, 2, i % 2 ? gold : '#f27942');
      }
    if (abandoned || (scene === 'adaptation' && extinct)) return;
    paint(ctx, state, t, true);
    const bottom = settled ? silhouette(ctx).bottom : 90;
    function animal(x: number, y: number, size: number, flip = false) {
      const center = settled ? y - ((bottom - 90) * size) / 180 : y - size * 0.21 + sin(t + x) * 3;
      if (settled) oval(x, y, size * 0.23, 3, '#100d29a0');
      c.save();
      c.translate(round(x), round(center));
      if (flip) c.scale(-1, 1);
      c.drawImage(sprite, -size / 2, -size / 2, size, size);
      c.restore();
    }
    if (scene === 'single') {
      for (let i = 0; i < 4; i++) animal(100 + i * 66, 103 + sin(i * 4 + t * 0.4) * 24, 62 + (i % 3) * 16);
    } else if (scene === 'adaptation') {
      animal(111, 124, 82);
      animal(286, 124, 76, true);
    } else if (scene === 'reflex') {
      halo(248, 68, 35 + sin(t * 3) * 10, '#fff37ac9');
      dot(248, 68, 6, light);
      animal(184, 123, 136);
    } else if (scene === 'memory') {
      animal(140, 126, 82);
      animal(261, 126, 70, true);
      animal(224, 143, 50, true);
    } else if (split || scene === 'language' || scene === 'lineage') {
      for (const d of [-1, 1]) {
        const x = 200 + d * (split ? 79 : 57);
        animal(x, split ? 118 : 125, 103, split ? d < 0 : d > 0);
        animal(x + d * 30, 136, 54, d > 0);
        if (scene === 'language')
          for (let i = 0; i < 4; i++) {
            const u = x - d * (19 + i * 7),
              v = 74 + (d < 0 ? sin(i * 2) * 6 : i * 3);
            halo(u, v, 8, d < 0 ? '#62ffff99' : '#ff704697');
            dot(u, v, 1.6 + sin(t * 4 + i), d < 0 ? blue : gold);
          }
      }
    } else {
      const village = scene === 'village';
      animal(162, village ? 139 : 124, village ? 74 : 120);
      animal(village ? 238 : 223, village ? 139 : 134, 66, true);
      if (!village) animal(256, 137, 52, true);
      if (village) animal(201, 144, 48);
      else for (let j = 0; j < 4; j++) grove(193 + j * 5, 132, 12 + sin(t + j) * 3);
    }
  };
}
