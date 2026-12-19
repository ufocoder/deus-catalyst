import { children, For, Show, type JSX } from 'solid-js';
import type { Game } from '../game/createGame';
import { traitEffects } from '../game/indicators';
import { faculties, paths } from '../game/mind';
import { cellTurns } from '../scenarios/evolution';
import { formatAge } from '../presentation';
import { bodyForm, creatureHabitat, specialization, speciesName } from '../morphology';
import Specimen from '../Specimen';
import Finale from './Finale';
import ReplayEpisode from './ReplayEpisode';
import ResultIcon from './ResultIcon';

type SummaryProps = {
  label: string;
  title: string;
  description: JSX.Element;
  artwork: JSX.Element;
  children: JSX.Element;
};

export function SummaryLayout(props: SummaryProps) {
  const split = () => props.title.lastIndexOf(' ') + 1;
  return (
    <section class="legacy-screen first-cell">
      <header class="cell-intro">
        <div class="eyebrow">{props.label}</div>
        <h1>{props.title.slice(0, split())}<span>{props.title.slice(split())}</span></h1>
        <p>{props.description}</p>
      </header>
      <figure class="cell-portrait">{props.artwork}</figure>
      <div class="cell-summary episode-actions">{props.children}</div>
    </section>
  );
}

export function ChapterSummary(props: SummaryProps & { game: Game; next: string; advance: () => void }) {
  const effects = children(() => props.children);
  const estimate = () => {
    const screen = props.game.screen();
    // At 10,000 years per turn, allow for crises and up to two repairs.
    if (screen === 'mind') return '240–280 тыс. лет';
    if (screen === 'ending') return '1–1,3 млн лет';
    const route = props.game.biologyRoute();
    const steps = screen === 'legacy' ? route.slice(0, cellTurns) : route.slice(cellTurns);
    const base = steps.reduce((sum, step) => sum + (step.duration ?? 0), 0);
    return base ? Math.round(base * .8) + '–' + Math.round(base * 1.3) + ' млн лет' : undefined;
  };
  return (
    <SummaryLayout {...props}>
      <EpisodeTime game={props.game} />
      <Show when={estimate()}>{time =>
        <div class="voyage-time">На следующий эпизод понадобится примерно <span>{time()}</span></div>
      }</Show>
      <Show when={effects()}>
        <div class="inherited-effects">
          <h2>Что унаследуют потомки</h2>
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
  return <div class="voyage-time episode-time">Этап занял <span>
    {duration() < 1 ? Math.round(duration() * 1000) + ' тыс. лет' : formatAge(duration())}
  </span></div>;
}

export default function EpisodeSummary({ game }: { game: Game }) {
  const { biology, decisions, origin, stats, screen, unlocked } = game;
  if (screen() === 'legacy') {
    const effects = traitEffects(unlocked(), origin().kind);
    return (
      <ChapterSummary game={game} label="Первый эпизод завершён" title="Клеточная жизнь"
        description="Первые клетки растут, делятся и передают свои признаки потомкам."
        artwork={<Specimen home={origin()} kind="cell" title="Первые клетки" chemistry={decisions()}
          biology={biology()} stage={0} phase={0} intellect={0} />}
        next="Ко второму эпизоду" advance={game.beginEpisodeTwo}>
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
      <ChapterSummary game={game} label="Второй эпизод завершён" title="Первый организм"
        description="Клетки образовали ткани и теперь живут как единое целое."
        artwork={<Specimen home={origin()} kind="creature" title={form} chemistry={decisions()}
          biology={biology()} stage={1} phase={0} intellect={stats().intellect} />}
        next="К третьему эпизоду" advance={game.beginCreatures}>
        <p>{form}</p>
        <p>{{ water: 'Жизнь в воде', air: 'Жизнь в облаках', land: 'Жизнь на суше' }[habitat]}</p>
      </ChapterSummary>
    );
  }

  const path = paths[game.initialMind().path];
  const movement = specialization(origin(), biology());
  return (
    <ChapterSummary game={game} title="Опыт поколений"
      label={game.biologyRoute()[0].chapter ? 'Третий эпизод завершён' : 'Эволюция вида завершена'}
      description="Взрослые учат детёнышей тому, что узнали сами. Теперь удачные приёмы переживают своих первооткрывателей."
      artwork={<Finale game={game} scene="teaching" />}
      next="К четвёртому эпизоду" advance={game.beginMind}>
      <p>{path[0]}{movement && ' · ' + movement}</p>
      <p>Преимущество в развитии — {faculties[path[5]].toLowerCase()}</p>
    </ChapterSummary>
  );
}
