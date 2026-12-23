import { useReading } from './audioMood';
import { playEffect, type SoundEffect } from '../soundEffects.ts';
import { msg } from '../locales/index.ts';
import type { Report } from '../game/turnReport';
import { turnFocus } from '../game/observation';
import { createEffect, For, on, Show } from 'solid-js';

export function ObservationTabs<T extends string>(props: {
  tabs: readonly T[];
  selected: T;
  select: (tab: T) => void;
  labels?: Record<T, string>;
  source?: T;
  sound?: SoundEffect;
  obscured?: boolean;
  subject: T;
  turn?: Report;
}) {
  useReading(() => props.source && !props.obscured ? 'danger' : 'neutral');
  const name = (tab: T) => props.labels?.[tab] ?? tab;
  // Sample once per question. Switching tabs manually never triggers a reset.
  let previousTabs: readonly T[] | undefined;
  createEffect(on(() => props.turn, () => {
    const tabs = props.tabs;
    props.select(turnFocus(tabs, props.subject, props.source, previousTabs));
    previousTabs = tabs;
  }));
  // A new question can already be mounted behind the previous turn's film.
  createEffect(on([() => props.turn, () => props.obscured], () => {
    const source = props.source;
    if (!source || props.obscured) return;
    if (props.sound) return playEffect(props.sound);
    playEffect(source === 'star' || source === msg.tabs.system ? 'system' :
      source === 'planet' || source === msg.tabs.planet ? 'planet' : 'local');
  }));
  return (
    <div class="world-head">
      <div class="view-switch" role="group" aria-label={msg.feedback.observation}>
        <For each={props.tabs}>{tab =>
          <button aria-pressed={props.selected === tab}
            aria-description={props.source === tab ? msg.feedback.threat : undefined}
            classList={{ 'event-source': props.source === tab }} onClick={() => props.select(tab)}>
            <Show when={props.source === tab}><span aria-hidden="true">⚠</span></Show>
            {name(tab)}
          </button>
        }</For>
      </div>
    </div>
  );
}
