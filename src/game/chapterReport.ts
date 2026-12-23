import { formatText, msg } from '../locales/index.ts';
import { traits, type Community, type Question } from './community.ts';
import { resources, type Foundation, type Dilemma } from './foundation.ts';
import { losses, mindDisaster, type JournalRecord } from './journal.ts';
import { faculties, relations, type Mind, type Lesson } from './mind.ts';
import { epoch, news } from './neighbourWorld.ts';
import { report } from './turnReport.ts';
import { milestones } from './culture.ts';
import { mindMode } from './observation.ts';
import type { communityOptions, mindOptions, settlementOptions } from './scoreRecovery.ts';

type SocialTurn = ReturnType<typeof communityOptions>[number];
type SettlementTurn = ReturnType<typeof settlementOptions>[number];
export type ChapterTurn =
  | { episode: 5; state: Community; step: Question; turn: SocialTurn }
  | { episode: 6; state: Foundation; step: Dilemma; turn: SettlementTurn }
  | { episode: 7; state: Foundation; step: Dilemma; turn: SettlementTurn; length: number };

// Journal milestones use the question index before the decision.
const societyMilestones = [0, 4, 7, 9, 11, 12, 15];
const settlementMilestones = [0, 1, 2, 13, 15];

function isMilestone(chapter: ChapterTurn) {
  const index = chapter.state.choices.length;
  switch (chapter.episode) {
    case 5: return societyMilestones.includes(index);
    case 6: return settlementMilestones.includes(index);
    case 7: return index === 0 || index === chapter.length - 1;
  }
}

// Neighbour news uses the number of decisions completed after the turn.
function neighbourNews(mind: Mind, { episode, turn }: ChapterTurn) {
  if (turn.failure) return '';
  const completed = turn.next.choices.length;
  switch (episode) {
    case 5: return news(mind, epoch(mind, completed));
    case 6: return news(mind, epoch(mind, undefined, completed));
    case 7: return news(mind, epoch(mind, undefined, undefined, completed));
  }
}

export function chapterReport(mind: Mind, chapter: ChapterTurn) {
  const { episode, state, step, turn } = chapter;
  const note = turn.note + neighbourNews(mind, chapter);
  const labels = episode === 5 ? traits : resources;
  const entry = report({
    label: turn.label, note, duration: turn.duration, advice: turn.advice, event: step.title,
    early: turn.early,
    mode: episode === 5 ? msg.tabs.society : msg.tabs.settlements,
  }, labels, state.scores, turn.next.scores);
  const warning = episode === 5 ? undefined : turn.warning;
  const disaster = warning ? msg.regroup.title : step.danger;
  const record: JournalRecord = {
    text: step.title + ' · ' + turn.label + ' — ' + note,
    disaster,
    milestone: isMilestone(chapter) ? 'decision' : undefined,
    legacy: warning,
    ...(disaster && { loss: losses(state.scores, turn.next.scores) }),
  };
  return { entry, record };
}

export type MindTurn = {
  state: Mind;
  step: Lesson;
  turn: ReturnType<typeof mindOptions>[number];
  length: number;
};

function skillAdvice(turn: MindTurn['turn'], deltas: number[]) {
  const copy = msg.awakening;
  if (turn.ending === 'exhaustion') return copy.exhaustionAdvice;
  if (turn.extinct && turn.risks.includes(2)) return copy.cohesionAdvice;
  const skills = [copy.intellect, copy.language, copy.cohesion, copy.culture];
  const lead = deltas.indexOf(Math.max(...deltas));
  return formatText(copy.skillAdvice, { skill: skills[turn.risks[0] ?? lead] });
}

export function mindReport({ state, step, turn, length }: MindTurn) {
  const { next, label, duration } = turn;
  const index = state.choices.length;
  const deltas = next.scores.map((value, i) => value - state.scores[i]);
  const effects = deltas.flatMap((n, i) => n ? [faculties[i] + ' ' + (n > 0 ? '+' : '') + n] : []).join(', ');
  const contact = next.singers !== state.singers || next.weavers !== state.weavers;
  const updates = turn.failure ? '' : news(next, next.choices.length);
  const details = [turn.outcome, turn.support, contact && relations(next)].filter(Boolean);
  const disaster = next.regrouped && !state.regrouped ? msg.regroup.title : mindDisaster(step);
  const milestone = step.event === 'visitors' || milestones.includes(index) || index === length - 1;
  const record: JournalRecord = {
    text: step.title + ' · ' + label + ' — ' + [effects, ...details].join('. ') + updates,
    disaster,
    milestone: milestone ? 'decision' : undefined,
    ...(disaster && { loss: losses(state.scores, next.scores) }),
    legacy: step.legacy?.response === next.choices[index] ? step.legacy?.note : undefined,
  };
  const entry = report({
    label, duration, event: step.title, early: turn.early,
    note: (turn.support || turn.outcome || msg.awakening.lostPractice) + updates,
    advice: skillAdvice(turn, deltas),
    mode: step.event ? msg.tabs.planet : mindMode(index, step.scarcity),
  }, faculties, state.scores, next.scores);
  return { record, entry };
}
