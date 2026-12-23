import type { Game } from './game/createGame.ts';
import { cognitionOf } from './game/culture.ts';
import { legacyEnding } from './game/civilizationLegacy.ts';
import { ambition } from './game/civilizations.ts';
import { mindPath } from './game/mind.ts';
import { creatureForm, creatureHabitat } from './morphology.ts';
import { msg } from './locales/index.ts';
import type { Theme } from './soundtrack.ts';

export type Mood = 'normal' | 'thriving' | 'danger' | 'critical';
export type Timbre = 'water' | 'click' | 'flute' | 'piano' | 'choir' | 'wood';
export type MusicProfile = {
  theme: Theme;
  seed: number;
  mood: Mood;
  timbre?: Timbre;
  motif: number;
  stage: number;
  ending: number;
  extinction: boolean;
};

export function instrument(home: ReturnType<Game['origin']>, body: number[]): Timbre | undefined {
  if (body[3] === undefined) return;
  const form = creatureForm(home, body);
  if (form === msg.forms.upright || form === msg.forms.yeti || form === msg.forms.climber) return 'piano';
  const path = mindPath(home, body);
  if (path === 'swarm' || form === msg.forms.fourWinged) return 'click';
  if (path === 'arms') return 'water';
  if (path === 'network') return 'choir';
  const habitat = creatureHabitat(home, body, 6);
  return habitat === 'air' ? 'flute' : habitat === 'water' ? 'water' : 'wood';
}

function themeFor(g: Game, timbre: Timbre | undefined): Theme {
  if (g.selecting()) return 'void';
  const screen = g.screen();
  if (g.rupture() || g.scene() === 'extinction' || g.deathCause() || screen === 'stranded') return 'loss';
  if (screen === 'flight') return 'legacy';
  if (screen === 'civilization') {
    if (g.fate()) return 'living';
    const route = g.city()?.society.horizon;
    if (route === 'contact') return 'contact';
    if (route === 'machines' || route === 'digital') return 'machines';
    return route ? 'stars' : 'cities';
  }
  if (screen === 'foundation' && g.foundation()?.way)
    return g.foundation()?.way === 'engineer' ? 'cities' : 'living';
  if (screen === 'community' || screen === 'foundation' || screen === 'mind') {
    const mind = g.heritage() ?? g.mind();
    const cognition = mind && cognitionOf(mind);
    if (cognition ? cognition === 'collective' || cognition === 'distributed' : timbre === 'click' || timbre === 'choir')
      return 'swarm';
    return screen === 'mind' ? 'mind' : 'society';
  }
  if (screen === 'legacy' || (g.episode() === 1 && g.subject() === 'cell')) return 'cell';
  if (screen === 'ending') return 'mind';
  const home = g.origin();
  if (home.kind === 'giant') return 'clouds';
  if (timbre && creatureHabitat(home, g.biology(), 6) === 'land') return 'shore';
  if (home.water === 2 || home.biosphere === 'ocean') return 'depths';
  if (g.episode() === 2) return timbre ? 'mind' : 'cell';
  return 'stars';
}

export function musicProfile(g: Game, mood: Mood): MusicProfile {
  const home = g.origin(), body = g.biology();
  const seed = Math.floor(home.terrainSeed * 1000) + home.slot * 17;
  const timbre = g.selecting() ? undefined : instrument(home, body);
  const theme = themeFor(g, timbre);
  const stage = theme === 'legacy' ? 3 : g.heritage() ? 2 : g.screen() === 'mind' ? 1 : 0;
  const fate = g.fate();
  const finale = theme === 'legacy' ? g.future() ?? g.alternate() ?? (fate ? ambition(fate) :
    (legacyEnding(g.foundation(), g.horizon()) ? 'legacy-' : '') + g.horizon()) : '';
  // Retain the contour from the first body plan, even when later adaptations change its voice.
  const motif = body.slice(0, 4).reduce((n, choice) => n * 5 + choice + 1, seed % 97);
  const ending = [...finale].reduce((n, letter) => (n * 31 + letter.charCodeAt(0)) % 997, 0);
  const extinction = !!g.catastrophe() || g.scene() === 'extinction' ||
    (!!g.deathCause() && !g.survived() && g.episode() === 2 && g.screen() === 'game');
  return { theme, seed, timbre, motif, stage, ending, extinction,
    mood: extinction || g.scene() || theme === 'legacy' || theme === 'loss' ? 'normal' : mood };
}
