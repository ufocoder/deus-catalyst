import { msg } from '../locales/index.ts';

export const motionTurn = 14;
export const motionSeconds = 6;
const m = msg.colonyLife;
const captions = [
  [m.wave, m.waveA, m.waveB],
  [m.steer, m.steerA, m.steerB],
  [m.drift, m.driftA, m.driftB],
];

export function motionCaption(choice: number) {
  return captions[choice];
}
