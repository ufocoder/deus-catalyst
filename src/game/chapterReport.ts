import { msg } from '../locales/index.ts';
import { traits, type Community, type Question } from './community.ts';
import { resources, type Foundation, type Dilemma } from './foundation.ts';
import { losses, type JournalRecord } from './journal.ts';
import type { Mind } from './mind.ts';
import { epoch, news } from './neighbourWorld.ts';
import { report, type Report } from './progress.ts';
import type { communityOptions, settlementOptions } from './scoreRecovery.ts';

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
  const entry: Report = {
    ...report(turn.label, note, turn.duration, labels, state.scores, turn.next.scores, turn.advice, step.title),
    early: turn.early,
    mode: episode === 5 ? msg.tabs.society : msg.tabs.settlements,
  };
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
