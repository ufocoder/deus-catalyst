import EvolutionTrail from './EvolutionTrail';
import { identity } from '../game/culture';
import { createSignal, For, Show, type JSX } from 'solid-js';
import CivilHistory, { type CivilProps } from './CivilHistory';
import './civilHistory.css';
import { cellProfile } from '../game/cellProfile';
import { chronicle, journalEntry, type JournalRecord } from '../game/journal';
import { neighbourFate, neighbourProgress } from '../game/neighbours';
import { creatureForm, speciesName } from '../morphology';
import { msg } from '../locales/index.ts';

export default function Chronicle(props: CivilProps & { statistics: () => JSX.Element }) {
  const g = props.game;
  const copy = msg.chronicle;
  const { highlights, crisis } = chronicle(g.history());
  const pact = g.foundation()?.charter;
  const mind = g.heritage();
  const isolatedStory = mind?.isolated && g.neighbours().known.has('weavers')
    ? neighbourFate(g.origin(), g.biology()).story : undefined;
  const roots = () => [
    g.decisions().length && cellProfile(g.decisions()).caption.join(' · '),
    g.names().species + ' · ' + speciesName(creatureForm(g.origin(), g.biology())),
    mind && (identity(mind).join(' · ') || msg.mind.paths[mind.path].name),
    g.foundation()?.way && msg.culture.ways[g.foundation()!.way!].name,
    pact?.name,
    (!g.foundation()?.way || g.foundation()?.way === 'engineer') && g.names().settlement,
    g.names().civilization,
    !g.fate() && g.horizon() === 'flight' && `«${g.names().ship}»`,
  ].filter(Boolean);
  function entry(record: JournalRecord) {
    const { event, action } = journalEntry(record.text);
    return <><strong>{event}</strong><Show when={action}> · {action}</Show></>;
  }
  const [tab, choose] = createSignal('civilization');
  const pages = ['species','civilization','results'] as const;
  return <section class="chronicle">
    <div class="civil-tabs"><For each={pages}>{page =>
      <button aria-pressed={tab() === page} onClick={() => choose(page)}>{msg.civilHistory[page]}</button>
    }</For></div>
    <Show when={tab() === 'civilization'}><CivilHistory {...props} /></Show>
    <Show when={tab() === 'species'}>
    <h3>{copy.origins}</h3>
    <Show when={g.lineage().length}><EvolutionTrail game={g} compact /></Show>
    </Show>
    <Show when={tab() === 'results'}>
    <h3>{g.names().civilization}</h3>
    <p>{roots().join(' → ')}</p>
    <Show when={highlights.length}>
      <h3>{copy.choices}</h3>
      <ol><For each={highlights}>{item => <li>{entry(item)}</li>}</For></ol>
    </Show>
    <Show when={crisis}>{item => <>
      <h3>{item().loss ? copy.loss : copy.crisis}</h3>
      <p>{entry(item())}</p>
    </>}</Show>
    <Show when={mind && (mind.isolated || g.surface().settlements.length)}>
      <details><summary>{copy.neighbours}</summary>
      <Show when={mind?.isolated}>{isolatedStory} {msg.mind.onlySpecies}</Show>
      <For each={g.surface().settlements}>{site =>
        <p><strong style={{ color: site.color }}>{site.name}</strong> · {msg.colonies[site.stage]}<br />
          {neighbourProgress(mind!, site.id, g.community()?.choices, g.foundation(), g.city()?.society, g.fate()?.choices.length)}</p>
      }</For>
      </details>
    </Show>
    <details><summary>{msg.voyageResult.statistics}</summary>{props.statistics()}</details>
    </Show>
  </section>;
}
