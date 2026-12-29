import { applyLegacy, type FormLegacy, freshLegacy, legacyNote } from './formLegacy.ts';
import { foragingSkill } from './learning.ts';
import { inheritedCulture, culturalMeetings } from './culture.ts';
import { msg, formatText } from '../locales/index.ts';
import { diplomats, neighbourName } from './neighbours.ts';
import type { Mind } from './mind.ts';
import type { People } from './neighbourWorld.ts';

export const traits = [msg.community.traits.cohesion, msg.community.traits.freedom, msg.community.traits.order, msg.community.traits.welfare];
export const shares = [msg.communityView.equal, msg.communityView.earned, msg.communityView.finder];
export const socialGoal = 50;
export const socialTime = { decision: 0.02, wait: 0.026 };
export const socialPhases = [msg.community.socialPhases.lifestyle, msg.community.socialPhases.leadership, msg.community.socialPhases.union, msg.community.socialPhases.government];
export const ways = [msg.community.ways.group, msg.community.ways.temporary, msg.community.ways.solitary, msg.community.ways.occasional];
export const leaders = [msg.community.leaders.chief, msg.community.leaders.elders, msg.community.leaders.assembly, msg.community.leaders.none];
export const succession = [msg.community.succession.inheritance, msg.community.succession.election, msg.community.succession.rotation, msg.community.succession.unchanged];
export const values = [msg.community.values.unity, msg.community.values.freedom, msg.community.values.knowledge];
export const homes = [msg.community.homes.common, msg.community.homes.independent, msg.community.homes.nomadic, msg.community.homes.seasonal];
export type Community = {
  formLegacy?: FormLegacy;
  scores: number[]; choices: number[]; crisis: number };
type Delta = [number, number, number, number];
type Option = [string, Delta, string];
export type Question = {
  meetingScene?: 'barter' | People['id'];
  why?: string[];
  title: string; story: string; question: string; options: [Option, Option, Option];
  legacy?: string;
  danger?: string;
  protection?: { turn: number; choice: number; answer?: number; resource: number; gain: number; note: string };
};

export function meet(mind: Mind, crisis: number): Community {
  const legacy = inheritedCulture(mind);
  return { ...freshLegacy(mind.formLegacy?.id), choices: [], crisis, scores: [2, 0, 1, 3].map((i, j) => legacy[j] + 35 + Math.round((mind.scores[i] - 50) / 5)) };
}

// Each tradition helps a settlement and, later, one field of the space programme.
const governments = {
  crown: [msg.community.governments.crown, 0, 2],
  presidency: [msg.community.governments.presidency, 0, 4],
  guild: [msg.community.governments.guild, 1, 4],
  vote: [msg.community.governments.vote, 3, 1],
  league: [msg.community.governments.league, 2, 3],
  experts: [msg.community.governments.experts, 1, 0],
  commune: [msg.community.governments.commune, 0, 1],
  solitary: [msg.community.governments.solitary, 2, 0],
  memory: [msg.community.governments.memory, 1, 3],
  collective: [msg.community.governments.collective, 3, 4],
  symbiosis: [msg.community.governments.symbiosis, 2, 1],
} as const;
export type Government = keyof typeof governments;

export function charter(state: Community, mind: Mind) {
  const c = state.choices;
  // A formal mandate determines the branch. Without one, earlier customs settle it.
  const authority = [c[4], c[6], c[7], c[8] === 2 ? 0 : -1, c[13], c[14]];
  const votes = (n: number) => authority.filter(x => x === n).length;
  const power = c[12] === 3 ? [0,1,2].sort((a,b) => votes(b) - votes(a))[0] : c[12];
  const { friend, allied } = diplomats(mind);
  const shared = c[9] === 1 && allied;
  let kind: Government;
  if (power === 0) kind = c[7] === 1 ? 'presidency' : 'crown';
  else if (power === 1) {
    if (shared) kind = 'symbiosis';
    else if (c[13] === 1) kind = 'memory';
    else if (c[5] === 0) kind = 'experts';
    else kind = c[7] === 0 || (c[10] === 1 && c[4] === 0) ? 'guild' : 'vote';
  } else if (mind.path === 'network' && c[4] === 2 && c[9] === 2) kind = 'collective';
  else if (c[0] === 2) kind = 'solitary';
  else kind = c[0] === 0 && c[2] === 0 && c[11] === 0 ? 'commune' : 'league';
  const [name, resource, domain] = governments[kind];
  const partner = !mind.isolated && c[8] === 0 ? mind.peoples?.[0]?.id : undefined;
  return { kind, name, resource, domain, ...(partner && { partner }), ...(shared && { delegate: friend }), value: c[15], way: c[0], home: c[11] };
}
export type Charter = ReturnType<typeof charter>;

