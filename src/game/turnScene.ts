import { eventName, formatText, msg } from '../locales/index.ts';
import { atmosphere, type System } from '../world.ts';
import { splitPrompt } from '../presentation.ts';
import { eventSource, observationHazard } from './observation.ts';
import { orbitalClimate } from './orbitalClimate.ts';
import { influenceFor } from './turn.ts';
import type { Step } from './types.ts';

const copy = msg.turnScene;

function planetWarning(world: System, index: number, path: number[]) {
  if (index === 2) {
    const { risk } = orbitalClimate(world, path);
    if (!risk) return;
    return { freeze: risk === 'freeze', title: risk === 'freeze' ? msg.createGame.cold[world.kind] : msg.createGame.heat };
  }
  if (world.kind !== 'rocky') return;
  if (index === 1) {
    if (world.gravity < 6) return { escape: true, title: msg.createGame.escape };
    if (world.volcanism === 2 && world.sunlight === 2) return { title: msg.createGame.overheating };
  }
  if (index === 4 && world.flares === 2 && atmosphere(world, path).pressure < 1)
    return { title: msg.createGame.flares, flare: true };
}

// The same step drives the action buttons, their forecasts and the turn log.
// Environmental variants keep the original option order and all gameplay effects.
export function turnScene(step: Step, world: System, episode: 1 | 2, index: number, path: number[]) {
  const influence = influenceFor(world, episode, index, step);
  const warning = episode === 1 ? planetWarning(world, index, path) : undefined;
  const hazard = observationHazard(step, influence, warning);
  const tidal = !!influence && 'tidal' in influence;
  const tab = hazard?.tab ?? (warning ? (warning.flare ? 'star' : 'planet')
    : eventSource(step.era, influence) ?? (influence && (tidal ? 'planet' : 'star')));
  if (!tab) return;
  const title = step.hazard === 'freeze' ? msg.createGame.cold[world.kind] : warning?.title ?? hazard?.title ??
    (step.era === 'radiation' ? msg.observationView.flare : step.era ? eventName(step.title, true) : influence!.title);
  const danger = !!(hazard || warning || step.era || influence?.danger);
  const kind = world.kind;
  let { story, question } = splitPrompt(step.text);
  let choices = step.choices;
  if (episode === 1) {
    if (tidal) {
      const tide = copy.tides[kind];
      story = formatText(world.moons.length > 1 ? copy.moons : copy.moon, {
        effect: danger ? tide.strong : tide.gentle,
      });
      if (world.tidalHeat) story += ' ' + tide.warming;
      question = tide.question;
      const options = [tide.first, tide.second, danger ? tide.exposed : tide.third];
      choices = choices.map((choice, i) => ({ ...choice, why: options[i].why, label: options[i].label, note: options[i].outcome }));
    } else if (index === 1) {
      ({ story, question } = warning?.escape ? copy.escape : copy.greenhouse);
    } else if (index === 2) {
      const water = copy.water[kind];
      story = warning ? (warning.freeze ? water.cold : copy.evaporation) : water.orbit;
      if (warning && influence) story += ' ' + copy.variableHeat;
      question = water.question;
    } else if (index === 4) {
      ({ story, question } = copy.flares);
    } else if (influence) {
      story = influence.hint;
      if (index === 0) {
        story += ' ' + (kind === 'icy' ? copy.impactIce : copy.impactHeat);
        question = kind === 'icy' ? copy.iceImpacts : copy.impacts;
      }
      if (index === 3) question = copy.delivery;
      if (index === 7) {
        story = copy.cycles[kind].story;
        question = copy.cycles[kind].question;
      }
    }
  } else if (step.era === 'comet' && influence) {
    story = influence.hint + ' ' + copy.comet;
    question = copy.cometQuestion;
  } else if (step.hazard === 'freeze') {
    story = (influence ? copy.climateOrbit + ' ' : '') + copy.climate[kind] + ' ' + copy.food;
    question = copy.migration;
  }
  return {
    tab, title, story, danger, tidal, flare: warning?.flare, effect: hazard?.effect,
    step: { ...step, title: episode === 1 ? title : step.title, text: story + ' ' + question, choices },
  };
}
