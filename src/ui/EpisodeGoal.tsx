import { ScienceText } from './Glossary';
import { msg, formatText } from '../locales/index.ts';
import { novaDuration, novaMission } from '../game/supernova';
import { cityDuration } from '../game/civilizationLegacy';
import { socialTime } from '../game/community';
import Community from './Community';
import { foundationTime } from '../game/foundation';
import Settlement from './Settlement';
import { turnTimeRanges } from '../game/turn';
import StellarClock from './StellarClock';
import type { Game } from '../game/createGame';
import type { EpisodeNumber } from '../game/types';
import { discoveryLegacy } from '../game/rareEvents';
import { traditionBonus } from '../game/tradition';
import { resources } from '../game/foundation';
import { domains } from '../society';
import Planet from '../Planet';
import Specimen from '../Specimen';
import { Show } from 'solid-js';
export const missions = {
  1: msg.missions.origins,
  2: msg.missions.cells,
  3: msg.missions.creatures,
  4: msg.missions.mind,
  5: msg.missions.society,
  6: msg.missions.civilization,
  7: msg.missions.space,
  nova: {
    title: novaMission[0],
    copy: novaMission[1],
    win: msg.missions.nova.win,
  },
};

function turnTime(millions: number) {
  if (millions < 1) return formatText(msg.time.thousands, { count: Math.round(millions * 1000) });
  return formatText(msg.time.millions, { count: millions.toLocaleString(msg.meta.numberLocale, { maximumFractionDigits: 3 }) });
}

function timeRange({ min, max }: { min: number; max: number }, compact = false) {
  if (min === max) return turnTime(min);
  if (compact && (min < 1) === (max < 1)) {
    const start = min < 1 ? Math.round(min * 1000) : min.toLocaleString(msg.meta.numberLocale);
    return `${start}–${turnTime(max)}`;
  }
  const lower = min < 1 ? formatText(msg.missions.thousands, { count: Math.round(min * 1000) }) : min.toLocaleString(msg.meta.numberLocale);
  return formatText(msg.missions.range, { min: lower, max: turnTime(max) });
}

function timeRule(g: Game, n: EpisodeNumber) {
  if (n === 5 || n === 6) {
    const time = n === 5 ? socialTime : foundationTime;
    return formatText(msg.missions.decisionTime, { decision: turnTime(time.decision), wait: turnTime(time.wait) });
  }
  if (n === 7) return formatText(msg.missions.spaceTime, { duration: turnTime(cityDuration(g.foundation())) });
  if (n === 4) return msg.missions.mindTime;
  if (g.isNova()) {
    const world = g.planet();
    return formatText(msg.missions.decisionTime, { decision: turnTime(novaDuration(world, false)), wait: turnTime(novaDuration(world, true)) });
  }
  if (n === 1) {
    const forecasts = g.forecasts();
    const waiting = forecasts.at(-1);
    if (!waiting) return '';
    return formatText(msg.missions.firstDecisionTime, { decision: turnTime(forecasts[0].elapsed), wait: turnTime(waiting.elapsed) });
  }
  const { regular, disaster } = turnTimeRanges(g.planet(), g.biologyRoute(), n);
  if (!disaster) return formatText(msg.missions.decisionTime, { decision: timeRange(regular.decision), wait: timeRange(regular.wait) });
  return (
    <table class="turn-times" aria-label={msg.missions.turnDuration}>
      <thead>
        <tr><th scope="col">{msg.missions.kind}</th><th scope="col">{msg.missions.decision}</th><th scope="col">{msg.missions.wait}</th></tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">{msg.missions.regular}</th>
          <td>{timeRange(regular.decision, true)}</td>
          <td>{timeRange(regular.wait, true)}</td>
        </tr>
        <tr>
          <th scope="row">{msg.missions.catastrophe}</th>
          <td>{timeRange(disaster.decision, true)}</td>
          <td>{timeRange(disaster.wait, true)}</td>
        </tr>
      </tbody>
    </table>
  );
}

export default function EpisodeGoal({ game: g, number: n }: { game: Game; number: EpisodeNumber }) {
  const legacy = n === 2 && !g.biologyRoute()[0].chapter;
  const { title, copy, win } = g.isNova() ? missions.nova : legacy ? {
    title: msg.missions.legacy.title,
    copy: msg.missions.legacy.description,
    win: missions[3].win,
  } : n === 7 && g.fate() ? { title: missions[7].title, copy: msg.culture.livingCopy, win: msg.culture.livingWin } : missions[n];
  return (
    <section class="mission episode-goal">
      <div class="mission-art">
        <Show when={n !== 5 && !(n === 6 && g.heritage()?.habitat) && !(n === 7 && g.fate())}
          fallback={<Community game={g} mind={g.heritage()!} social={g.community()?.choices} path={g.fate()?.path} final={!!g.fate()} />} >
        <Show when={n !== 6} fallback={<Settlement game={g} turns={0} />}>
          <Show
            when={n !== 1}
            fallback={<Planet world={g.planet()} life={g.surface()} decisions={g.decisions()} stats={g.stats()} era="origins" live />}
          >
            <Specimen
              home={g.origin()}
              kind={n === 2 ? 'cell' : 'creature'}
              chemistry={g.decisions()}
              biology={g.biology()}
              title={title}
              stage={n === 2 ? 0 : n === 3 ? 1 : 10}
              cellTurn={n === 2 && !legacy ? 0 : undefined}
              phase={n <= 3 ? 0 : 4}
              intellect={g.stats().intellect}
            />
          </Show>
        </Show>
        </Show>
      </div>
      <div>
        <div class="eyebrow">{g.isNova() ? msg.missions.specialGoal : msg.missions.episodeGoal}</div>
        <h1>{title}</h1>
        <p><ScienceText text={copy} /></p>
        <Show when={discoveryLegacy(g.history(), n)}>{bonus =>
          <p class="discovery-legacy"><strong>{msg.rare.inherited} · {bonus().title}</strong> {n === 7 && g.fate() ? msg.culture.legacyNotes[bonus().index === 0 ? 0 : 1] : bonus().note}</p>
        }</Show>
        <Show when={traditionBonus(g.history(), n, !!g.fate())}>{bonus =>
          <p class="discovery-legacy"><strong>{(n === 7 && !g.fate() ? domains : resources)[bonus().index]} +{bonus().gain}</strong> {bonus().note}</p>
        }</Show>
        <section class="win-conditions">
          <h2>{msg.missions.winConditions}</h2>
          <p>{win} {msg.missions.maintain}</p>
        </section>
        <StellarClock world={g.planet()} />
        <div class="time-rule">{timeRule(g, n)}</div>
      </div>
      <footer>
        <button
          class="primary-action"
          onClick={() => {
            g.startEpisode();
            window.scrollTo(0, 0);
          }}
        >{msg.missions.start} <span>→</span>
        </button>
      </footer>
    </section>
  );
}