export function socialStory(state: Community, mind: Mind, habitat = mind.habitat ?? 'land'): Question[] {
  const c = state.choices;
  const solo = c[0] === 2;
  const { allied: allies, friend } = diplomats(mind);
  const neighbours = neighbourName(friend, mind.guide);
  const network = mind.path === 'network';
  const revolt = msg.community.revolt;
  const blockade = c[8] === 2;
  const negotiation = blockade ? revolt.land : c[12] === 0 ? revolt.ruler : c[12] === 1 ? revolt.choice2
    : c[12] === 2 ? revolt.autonomy : revolt.customs;
  const loss = c[4] === 3 ? msg.community.loss.noLeader : c[4] === 0 ? msg.community.loss.chief : c[4] === 1
    ? msg.community.loss.elders : msg.community.loss.assembly;
  const story: Question[] = [
    {
      title: msg.community.kinMeeting.title, why: msg.community.kinMeeting.why,
      story: mind.ice ? msg.iceLineage[mind.ice].kin : msg.community.kinMeeting.story,
      question: msg.community.kinMeeting.question,
      options: [
        [msg.community.kinMeeting.choice1.label, [12,-8,2,1], msg.community.kinMeeting.choice1.outcome],
        [msg.community.kinMeeting.choice2.label, [5,4,-6,5], msg.community.kinMeeting.choice2.outcome],
        [msg.community.kinMeeting.choice3.label, [-8,12,1,2], msg.community.kinMeeting.choice3.outcome],
      ],
    },
    {
      title: msg.community.firstLessons.title, why: msg.community.firstLessons.why, legacy: network ? msg.past.memory : undefined,
      story: solo ? msg.community.firstLessons.storySolitary
        : msg.community.firstLessons.storyGroup,
      question: msg.community.firstLessons.question,
      options: [
        [msg.community.firstLessons.choice1.label, [network ? 13 : 8,-3,5,-2], msg.community.firstLessons.choice1.outcome],
        [msg.community.firstLessons.choice2.label, [1,5,-6,4], msg.community.firstLessons.choice2.outcome],
        [msg.community.firstLessons.choice3.label, [-4,9,2,-3], msg.community.firstLessons.choice3.outcome],
      ],
    },
    {
      title: msg.community.huntingRights.title, why: msg.community.huntingRights.why,
      story: msg.community.huntingRights.story,
      question: msg.community.huntingRights.question,
      options: [
        [msg.community.huntingRights.choice1.label, [9,-7,0,3], msg.community.huntingRights.choice1.outcome],
        [msg.community.huntingRights.choice2.label, [-4,1,8,3], msg.community.huntingRights.choice2.outcome],
        [msg.community.huntingRights.choice3.label, [-7,9,-3,6], msg.community.huntingRights.choice3.outcome],
      ],
    },
    state.crisis % 2 ? {
      title: msg.community.famine.title, why: msg.community.famine.why, danger: msg.hazards.hunger,
      story: msg.community.famine.story,
      question: msg.community.famine.question,
      protection: { turn: 2, choice: 0, resource: 3, gain: 6, note: msg.community.famine.protection },
      options: [
        [msg.community.famine.choice1.label, [5,-5,7,-4], msg.community.famine.choice1.outcome],
        [msg.community.famine.choice2.label, [-6,5,-2,9], msg.community.famine.choice2.outcome],
        [msg.community.famine.choice3.label, [4,2,-7,7], msg.community.famine.choice3.outcome],
      ],
    } : {
      title: msg.community.predator.title, why: msg.community.predator.why, danger: msg.community.predator.danger,
      story: msg.community.predator.story,
      question: msg.community.predator.question,
      protection: { turn: 1, choice: 0, resource: 0, gain: 6, note: msg.community.predator.protection },
      options: [
        [msg.community.predator.choice1.label, [9,-5,4,-4], msg.community.predator.choice1.outcome],
        [msg.community.predator.choice2.label, [2,-7,9,2], msg.community.predator.choice2.outcome],
        [msg.community.predator.choice3.label, [-4,7,-2,6], msg.community.predator.choice3.outcome],
      ],
    },
    {
      title: msg.community.leadership.title, why: msg.community.leadership.why,
      story: solo ? msg.community.leadership.storySolitary
        : msg.community.leadership.storyGroup,
      question: solo ? msg.community.leadership.questionSolitary : msg.community.leadership.questionGroup,
      options: [
        [msg.community.leadership.choice1.label, [1,-9,12,3], msg.community.leadership.choice1.outcome],
        [msg.community.leadership.choice2.label, [4,-6,7,1], msg.community.leadership.choice2.outcome],
        [msg.community.leadership.choice3.label, [5,8,-8,1], msg.community.leadership.choice3.outcome],
      ],
    },
    {
      title: msg.community.cooperation.title, why: msg.community.cooperation.why, story: msg.community.cooperation.story,
      question: msg.community.cooperation.question,
      options: [
        [msg.community.cooperation.choice1.label, [-4,-5,6,9], msg.community.cooperation.choice1.outcome],
        [msg.community.cooperation.choice2.label, [5,1,6,-7], msg.community.cooperation.choice2.outcome],
        [msg.community.cooperation.choice3.label, [2,8,-7,2], msg.community.cooperation.choice3.outcome],
      ],
    },
    {
      title: msg.community.theft.title, why: msg.community.theft.why, story: msg.community.theft.story,
      question: msg.community.theft.question,
      options: [
        [msg.community.theft.choice1.label, [-8,-3,12,4], msg.community.theft.choice1.outcome],
        [msg.community.theft.choice2.label, [3,-5,5,2], msg.community.theft.choice2.outcome],
        [msg.community.theft.choice3.label, [6,6,-8,1], msg.community.theft.choice3.outcome],
      ],
    },
    {
      title: msg.community.succession.title, why: msg.community.succession.why, story: formatText(msg.community.succession.story, { loss }),
      question: msg.community.succession.question,
      options: [
        [msg.community.succession.choice1.label, [-4,-8,11,6], msg.community.succession.choice1.outcome],
        [msg.community.succession.choice2.label, [5,4,2,-6], msg.community.succession.choice2.outcome],
        [msg.community.succession.choice3.label, [4,7,-7,1], msg.community.succession.choice3.outcome],
      ],
    },
    {
      title: msg.community.strangers.title, why: msg.community.strangers.why, legacy: mind.displacedRivals ? msg.past.eviction : undefined,
      meetingScene: solo ? undefined : 'barter',
      story: solo ? msg.community.strangers.storyIsolated
        : msg.community.strangers.barter[habitat],
      question: msg.community.strangers.question,
      options: [
        [msg.community.strangers.choice1.label, [mind.displacedRivals ? 4 : 10,-4,1,3], msg.community.strangers.choice1.outcome],
        [msg.community.strangers.choice2.label, [1,6,-5,5], msg.community.strangers.choice2.outcome],
        [msg.community.strangers.choice3.label, [-10,-3,10,8], msg.community.strangers.choice3.outcome],
      ],
    },
    {
      title: msg.community.customs.title, why: msg.community.customs.why,
      story: allies ? formatText(msg.community.customs.storyAllies, { neighbours })
        : msg.community.customs.storyDefault,
      question: msg.community.customs.question,
      options: [
        [msg.community.customs.choice1.label, [-4,-5,10,4], msg.community.customs.choice1.outcome],
        [allies ? msg.community.customs.choice2.labelAllies : msg.community.customs.choice2.labelDefault, [6,3,2,-7],
          allies ? msg.community.customs.choice2.outcomeAllies : msg.community.customs.choice2.outcomeDefault],
        [network ? msg.community.customs.choice3.labelNetwork : msg.community.customs.choice3.labelDefault, [1,9,-7,2],
          network ? msg.community.customs.choice3.outcomeNetwork : msg.community.customs.choice3.outcomeDefault],
      ],
    },
    {
      title: msg.community.debt.title, why: msg.community.debt.why, story: msg.community.debt.story,
      question: msg.community.debt.question,
      options: [
        [msg.community.debt.choice1.label, [9,2,-9,4], msg.community.debt.choice1.outcome],
        [msg.community.debt.choice2.label, [-10,3,8,3], msg.community.debt.choice2.outcome],
        [msg.community.debt.choice3.label, [4,-7,5,4], msg.community.debt.choice3.outcome],
      ],
    },
    {
      title: msg.community.meetingPlace.title, why: msg.community.meetingPlace.why, story: msg.community.meetingPlace.story,
      question: msg.community.meetingPlace.question,
      options: [
        [msg.community.meetingPlace.choice1.label, [8,-8,4,3], msg.community.meetingPlace.choice1.outcome],
        [msg.community.meetingPlace.choice2.label, [1,5,5,-5], msg.community.meetingPlace.choice2.outcome],
        [msg.community.meetingPlace.choice3.label, [-4,9,-5,6], msg.community.meetingPlace.choice3.outcome],
      ],
    },
    {
      title: msg.community.government.title, why: msg.community.government.why,
      story: formatText(msg.community.government.story, { conflict: (c[7] === 0 ? msg.community.government.storyDynasty : c[7] === 1
        ? msg.community.government.storyElections : c[7] === 2 ? msg.community.government.storyRotation : msg.community.government.storyCustoms) }),
      question: msg.community.government.question,
      options: [
        [c[7] === 1 ? msg.community.government.choice1.labelElected : msg.community.government.choice1.labelHereditary, [-4,-9,12,6], msg.community.government.choice1.outcome],
        [allies && c[9] === 1 ? msg.community.government.choice2.labelAllies : msg.community.government.choice2.labelDefault, [6,2,4,-8],
          msg.community.government.choice2.outcome],
        [solo ? msg.community.government.choice3.labelSolitary : network && c[9] === 2 ? msg.community.government.choice3.labelNetwork : msg.community.government.choice3.labelDefault,
          [3,10,network ? -1 : -6,3], msg.community.government.choice3.outcome + (network ? msg.inheritance.network : '')],
      ],
    },
    {
      title: msg.community.laws.title, why: msg.community.laws.why, story: c[11] === 0 ? msg.community.laws.story : msg.community.laws.routes,
      question: msg.community.laws.question,
      options: [
        [msg.community.laws.choice1.label, [1,-7,10,2], msg.community.laws.choice1.outcome],
        [msg.community.laws.choice2.label, [5,-5,6,0], msg.community.laws.choice2.outcome],
        [msg.community.laws.choice3.label, [3,8,-8,3], msg.community.laws.choice3.outcome],
      ],
    },
    state.crisis >= 2 ? {
      title: msg.community.lostContact.title, why: msg.community.lostContact.why, danger: msg.community.lostContact.danger,
      story: msg.community.lostContact.story,
      question: msg.community.lostContact.question,
      protection: { turn: 12, choice: 2, resource: 2, gain: 7, note: msg.community.lostContact.protection },
      options: [
        [msg.community.lostContact.choice1.label, [1,-7,9,3], msg.community.lostContact.choice1.outcome],
        [msg.community.lostContact.choice2.label, [8,2,4,-8], msg.community.lostContact.choice2.outcome],
        [msg.community.lostContact.choice3.label, [-6,8,-3,7], msg.community.lostContact.choice3.outcome],
      ],
    } : {
      title: revolt.title, why: revolt.why, danger: revolt.danger,
      story: blockade ? revolt.storyConquest : revolt.storyDefault,
      question: blockade ? revolt.questionConquest : revolt.question,
      protection: { turn: 7, choice: 1, resource: 0, gain: 6, note: revolt.protection },
      options: [
        [revolt.choice1.label, [-10,-6,13,8], blockade ? revolt.choice1.blockade : revolt.choice1.outcome],
        [negotiation.label, [8,4,-2,-5], negotiation.outcome],
        [revolt.choice3.label, [-9,11,1,3], blockade ? revolt.choice3.blockade : revolt.choice3.outcome],
      ],
    },
    {
      title: msg.community.sharedValues.title, why: msg.community.sharedValues.why, story: msg.community.sharedValues.story,
      question: msg.community.sharedValues.question,
      options: [
        [msg.community.sharedValues.choice1.label, [9,1,5,4], msg.community.sharedValues.choice1.outcome],
        [msg.community.sharedValues.choice2.label, [3,10,1,5], msg.community.sharedValues.choice2.outcome],
        [msg.community.sharedValues.choice3.label, [1,4,5,9], msg.community.sharedValues.choice3.outcome],
      ],
    },
  ];
  const first = mind.peoples?.[0];
  if (!mind.isolated && first) {
    const t = msg.neighbourWorld, venture = t[first.id];
    const meeting = story[8];
    meeting.meetingScene = first.id;
    meeting.title = venture.title;
    meeting.story = formatText(venture.offer, { name: neighbourName(first.id, mind.guide) });
    meeting.question = t.question;
    meeting.why = [t.why, ...msg.community.strangers.why.slice(1)];
    meeting.options[0] = [venture.share, meeting.options[0][1], venture.result];
    meeting.options[1][0] = t.trade;
    meeting.options[2][0] = t.seize;
  }
  if (mind.expanded && mind.habitat) {
    const v = msg.communityView;
    const skill = foragingSkill(mind.choices);
    if (skill) {
      const shared = skill === 'many' || skill === 'recovered';
      story[5].legacy = shared ? v.skill : v.scarce;
      if (shared) story[5].options[1][1][3] += 2;
    }
    // A custom only helps when the new decision actually uses it.
    story[5].protection = { turn: 2, choice: 0, answer: 0, resource: 0, gain: 3, note: v.pool };
    story[11].protection = { turn: 8, choice: 1, answer: 2, resource: 3, gain: 3, note: v.exchange };
    story[13].protection = { turn: 9, choice: 1, answer: 2, resource: 2, gain: 3, note: v.mediation };
  }
  return culturalMeetings(story, mind, solo);
}

