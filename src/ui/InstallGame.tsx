import { createSignal, Show } from 'solid-js';
import type { msg } from '../locales/index.ts';

type InstallPrompt = Event & { prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }> };
const [invitation, setInvitation] = createSignal<InstallPrompt>();
const standalone = matchMedia('(display-mode: standalone)');
const [installed, setInstalled] = createSignal(standalone.matches ||
  !!(navigator as Navigator & { standalone?: boolean }).standalone);
const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const android = /Android/.test(navigator.userAgent);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    setInvitation(event as InstallPrompt);
  });
  window.addEventListener('appinstalled', () => {
    setInvitation(undefined);
    setInstalled(true);
  });
  standalone.addEventListener('change', () => setInstalled(standalone.matches));
  void registerWorker();
}

async function registerWorker() {
  try {
    await navigator.serviceWorker.register('../sw.js', { updateViaCache: 'none' });
  } catch {
    // The game remains playable online if storage is unavailable.
  }
}

export default function InstallGame(props: { text: typeof msg.install }) {
  const [help, setHelp] = createSignal(false);
  async function install() {
    const prompt = invitation();
    if (!prompt) return setHelp(!help());
    setInvitation(undefined);
    try {
      const result = await prompt.prompt();
      if (result?.outcome === 'accepted') setInstalled(true);
    } catch { setHelp(true); }
  }
  return <Show when={import.meta.env.PROD && !installed() && (invitation() || apple || android)}>
    <button type="button" aria-expanded={invitation() ? undefined : help()} onClick={install}>
      {props.text.action}
    </button>
    <Show when={help()}><p class="install-help" role="status">{apple ? props.text.ios : props.text.android}</p></Show>
  </Show>;
}
