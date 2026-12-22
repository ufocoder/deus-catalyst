import { createSignal, Show } from 'solid-js';
import { Portal } from 'solid-js/web';
import type { msg } from '../locales/index.ts';
import { clearGameData } from '../privacy';

type StorageText = typeof msg.prologue.storage;

export function CoverPrivacy(props: { text: StorageText; openSettings: () => void }) {
  return <Portal>
    <div class="cover-privacy">
      <button type="button" class="storage-notice" aria-haspopup="dialog" onClick={props.openSettings}>
        <span>{props.text.notice}</span>
        <span class="storage-link">{props.text.details}</span>
      </button>
    </div>
  </Portal>;
}

export default function DataSettings(props: { text: StorageText; back: () => void }) {
  const copy = props.text;
  const [confirming, setConfirming] = createSignal(false);
  const [failed, setFailed] = createSignal(false);
  let cancel!: HTMLButtonElement;
  let erase!: HTMLButtonElement;
  function remove() {
    if (clearGameData()) location.reload();
    else setFailed(true);
  }
  return <section class="data-settings">
    <Show when={confirming()} fallback={<>
      <p>{copy.local}</p>
      <p>{copy.hosting}</p>
      <a href={`../privacy/${copy.language}.html`} target="_blank" rel="noopener noreferrer">{copy.policy} ↗</a>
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
