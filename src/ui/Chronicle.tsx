import EvolutionTrail from './EvolutionTrail';
import { identity } from '../game/culture';
import { For, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { cellProfile } from '../game/cellProfile';
import { chronicle, journalEntry, type JournalRecord } from '../game/journal';
import { neighbourFate, neighbourProgress } from '../game/neighbours';
import { creatureForm, speciesName } from '../morphology';
import { msg } from '../locales/index.ts';

export default function Chronicle(props: { game: Game }) {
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
  return <section class="chronicle">
    <h3>{copy.origins}</h3>
    <Show when={g.lineage().length}><EvolutionTrail game={g} compact /></Show>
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
      <h3>{copy.neighbours}</h3>
      <Show when={mind?.isolated}>{isolatedStory} {msg.mind.onlySpecies}</Show>
      <For each={g.surface().settlements}>{site =>
        <p><strong style={{ color: site.color }}>{site.name}</strong> · {msg.colonies[site.stage]}<br />
          {neighbourProgress(mind!, site.id, g.community()?.choices, g.foundation(), g.city()?.society, g.fate()?.choices.length)}</p>
      }</For>
    </Show>
    <h3>{msg.voyageResult.statistics}</h3>
  </section>;
}
