import type { Horizon } from './horizons.ts';

export type Victory = { horizon: Horizon; elapsed: string; species: string };

const achievements: Record<Horizon, string> = {
  flight: 'вывести первый корабль на орбиту родной планеты',
  machines: 'создать искусственную жизнь и запустить зонд фон Неймана',
  wanderers: 'научить свой вид жить в открытом космосе без кораблей',
  seeds: 'зародить жизнь в другой звёздной системе',
  digital: 'перенести сознание целого вида в цифровой мир',
  contact: 'начать диалог с цивилизацией у далёкой звезды',
};

export function projectLink(address: string) {
  const { hostname, origin, pathname } = new URL(address);
  if (['localhost', '127.0.0.1', '[::1]'].includes(hostname))
    return 'https://ufocoder.github.io/deus-catalyst/';
  return origin + pathname.replace(/\/index\.html$/, '/');
}

export function victoryMessage({ horizon, elapsed, species }: Victory, link: string) {
  return `За ${elapsed} мне удалось вырастить из одной клетки целую цивилизацию и ${achievements[horizon]}!\n\n${species} · DEUS: CATALYST\n${link}`;
}
