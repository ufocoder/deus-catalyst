import { msg } from '../locales/index.ts';
import { journalEntry, type JournalRecord } from './journal.ts';
import type { Foundation } from './foundation.ts';
import type { Mind } from './mind.ts';
import { diplomats, neighbourFate, neighbours, neighbourStage } from './neighbours.ts';
import { settlementPlan } from './settlements.ts';
import { evolvedForm } from './formTraits.ts';
import { instincts } from './wildlife.ts';
import type { World } from '../world.ts';
import type { Ecosystem } from './ecosystem.ts';
import type { Game } from './createGame.ts';

export type EraScene = 'community' | 'settlement' | 'trial' | 'growth' | 'orbit' | 'ending';
export type Era = { scene: EraScene; title: string; caption: string; record?: JournalRecord };

// Rebuild from committed decisions. Older saves without a chapter boundary
// can show their settlements without borrowing events from another episode.
export function civilHistory(home: World, body: readonly number[], history: readonly JournalRecord[],
  mind: Mind | undefined, town: Foundation | undefined, ending: string, caption: string, ecosystem?: Ecosystem) {
  const way = town?.way ?? 'engineer';
  const copy = msg.civilHistory, words = copy[way];
  const society: JournalRecord[] = [], building: JournalRecord[] = [], project: JournalRecord[] = [];
  let chapter: JournalRecord['chapter'];
  for (const item of history) {
    if (item.chapter) { chapter = item.chapter; continue; }
    if (chapter === 'society') society.push(item);
    if (chapter === 'civilization') building.push(item);
    if (chapter === 'space') project.push(item);
  }
  const decision = (item: JournalRecord) => item.milestone === 'decision' && journalEntry(item.text).action;
  const founding = society.find(decision);
  const turns = building.filter(r => journalEntry(r.text).action && !r.encounter && !r.tradition);
  const crisis = building.filter(r => r.disaster).sort((a,b) => (b.loss ?? 0) - (a.loss ?? 0))[0];
  const growth = building.filter(decision).at(-1);
  const shortage = crisis?.disaster === msg.hazards.hunger;
  const damage = crisis?.disaster === msg.hazards.catastrophe;
  const trial = crisis ?? turns[Math.floor(turns.length / 2)];
  const plan = settlementPlan(home, body);
  const form = evolvedForm(home, body);
  const instinct = form && instincts[form];
  const choice = town?.choices[2] ?? 0;
  const style = plan.style + (instinct?.[3] ?? 0);
  const contact = mind && !mind.isolated ? diplomats(mind) : undefined;
  const partner = town?.charter?.partner ?? town?.charter?.delegate;
  const peer = contact && (partner ?? (contact.allied || contact.rival >= 0 ? contact.friend : contact.other));
  const visitor = peer && neighbours(home, body, mind?.guide).find(n => n.id === peer);
  const other = visitor && neighbourStage(home,visitor.path,body).biology;
  const otherForm = other && evolvedForm(home,other);
  const vanished = otherForm && ecosystem?.species.some(s => s.id === otherForm && s.extinct);
  const lost = vanished ? peer : mind?.isolated ? neighbourFate(home,body).lost : undefined;
  const neighbour = vanished ? undefined : other;
  const trade = way === 'engineer' && peer === contact?.friend && town?.choices[6] === 1;
  const relation = !visitor || !neighbour ? 'alone' : partner || contact?.allied || trade ? 'ally'
    : (mind?.[visitor.id] ?? 0) < 0 ? 'rival' : 'neutral';
  const workshop = town?.workshop;
  const discovery = form && workshop === 1 ? msg.pioneers.inventions[form] : undefined;
  const eras: Era[] = [
    { scene:'community', title:copy.first, caption:town?.charter?.name ?? copy.beginnings, record:founding },
    { scene:'settlement', title:words.start, caption:msg.culture.ways[way].label, record:turns[1] },
    { scene:'trial', title:crisis ? copy.crisis : copy.towns, caption:trial ? journalEntry(trial.text).event : plan.place, record:trial },
    { scene:'growth', title:words.peak, caption:discovery ?? words.growth, record:growth },
    { scene:'orbit', title:copy.orbit, caption:words.world, record:project.find(decision) },
    { scene:'ending', title:ending, caption, record:project.at(-1) },
  ];
  return { workshop, sense: mind?.sense, way, eras, plan, form, style, choice, neighbour, relation, lost, shortage, damage, crisis, peer,
    scale: Math.max(0, Math.min(1, (town?.scores[1] ?? 50) / 100)),
    seed: home.terrainSeed + style * 13 + choice * 5 };
}

export type CivilHistory = ReturnType<typeof civilHistory>;
export function playedHistory(game: Game, ending: string, caption: string) {
  return civilHistory(game.origin(), game.biology(), game.history(), game.heritage(), game.foundation(), ending, caption, game.ecosystem());
}
