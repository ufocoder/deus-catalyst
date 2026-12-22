import { msg, formatText } from '../locales/index.ts';
import type { Destiny } from './civilizations.ts';
import type { Alternate } from './alternateEndings.ts';
import type { Horizon } from './horizons.ts';

export type Victory = { future?: import('./heritage.ts').Future; destiny?: Destiny; alternate?: Alternate; ending?: string; horizon: Horizon; elapsed: string; species: string };

const achievements: Record<Horizon, string> = msg.victory.achievements;

export function projectLink(address: string) {
  const { hostname, origin, pathname } = new URL(address);
  if (['localhost', '127.0.0.1', '[::1]'].includes(hostname))
    return 'https://ufocoder.github.io/deus-catalyst/';
  return origin + pathname.replace(/\/index\.html$/, '/');
}

export function victoryMessage({ horizon, elapsed, species, ending, alternate, destiny, future }: Victory, link: string) {
  return formatText(msg.victory.shareMessage, { elapsed, achievement: future ? msg.futures[future].achievement : destiny ? msg.culture.destinies[destiny].achievement : alternate ? msg.alternate[alternate].achievement : achievements[horizon], ending: ending ? ending + ' · ' : '', species, link });
}
