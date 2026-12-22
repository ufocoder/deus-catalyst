import { createSignal, Show } from 'solid-js';
import type { msg } from '../locales/index.ts';
import { clearGameData, visitCounter } from '../privacy';

const localPreview = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
export const visits = visitCounter(import.meta.env.VITE_METRIKA_ID, document.documentElement.lang, localPreview);
type StorageText = typeof msg.prologue.storage;
const [choice, setChoice] = createSignal(visits.choice());

export function refreshVisits() {
  const allowed = visits.choice();
  if (!allowed) visits.stop();
  setChoice(allowed);
}

function VisitOptions(props: { text: StorageText; onSaved?: () => void }) {
  const [failed, setFailed] = createSignal(false);
  function change(allowed: boolean) {
    const saved = visits.choose(allowed);
    setFailed(!saved);
    refreshVisits();
    if (saved) props.onSaved?.();
  }
  return <>
    <div class="data-options">
      <button type="button" aria-pressed={choice() === true} onClick={() => change(true)}>{props.text.allow}</button>
      <button type="button" aria-pressed={choice() === false} onClick={() => change(false)}>{choice() ? props.text.revoke : props.text.decline}</button>
    </div>
    <Show when={failed()}><p role="alert">{props.text.error}</p></Show>
  </>;
}

export function CoverPrivacy(props: { text: StorageText; openSettings: () => void }) {
  const copy = props.text;
  const [answered, setAnswered] = createSignal(false);
  let settings!: HTMLButtonElement;
  return <div class="cover-privacy">
    <Show when={visits.available && choice() === undefined}>
      <section class="visit-invite data-settings" aria-label={copy.analytics}>
        <p><strong>{copy.invite}</strong></p>
        {/* Temporary layout preview: use the published banner copy even on localhost. */}
        <p>{copy.terms}{' '}
          <a href={`../privacy/${copy.language}.html`} target="_blank" rel="noopener noreferrer"
            title={copy.policy} aria-label={`${copy.more} — ${copy.policy}`}>{copy.more} ↗</a>
        </p>
        <VisitOptions text={copy} onSaved={() => {
          setAnswered(true);
          settings.focus({ preventScroll: true });
        }} />
      </section>
    </Show>
    <button ref={settings} type="button" class="storage-notice" aria-haspopup="dialog" onClick={props.openSettings}>
      <span aria-live="polite">{answered() && choice() !== undefined ? (choice() ? copy.enabled : copy.disabled) : copy.notice}</span>
      <span class="storage-link">{copy.details}</span>
    </button>
  </div>;
}

export default function DataSettings(props: { text: StorageText; back: () => void }) {
  const copy = props.text;
  const [confirming, setConfirming] = createSignal(false);
  const [failed, setFailed] = createSignal(false);
  let cancel!: HTMLButtonElement;
  let erase!: HTMLButtonElement;
  refreshVisits();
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
          <p>{visits.preview ? copy.preview : copy.withdraw}</p>
          <VisitOptions text={copy} />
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
