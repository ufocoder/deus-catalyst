import { hasBranch } from '../render/branches';
import { total } from '../game/ecosystem';
import { createSignal, For, Show } from 'solid-js';
import type { Game } from '../game/createGame';
import { possibleBranches, evolutionHistory, trailPortraits, type Portrait } from '../game/evolutionHistory';
import { evolvedForm, traitSummary } from '../game/formTraits';
import { legacySummary } from '../game/formLegacy';
import { neighbourFate, neighbourStage, neighbours } from '../game/neighbours';
import { msg } from '../locales/index.ts';
import { formatAge } from '../presentation';
import { creatureText } from './sceneText';
import AncestralPortrait from './AncestralPortrait';
import PopulationHistory from './PopulationHistory';
import './evolutionTrail.css';

export default function EvolutionTrail(props: { game: Game; compact?: boolean }) {
  const g = props.game, copy = msg.ancestry;
  const currentForm = evolvedForm(g.origin(), g.biology());
  const detailed = hasBranch(currentForm) || currentForm === 'halo' || currentForm === 'iceSeal';
  const history = evolutionHistory(g.origin(), g.biologyRoute(), g.biologyChoices(), g.lineage(), props.compact, detailed);
  const frames: Portrait[] = props.compact || g.biologyRoute()[0]?.chapter !== 2 ? history : history.flatMap(frame => {
    if (currentForm === 'iceSeal' && !frame.lost && frame.stage === 6 &&
        frame.biology[27] != null && frame.biology[28] == null) {
      const [larva, tail] = msg.lineageView.sealGrowth;
      return [{ ...frame, form: larva, adaptation: .01 }, frame, { ...frame, form: tail, adaptation: .20 }];
    }
    return trailPortraits(frame);
  });
  const last = frames.length - 1;
  const points = g.ecosystem()?.timeline;
  const contacts = g.neighbours();
  const lost = g.biology()[44] !== undefined && contacts.known.has('weavers')
    ? neighbourFate(g.origin(), g.biology()).lost : undefined;
  const branches: Portrait[] = g.successor() || !contacts.known.size ? [] :
    neighbours(g.origin(), g.biology(), contacts.guide).filter(n => contacts.known.has(n.id)).map(n => {
      const { biology, title } = neighbourStage(g.origin(), n.path, g.biology());
      const extinct = points && g.ecosystem()?.species.find(s => s.id === evolvedForm(g.origin(), biology))?.extinct;
      const contact = g.lineage()[g.biologyRoute().findIndex(s => s.discovers === n.id)];
      return { ...frames[last], adaptation: undefined, biology, form: title, choice: n.name, event: contact ? wild.contact + ' · ' + formatAge(contact.age) : msg.chronicle.neighbours,
        medium: '', learning: false, lost: n.id === lost || !!extinct };
    });
  const wild = msg.creatureLife;
  const fork = frames.find(f => f.turn === 38 && !f.cell);
  const actual = frames.findIndex(f => f.turn === 39 && f.adaptation == null);
  const alternatives = !props.compact && fork && actual >= 0
    ? possibleBranches(g.origin(), g.biologyRoute(), g.biologyChoices(), g.lineage(), g.decisions(), fork) : [];
  const hypothetical = frames.length + branches.length;
  const all = [...frames, ...branches, ...alternatives];
  const losses = (g.ecosystem()?.species ?? []).filter(s => s.extinct && s.id !== currentForm)
    .sort((a,b) => a.extinct! - b.extinct!);
  const [view, setView] = createSignal('tree');
  const [generation, setGeneration] = createSignal((points?.length ?? 1) - 1);
  const [left, setLeft] = createSignal(ancestor(last));
  const [right, setRight] = createSignal(last);
  const [highlight, setHighlight] = createSignal(true);
  const ids = frames.map(f => !f.cell && !f.growth && !f.adaptation ? evolvedForm(g.origin(), f.biology) : undefined);
  const origins = frames.filter((_,i) => ids[i] && (ids[i] !== ids[i-1] || frames[i].heir));
  const modes = ['tree','compare','range','legacy'] as const;
  let section!: HTMLDivElement;
  function ancestor(i: number) {
    for (let j = i-1; j >= 0; j--) {
      if (frames[j].form !== frames[i].form || frames[j].lost) return j;
    }
    return Math.max(0, i-1);
  }
  function compare(i: number) {
    setLeft(i >= hypothetical ? actual : i > last ? last : ancestor(i));
    setRight(i || 1);
    setView('compare');
    section.scrollIntoView({block:'nearest'});
  }
  function node(frame: Portrait, i: number) {
    const index = i <= last && !frame.cell && points
      ? points.findIndex(p => Math.abs(p.age - frame.age) < .000001 && p.id === ids[i] && !!p.lost === frame.lost) : -1;
    return <li classList={{ extinct: frame.lost, successor: frame.heir }}>
      <button class="tree-portrait" disabled={last < 1} aria-label={copy.compare + ' · ' + frame.form} onClick={() => compare(i)}>
        <AncestralPortrait game={g} frame={frame} />
      </button>
      <div>
        <Show when={i <= last}><small>{formatAge(frame.age)}{frame.medium && ' · ' + frame.medium}</small></Show>
        <strong>{frame.form}</strong>
        <Show when={frame.lost || frame.heir}><b>{frame.lost ? copy.lost : copy.heir}</b><br /></Show>
        <span>{frame.event} · {frame.choice}</span>
        <Show when={points && index >= 0}>
          <button class="tree-count" onClick={() => {
            setGeneration(index);
            setView('range');
            section.scrollIntoView({block:'nearest'});
          }}>{msg.census.population} {total(points![index])} ›</button>
        </Show>
        <Show when={frame.learning && !props.compact}>
          <small>{msg.lineageView.learning} {frame.intellect}/100</small>
        </Show>
      </div>
    </li>;
  }
  return <div ref={section} class="ancestry">
    <Show when={props.compact && last > 0} fallback={
    <div class="tree-tools">
      <For each={modes}>{mode => <Show when={mode === 'tree' || (mode === 'compare' ? last > 0
        : mode === 'range' ? points?.length : origins.length)}>
        <button aria-pressed={view() === mode} onClick={() => setView(mode)}>{copy[mode]}</button>
      </Show>}</For>

    </div>
    }>
      <select class="trail-view" aria-label={msg.actions.history} value={view()} onChange={e => setView(e.currentTarget.value)}>
        <For each={modes.filter(mode => mode === 'range' ? points?.length : mode === 'legacy' ? origins.length : true)}>
          {mode => <option value={mode}>{copy[mode]}</option>}
        </For>
      </select>
    </Show>
    <Show when={view() === 'tree'}>
      <Show when={last > 0}><small>{copy.hint}</small></Show>
      <ol class="evolution-trail"><For each={frames}>{(f,i) => <>
        {node(f,i())}
        <Show when={f === fork && alternatives.length > 0}>
          <li class="lineage-fork"><details open>
            <summary>{wild.alternatives}</summary>
            <p>{wild.model}</p>
            <div class="fork-cards">
              <For each={[frames[actual], ...alternatives]}>{(branch,j) =>
                <button classList={{ chosen: j() === 0 }} onClick={() => compare(j() ? hypothetical + j() - 1 : actual)}>
                  <AncestralPortrait game={g} frame={branch} />
                  <strong>{branch.form}</strong>
                  <small>{j() === 0 ? wild.actual : branch.choice}</small>
                </button>}
              </For>
            </div>
          </details></li>
        </Show>
      </>}</For></ol>
      <Show when={branches.length}>
        <strong>{msg.chronicle.neighbours}</strong>
        <ol class="evolution-trail offshoots"><For each={branches}>{(f,i) => node(f,last+1+i())}</For></ol>
      </Show>
      <Show when={losses.length > 0}>
        <strong class="vanished">{wild.lost}</strong>
        <For each={losses}>{s => {
          const point = points?.find(p => p.turn === s.extinct);
          return <p class="vanished">{msg.forms[s.id]}{point ? ' · ' + formatAge(point.age) : ''}</p>;
        }}</For>
      </Show>
    </Show>
    <Show when={view() === 'compare'}>
      <div class="portrait-pair">
        <For each={[true,false]}>{first => {
          const index = first ? left : right, other = first ? right : left;
          const frame = () => all[index()];
          return <div>
            <select aria-label={first ? copy.left : copy.right} value={index()}
              onChange={e => (first ? setLeft : setRight)(Number(e.currentTarget.value))}>
              <For each={all}>{(f,i) => <option value={i()}>{i()+1} · {f.form}</option>}</For>
            </select>
            <AncestralPortrait game={g} frame={frame()} compare={highlight() ? all[other()] : undefined} />
            <strong>{frame().form}</strong>
            <small>{index() <= last ? formatAge(frame().age) : index() >= hypothetical ? wild.alternatives : msg.chronicle.neighbours}</small>
            <p>{frame().event} · {frame().choice}</p>
          </div>;
        }}</For>
      </div>
      <label><input type="checkbox" checked={highlight()} onChange={e => setHighlight(e.currentTarget.checked)} /> {copy.highlight}</label>
      <Show when={highlight()}><p>{copy.gold}</p></Show>
      <Show when={!all[right()].cell}><p>{creatureText(g.origin(), all[right()].biology, all[right()].stage)}</p></Show>
    </Show>
    <Show when={view() === 'range' && points} keyed>{data => <PopulationHistory game={g} points={data} initial={generation()} />}</Show>
    <Show when={view() === 'legacy'}>
      <For each={origins}>{frame => {
        const id = evolvedForm(g.origin(), frame.biology)!;
        return <details open={frame === origins.at(-1)}>
          <summary>{frame.form} · {formatAge(frame.age)}</summary>
          <small>{copy.first}</small>
          <p>{frame.event} · {frame.choice}</p>
          <For each={traitSummary(id)}>{trait => <p>{trait}</p>}</For>
          <Show when={frame === origins.at(-1)}>
            <strong>{copy.effects}</strong>
            <p>{msg.formLegacy.rule}</p>
            <For each={legacySummary(id)}>{effect => <p>{effect}</p>}</For>
          </Show>
        </details>;
      }}</For>
    </Show>
  </div>;
}
