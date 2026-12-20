// Access only this project's keys. Other GitHub Pages projects share the origin.
const preference = 'deus.visits.v1';
export const gameKeys = [
  'deus.story.v1', 'deus.discoveries.v1', 'deus.language',
  'demiurge.music', 'demiurge.volume', 'demiurge.effects', 'demiurge.effectsVolume',
  preference,
];
const lifetime = 180 * 24 * 60 * 60 * 1000;

export function clearGameData() {
  try {
    for (const key of gameKeys) localStorage.removeItem(key);
    return true;
  } catch { return false; }
}

export function visitCounter(id: string | undefined, lang: string) {
  // Enable only for reviewed releases, never automatically for a new locale.
  const available = !!id && /^[1-9]\d+$/.test(id) && lang === 'ru';
  let sent = false;
  let request: AbortController | undefined;

  function choice(): boolean | undefined {
    if (!available) return;
    try {
      const item = localStorage.getItem(preference);
      if (!item) return;
      const { allowed, time } = JSON.parse(item);
      const age = Date.now() - time;
      if (typeof allowed === 'boolean' && Number.isSafeInteger(time) && age >= 0 && age < lifetime)
        return allowed;
      localStorage.removeItem(preference);
    } catch { /* Missing, unreadable or corrupt consent is never permission. */ }
  }

  function count() {
    if (sent || choice() !== true) return;
    sent = true;
    request = new AbortController();
    // Only the counter's image endpoint. Never execute third-party code in the game.
    void fetch('https://mc.yandex.ru/watch/' + id, {
      mode: 'cors', credentials: 'omit', referrerPolicy: 'origin',
      cache: 'no-store', redirect: 'error', signal: request.signal,
    }).catch(() => { /* Offline play and tracking protection are supported. */ });
  }

  function stop() {
    request?.abort();
  }

  function choose(allowed: boolean) {
    if (!available) return false;
    if (!allowed) stop();
    try {
      if (!allowed) localStorage.removeItem(preference);
      localStorage.setItem(preference, JSON.stringify({ allowed, time: Date.now() }));
    } catch { return false; }
    if (allowed) count();
    return true;
  }

  return { available, choice, count, choose, stop, preference };
}
