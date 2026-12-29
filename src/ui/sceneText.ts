import { msg, formatText } from '../locales/index.ts';
import { movementNote } from '../game/locomotion';
import { target } from '../game/mind';
import { creatureForm, creatureHabitat, gait } from '../morphology';
import type { World } from '../world';
import type { Mind, MindPath } from '../game/mind';
import type { SettlementPlan } from '../game/settlements';

const anatomy: Record<ReturnType<typeof creatureForm>, string> = {
  [msg.forms.iceSeal]: msg.iceLineage.iceSeal.body,
  [msg.forms.deepSinger]: msg.iceLineage.deepSinger.body,
  [msg.forms.iceWalker]: msg.iceLineage.iceWalker.body,
  [msg.forms.iceBorer]: msg.iceLineage.iceBorer.body,
  [msg.forms.crystalCrab]: msg.iceLineage.crystalCrab.body,
  [msg.forms.lightWeaver]: msg.iceLineage.lightWeaver.body,
  [msg.forms.halo]: msg.sceneText.forms.halo,
  [msg.forms.cloudWhale]: msg.sceneText.forms.cloudWhale,
  [msg.forms.thunder]: msg.sceneText.forms.thunder,
  [msg.forms.skyReef]: msg.sceneText.forms.skyReef,
  [msg.forms.vortex]: msg.sceneText.forms.vortex,
  [msg.forms.lightSail]: msg.sceneText.forms.lightSail,
  [msg.forms.combTail]: msg.sceneText.forms.combTail,
  [msg.forms.fanWing]: msg.sceneText.forms.fanWing,
  [msg.forms.spider]: msg.sceneText.forms.spider,
  [msg.forms.kamnezvon]: msg.sceneText.forms.kamnezvon,
  [msg.forms.echolov]: msg.sceneText.forms.echolov,
  [msg.forms.embryo]: msg.sceneText.forms.embryo,
  [msg.forms.leaf]: msg.sceneText.forms.leaf,
  [msg.forms.segmented]: msg.sceneText.forms.segmented,
  [msg.forms.ribbon]: msg.sceneText.forms.ribbon,
  [msg.forms.wing]: msg.sceneText.forms.wing,
  [msg.forms.spindle]: msg.sceneText.forms.spindle,
  [msg.forms.octopus]: msg.sceneText.forms.octopus,
  [msg.forms.webbedOctopus]: msg.sceneText.forms.webbedOctopus,
  [msg.forms.star]: msg.sceneText.forms.star,
  [msg.forms.jellyfish]: msg.sceneText.forms.jellyfish,
  [msg.forms.polyp]: msg.sceneText.forms.polyp,
  [msg.forms.rosette]: msg.sceneText.forms.rosette,
  [msg.forms.rayDisc]: msg.sceneText.forms.rayDisc,
  [msg.forms.amoeba]: msg.sceneText.forms.amoeba,
  [msg.forms.bubbles]: msg.sceneText.forms.bubbles,
  [msg.forms.spiral]: msg.sceneText.forms.spiral,
  [msg.forms.fan]: msg.sceneText.forms.fan,
  [msg.forms.network]: msg.sceneText.forms.network,
  [msg.forms.glider]: msg.sceneText.forms.glider,
  [msg.forms.flapper]: msg.sceneText.forms.flapper,
  [msg.forms.crown]: msg.sceneText.forms.crown,
  [msg.forms.braid]: msg.sceneText.forms.braid,
  [msg.forms.sail]: msg.sceneText.forms.sail,
  [msg.forms.lightTrap]: msg.sceneText.forms.lightTrap,
  [msg.forms.balloon]: msg.sceneText.forms.balloon,
  [msg.forms.yeti]: msg.sceneText.forms.yeti,
  [msg.forms.upright]: msg.sceneText.forms.upright,
  [msg.forms.climber]: msg.sceneText.forms.climber,
  [msg.forms.sixLegged]: msg.sceneText.forms.sixLegged,
  [msg.forms.armoured]: msg.sceneText.forms.armoured,
  [msg.forms.fourWinged]: msg.sceneText.forms.fourWinged,
  [msg.forms.flipper]: msg.sceneText.forms.flipper,
};

export function creatureText(world: World, choices: readonly number[], stage?: number) {
  const shape = creatureForm(world, choices);
  const habitat = creatureHabitat(world, choices, stage);
  const niche = shape === msg.forms.iceWalker ? msg.iceLineage.surface
    : world.kind === 'icy' ? msg.sceneText.habitat.ice
    : habitat === 'water' ? msg.sceneText.habitat.water
    : habitat === 'air' ? msg.sceneText.habitat.air
    : world.water === 0 ? msg.sceneText.habitat.humid
    : msg.sceneText.habitat.land;
  const movement = gait(world, choices);
  return anatomy[shape] + ' ' + (movement ? movementNote(movement) : niche);
}

export const cognition: Record<MindPath, string> = msg.sceneText.cognition;

export function groupText({ scores }: Mind) {
  const skills = [
    [msg.sceneText.weak.reasoning, msg.sceneText.strong.reasoning],
    [msg.sceneText.weak.language, msg.sceneText.strong.language],
    [msg.sceneText.weak.cohesion, msg.sceneText.strong.cohesion],
    [msg.sceneText.weak.culture, msg.sceneText.strong.culture],
  ];
  const best = scores.indexOf(Math.max(...scores));
  const weakest = scores.lastIndexOf(Math.min(...scores));
  if (scores[best] >= target && scores[weakest] < target) {
    const challenge = [
      msg.sceneText.challenge.reasoning,
      msg.sceneText.challenge.language,
      msg.sceneText.challenge.cohesion,
      msg.sceneText.challenge.culture,
    ];
    return formatText(msg.sceneText.contrast, { strength: skills[best][1].slice(0, -1), weakness: challenge[weakest] });
  }
  return [best, weakest].map(i => skills[i][Number(scores[i] >= target)]).join(' ');
}

export const shelters: Record<SettlementPlan['medium'], string> = msg.sceneText.shelters;
