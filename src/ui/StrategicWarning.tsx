import { createMemo, createSignal, Show } from 'solid-js';
import { msg } from '../locales/index.ts';
import { strategicRisk } from '../game/warnings';

// Reveal only the current forecast. Advancing, repairing or receiving a
// discovery creates new options even when the question text stays the same.
export function createStrategicWarning(assisted: boolean, read: () => ReturnType<typeof strategicRisk>) {
  const risk = createMemo(read);
  const [shown, setShown] = createSignal<ReturnType<typeof strategicRisk>>();
  const expanded = () => risk() === shown();
  const Warning = () => <Show when={risk()}>{info =>
    <div class="strategic-warning">
      <span role="status">{info().message}</span>
      <Show when={assisted}>
        <button type="button" aria-expanded={expanded()} onClick={() => setShown(expanded() ? undefined : info())}>
          {expanded() ? msg.statMeter.hideForecast : msg.statMeter.showForecast}
        </button>
      </Show>
    </div>
  }</Show>;
  return { risk, Warning, grouped: (i: number) => !expanded() && risk()?.covers(i) };
}
