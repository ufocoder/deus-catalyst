// Access only this project's keys. Other GitHub Pages projects share the origin.
const legacyVisitPreference = 'deus.visits.v1';
export const gameKeys = [
  'deus.worlds.v1', 'deus.story.v1', 'deus.discoveries.v1', 'deus.discoveries.unread', 'deus.discoveries.goal', 'deus.language',
  'demiurge.music', 'demiurge.volume', 'demiurge.effects', 'demiurge.effectsVolume',
  legacyVisitPreference,
];

// Discard the old visit counter setting without reading it or touching game progress.
export function clearLegacyVisitPreference() {
  try {
    localStorage.removeItem(legacyVisitPreference);
  } catch { /* The game also runs with storage disabled. */ }
}

export function clearGameData() {
  try {
    for (const key of gameKeys) localStorage.removeItem(key);
    return true;
  } catch { return false; }
}
