import { createMemo, createSignal, For, Show, type JSX } from 'solid-js';
import { remainingTime } from '../game/stars';
import { formatAge } from '../presentation';
import { systemNotes, type System } from '../world';

export function SceneView(props: { system: boolean; microscope?: boolean; emergency?: boolean; children: JSX.Element }) {
  const [large, setLarge] = createSignal(false);
  return (
    <div class="viewport" classList={{ system: props.system, microscope: props.microscope, emergency: props.emergency, enlarged: large() }}>
      {props.children}
      <button class="scene-zoom" aria-expanded={large()} aria-label={large() ? 'Уменьшить изображение' : 'Увеличить изображение'}
        onClick={() => setLarge(!large())}>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <circle cx="8" cy="8" r="6" />
          <path d="M12.5 12.5L18 18M5 8h6" />
          <Show when={!large()}><path d="M8 5v6" /></Show>
        </svg>
      </button>
    </div>
  );
}

type Details = {
  world: System;
  age?: number;
  system: boolean;
  label: string;
  children: JSX.Element;
  news?: string;
  headline?: string;
  danger?: boolean;
};

export function SceneDetails(props: Details) {
  const count = (kind: System['kind']) => props.world.bodies.filter(b => b.kind === kind).length;
  const orbit = () => props.world.bodies.filter(b => b.slot < props.world.home).length + 1;
  const danger = createMemo(() => props.danger || props.world.late);
  const alert = () => (props.world.late ? 'Звезда всё сильнее нагревает планету. ' : '') + (props.news ?? '');
  const names = { rocky: 'Каменистые', giant: 'Газовые', icy: 'Ледяные' };
  const time = () => {
    const left = props.world.remaining;
    return left >= 10000 && !props.world.late ? '≈ ' + Math.round(left / 1000) + ' млрд лет' : remainingTime(left);
  };
  return (
    <>
      <div class="scene-time">
        <span>Возраст <b>{formatAge(props.age ?? props.world.lifetime - props.world.remaining)}</b></span>
        <span classList={{ urgent: props.world.late }}>Осталось <b>{time()}</b></span>
      </div>
      <Show when={danger()}>
        <p class="scene-alert" role="status">
          {alert()}
        </p>
      </Show>
      <details class="scene-info" classList={{ danger: danger() }}>
        <summary>
          {props.world.late ? 'Звезда нагревает планету' : props.headline || (props.system ? 'Влияние соседних планет' : props.label)}
        </summary>
        <Show when={danger()}><p class="alert-details">{alert()}</p></Show>
        <Show when={!danger() && props.news}><p>{props.news}</p></Show>
        <div class="scene-context">
          <div class="system-key" aria-hidden={!props.system}>
            <p><b>{props.world.star.name} звезда</b><span>Наша орбита · {orbit()}</span></p>
            <For each={['rocky', 'giant', 'icy'] as const}>
              {kind => <Show when={count(kind)}>
                <p class={kind}><b>{names[kind]} × {count(kind)}</b><span>{systemNotes(props.world)[kind]}</span></p>
              </Show>}
            </For>
          </div>
          {props.children}
        </div>
      </details>
    </>
  );
}
