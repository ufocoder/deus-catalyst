import { msg } from '../locales/index.ts';
import { escapeCaption } from './creatureLife.ts';
import { signalOf } from './culture.ts';
import type { Way } from './civilizations.ts';
import type { Film } from './films.ts';
import { foragingMethod, type Mind } from './mind.ts';

export type FilmCaption = { title: string; first: string; second: string };

export function filmCaption(
  scene: Film, biology: readonly number[], choices: readonly number[] = [], mind?: Mind, way?: Way,
): FilmCaption {
  const text = msg.filmText;
  const answer = choices.at(-1) ?? 0;
  const copy = msg.mindLife;
  switch (scene) {
    case 'escape': {
      const [first, second] = escapeCaption(biology);
      return { title: msg.habitatFilm.escape, first, second };
    }
    case 'alarm-call': {
      const cue = mind && signalOf(mind);
      const { title, first, second } = text[scene];
      return { title, first: cue ? first[cue] : copy.alarmNote, second };
    }
    case 'foraging': {
      const key = foragingMethod(mind!.path, mind!.habitat!);
      const species = key === 'mesh' || key === 'pod' || key === 'cocoon' ? msg.habitat[key] : msg.mind.paths[key];
      return { ...text[scene], second: mind!.choices[5] === 1 ? copy.foodNote : species.usedTool };
    }
    case 'signs':
      return { ...text[scene], second: [copy.past, copy.order, copy.place][mind!.choices[13]] };
    case 'passing-on':
      return { ...text[scene], second: [copy.specialistFilm, copy.archiveFilm, copy.practiceFilm][mind!.choices[18]] };
    case 'first-practice':
      return { ...text[scene], second: way && way !== 'engineer'
        ? msg.practices[way].outcomes[answer] : msg.habitatFilm[scene] };
    case 'pact': {
      const treaty = msg.culture.chapters.treaty;
      return { ...text[scene], second: [treaty.x, treaty.y, treaty.z][answer] };
    }
    default: {
      const story = text[scene];
      return 'outcomes' in story ? { ...story, second: story.outcomes[answer] } : story;
    }
  }
}
