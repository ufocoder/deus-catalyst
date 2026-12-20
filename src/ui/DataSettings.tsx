import { createSignal, onCleanup, Show } from 'solid-js';
import type { msg } from '../locales/index.ts';
import { clearGameData, visitCounter } from '../privacy';

export const visits = visitCounter(import.meta.env.VITE_METRIKA_ID, document.documentElement.lang);

export default function DataSettings(props: { text: typeof msg.prologue.storage; back: () => void }) {
  const copy = props.text;
  const [confirming, setConfirming] = createSignal(false);
  const [failed, setFailed] = createSignal(false);
  const [choice, setChoice] = createSignal(visits.choice());
  let cancel!: HTMLButtonElement;
  let erase!: HTMLButtonElement;
  function refresh(event: StorageEvent) {
    if (event.key === visits.preference || event.key === null) setChoice(visits.choice());
  }
  window.addEventListener('storage', refresh);
  onCleanup(() => window.removeEventListener('storage', refresh));

  function change(allowed: boolean) {
    setFailed(!visits.choose(allowed));
    setChoice(visits.choice());
  }
  function remove() {
    visits.stop();
    if (clearGameData()) location.reload();
    else setFailed(true);
  }
  return <section class="data-settings">
    <Show when={confirming()} fallback={<>
      <p>{copy.local}</p>
      <p>{copy.hosting}</p>
      <a href={`../privacy/${copy.language}.html`} target="_blank" rel="noopener noreferrer">{copy.policy} ↗</a>
      <Show when={visits.available}>
        <fieldset>
          <legend>{copy.analytics}</legend>
          <p>{copy.explain}</p>
          <p>{copy.withdraw}</p>
          <div class="data-options">
            <button type="button" aria-pressed={choice() === true} onClick={() => change(true)}>{copy.allow}</button>
            <button type="button" aria-pressed={choice() === false} onClick={() => change(false)}>{choice() ? copy.revoke : copy.decline}</button>
          </div>
          <small role="status">{choice() ? copy.enabled : copy.disabled}</small>
        </fieldset>
      </Show>
      <button type="button" ref={erase} onClick={() => {
        setFailed(false);
        setConfirming(true);
        cancel.focus();
      }}>{copy.erase}</button>
      <button type="button" class="primary-action" onClick={props.back}>{copy.back}</button>
    </>}>
      <p>{copy.confirm}</p>
      <button type="button" ref={cancel} onClick={() => {
        setFailed(false);
        setConfirming(false);
        erase.focus();
      }}>{copy.cancel}</button>
      <button type="button" class="erase" onClick={remove}>{copy.eraseConfirm}</button>
    </Show>
    <Show when={failed()}><p role="alert">{copy.error}</p></Show>
  </section>;
}
