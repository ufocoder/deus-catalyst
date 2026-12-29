import { playEffect } from '../soundEffects.ts';
import { msg, formatText } from '../locales/index.ts';
import { children, For, onMount, Show, type JSX } from 'solid-js';
import type { Game } from '../game/createGame';
import { bodySummary } from '../game/formTraits';
import { traitEffects } from '../game/indicators';
import { faculties, paths } from '../game/mind';
import { formatAge } from '../presentation';
import { bodyForm, creatureHabitat, specialization, speciesName } from '../morphology';
import Specimen from '../Specimen';
import Finale from './Finale';
import ReplayEpisode from './ReplayEpisode';
import ResultIcon from './ResultIcon';

type SummaryProps = {
  pulse?: boolean;
  label: string;
  title: string;
  elapsed?: string;
  description: JSX.Element;
  artwork: JSX.Element;
  children: JSX.Element;
};

export function SummaryLayout(props: SummaryProps) {
  onMount(() => playEffect(props.pulse ? 'life' : 'complete'));
  const split = () => props.title.lastIndexOf(' ') + 1;
  return (
    <section class="legacy-screen first-cell episode-summary">
      <header class="cell-intro">
        <div class="eyebrow">{props.label}</div>
        <h1>{props.title.slice(0, split())}<span>{props.title.slice(split())}</span></h1>
        <Show when={props.elapsed}>{elapsed =>
          <div class="voyage-time"><span>{elapsed()}</span> · {msg.voyageResult.duration}</div>
        }</Show>
        <p>{props.description}</p>
      </header>
      <figure class="cell-portrait">{props.artwork}</figure>
      <div class="cell-summary episode-actions">{props.children}</div>
    </section>
  );
}

export function ChapterSummary(props: SummaryProps & { game: Game; next: string; advance: () => void }) {
  const effects = children(() => props.children);
  return (
    <SummaryLayout {...props}>
      <EpisodeTime game={props.game} />
      <Show when={effects()}>
        <div class="inherited-effects">
          <h2>{msg.episodeSummary.inheritance}</h2>
          {effects()}
        </div>
      </Show>
      <button class="primary-action" onClick={props.advance}>
        {props.next} <ResultIcon name="next" />
      </button>
      <ReplayEpisode game={props.game} />
    </SummaryLayout>
  );
}

export function EpisodeTime(props: { game: Game }) {
  const duration = () => Math.round(props.game.episodeElapsed() * 1e6) / 1e6;
  return <div class="voyage-time episode-time">{msg.episodeSummary.duration} <span>
    {duration() < 1 ? formatText(msg.time.thousands, { count: Math.round(duration() * 1000) }) : formatAge(duration())}
  </span></div>;
}

export default function EpisodeSummary({ game }: { game: Game }) {
  const { biology, decisions, origin, stats, screen, unlocked } = game;
  if (screen() === 'legacy') {
    const effects = traitEffects(unlocked(), origin().kind);
    return (
      <ChapterSummary pulse game={game} label={msg.episodeSummary.origins.complete} title={msg.episodeSummary.origins.title}
        description={msg.episodeSummary.origins.description}
        artwork={<Specimen victory home={origin()} kind="cell" title={msg.episodeSummary.origins.art} chemistry={decisions()}
          biology={biology()} stage={0} phase={0} intellect={0} />}
        next={msg.episodeSummary.origins.next} advance={game.beginEpisodeTwo}>
        {effects.length > 0 && <For each={effects}>{([amount, description]) =>
          <p class="trait-effect">
            <b classList={{ penalty: amount < 0 }}>{amount > 0 ? '+' : '−'}{Math.abs(amount)}</b>
            <span>{description}</span>
          </p>
        }</For>}
      </ChapterSummary>
    );
  }

  if (screen() === 'organism') {
    const form = speciesName(bodyForm(origin(), biology()));
    const habitat = creatureHabitat(origin(), biology(), 1);
    return (
      <ChapterSummary game={game} label={msg.episodeSummary.cells.complete} title={msg.episodeSummary.cells.title}
        description={msg.episodeSummary.cells.description}
        artwork={<Specimen victory home={origin()} kind="creature" title={form} chemistry={decisions()}
          biology={biology()} moment="growth" stage={1} phase={0} intellect={stats().intellect} />}
        next={msg.episodeSummary.cells.next} advance={game.beginCreatures}>
        <p>{game.names().species} · {form}</p>
        <p>{{ water: msg.episodeSummary.water, air: msg.episodeSummary.clouds, land: msg.episodeSummary.land }[habitat]}</p>
        <For each={game.showForecasts && bodySummary(origin(), biology())}>{line => <p>{line}</p>}</For>
      </ChapterSummary>
    );
  }

  const path = paths[game.initialMind().path];
  const movement = specialization(origin(), biology());
  return (
    <ChapterSummary game={game} title={msg.episodeSummary.experience}
      label={game.biologyRoute()[0].chapter ? msg.episodeSummary.creatures.complete : msg.episodeSummary.creatures.legacy}
      description={formatText(msg.naming.origins, game.names()) + ' ' + msg.episodeSummary.creatures.description}
      artwork={<Finale game={game} scene="teaching" />}
      next={msg.episodeSummary.creatures.next} advance={game.beginMind}>
      <p>{path[0]}{movement && ' · ' + movement}</p>
      <p>{msg.episodeSummary.advantage} {faculties[path[5]].toLowerCase()}</p>
    </ChapterSummary>
  );
}
