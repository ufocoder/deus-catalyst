import { createSignal } from 'solid-js';
import { currentSave } from '../game/progress';

const marker = 'deus.update';
const entry = document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/startup-"]')?.src;
const [ready, setReady] = createSignal<string>();
export const updateReady = ready;
const [busy, setApplying] = createSignal(false);
export const applying = busy;

function consumeUpdate() {
  const url = new URL(location.href);
  if (url.searchParams.get('game-updated') === '1') {
    url.searchParams.delete('game-updated');
    history.replaceState(history.state, '', url);
    return 'cover';
  }
  try {
    const value = sessionStorage.getItem(marker);
    if (!value) return;
    sessionStorage.removeItem(marker);
    const { target, resume } = JSON.parse(value);
    if (target === entry) return resume ? 'resume' : 'cover';
  } catch { /* Storage is optional on the cover. */ }
}

export const updated = consumeUpdate();

export async function registerWorker() {
  const workers = navigator.serviceWorker;
  workers.addEventListener('message', event => {
    if (event.data?.type !== 'deus:update' || event.source !== workers.controller) return;
    event.ports[0]?.postMessage('received');
    if (entry && event.data.entry !== entry) setReady(event.data.entry);
  });
  try {
    const registration = await workers.register('../sw.js', { updateViaCache: 'none' });
    let checking = false;
    async function check() {
      if (checking || registration.installing || !navigator.onLine) return;
      checking = true;
      try {
        await registration.update();
      } catch { /* Keep playing the installed release offline. */ }
      finally { checking = false; }
    }
    void check();
    window.setInterval(check, 15 * 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void check(); });
    window.addEventListener('online', check);
  } catch { /* The game remains playable online without a service worker. */ }
}

export function applyUpdate(resume: boolean) {
  if (applying() || !ready()) return false;
  if (resume && !currentSave()) return false;
  try {
    sessionStorage.setItem(marker, JSON.stringify({ target: ready(), resume }));
  } catch {
    if (resume) return false;
  }
  setApplying(true);
  window.setTimeout(() => location.reload(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350);
  return true;
}