export const socialAdvice = [
  msg.community.advice.cohesion,
  msg.community.advice.freedom,
  msg.community.advice.order,
  msg.community.advice.welfare,
];

export const communityWait: Option[1] = [-3, -3, -3, -3];

export function organize(state: Community, story: Question[], choice: number) {
  const turn = state.choices.length;
  const step = story[turn];
  const wait: Option = [msg.actions.wait, communityWait, msg.community.wait];
  const [label, delta, outcome] = choice === 3 ? wait : step.options[choice];
  const p = step.protection;
  const help = p && state.choices[p.turn] === p.choice && (p.answer === undefined || choice === p.answer) ? p : undefined;
  const scores = state.scores.map((n,i) => Math.min(100, Math.max(0, n + delta[i] + (help?.resource === i ? help.gain : 0))));
  const council = state.formLegacy && turn === 9 && choice === 1 && state.choices[8] < 2 && scores[0] > 0 && scores[0] < 100;
  if (council) scores[0]++;
  const legacy = applyLegacy(state, 5, state.scores, scores, choice === 3);
  const formNote = legacyNote(state, legacy, 5, traits);
  const last = turn === story.length - 1;
  const risks = scores.flatMap((n,i) => !n || (last && n < socialGoal) ? [i] : []);
  const failure = last && choice === 3 ? msg.community.undecided
    : risks.length ? formatText(msg.community.collapse, { traits: risks.map(i => traits[i]).join('», «') }) : undefined;
  return {
    next: { ...state, ...legacy, choices: [...state.choices, choice], scores },
    label, formNote, note: [help?.note, outcome, council && msg.pioneers.council, formNote].filter(Boolean).join(' '),
    duration: choice === 3 ? socialTime.wait : socialTime.decision, risks, failure,
    advice: last && choice === 3 ? msg.community.chooseValue : socialAdvice[risks[0]],
  };
}
