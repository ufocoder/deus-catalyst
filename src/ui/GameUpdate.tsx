import { createEffect, createSignal, onCleanup, onMount, Show } from 'solid-js';
import type { msg } from '../locales/index.ts';
import { applying, applyUpdate, updated, updateReady } from './updateService';
import './gameUpdate.css';

type Text = typeof msg.prologue.update;
const [dismissed, dismiss] = createSignal<string>();

function visible() {
  const [shown, setShown] = createSignal(!document.hidden);
  function sync() { setShown(!document.hidden); }
  document.addEventListener('visibilitychange', sync);
  onCleanup(() => document.removeEventListener('visibilitychange', sync));
  return shown;
}

export function UpdateNotice(props: { text: Text; menu?: () => void; paused: boolean }) {
  const shown = visible();
  const [seconds, setSeconds] = createSignal(7);
  const later = () => dismiss(updateReady());
  const open = () => shown() && !applying() && !props.paused && updateReady() && dismissed() !== updateReady();
  createEffect(() => {
    if (!open()) return;
    if (props.menu) {
      const timeout = window.setTimeout(later, 10000);
      onCleanup(() => clearTimeout(timeout));
      return;
    }
    setSeconds(7);
    const timer = window.setInterval(() => {
      if (!open()) return;
      if (seconds() === 1) applyUpdate(false);
      else setSeconds(n => n - 1);
    }, 1000);
    onCleanup(() => clearInterval(timer));
  });
  return <Show when={open()}>
    <aside class="update-notice" onKeyDown={e => e.stopPropagation()}>
      <span class="update-symbol" aria-hidden="true">↓</span>
      <div>
        <strong role="status">{props.text.ready}</strong>
        <div>{props.menu ? props.text.play : props.text.countdown.replace('{n}', String(seconds()))}</div>
      </div>
      <Show when={props.menu} keyed fallback={<button onClick={later}>{props.text.later}</button>}>
        {menu => <>
          <button onClick={() => { later(); menu(); }}>{props.text.menu}</button>
          <button class="update-close" aria-label={props.text.later} onClick={later}>×</button>
        </>}
      </Show>
    </aside>
  </Show>;
}

export function UpdateButton(props: { text: Text; resume: boolean; blocked: boolean; preview: boolean }) {
  const [failed, setFailed] = createSignal(false);
  return <Show when={updateReady()}>
    <div class="update-action">
      <strong>{props.text.ready}</strong>
      <Show when={!props.blocked && !failed()} fallback={<span role="alert">{props.text.error}</span>}>
        <span>{props.resume ? props.text.restore : props.preview ? props.text.preview : props.text.cover}</span>
        <button onClick={() => setFailed(!applyUpdate(props.resume))}>{props.text.apply}</button>
      </Show>
    </div>
  </Show>;
}

export function UpdateStatus(props: { text: Text }) {
  const [done, setDone] = createSignal(!!updated);
  let dialog!: HTMLDialogElement;
  onMount(() => {
    if (!updated) return;
    const timeout = window.setTimeout(() => setDone(false), 4000);
    onCleanup(() => clearTimeout(timeout));
  });
  createEffect(() => { if (applying()) dialog.showModal(); });
  return <>
    <Show when={done() && !updateReady()}>
      <div class="update-notice update-done" role="status">{props.text.done}</div>
    </Show>
    <dialog class="update-fade" ref={dialog} onCancel={e => e.preventDefault()} aria-label={props.text.applying}>
      {props.text.applying}
    </dialog>
  </>;
}
