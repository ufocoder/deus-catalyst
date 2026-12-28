import { onBackButtonPress } from '@tauri-apps/api/app';
import { isTauri } from '@tauri-apps/api/core';

// The APK already contains the game. No install prompt or service worker.
export default function InstallGame() {
  return null;
}

if (isTauri() && /Android/.test(navigator.userAgent)) {
  void onBackButtonPress(({ canGoBack }) => {
    const event = new KeyboardEvent('keydown', {
      key: 'BrowserBack', bubbles: true, cancelable: true,
    });
    if (!(document.activeElement ?? document.body).dispatchEvent(event)) return;
    // An unhandled Back during a scene change must not unload the game.
    if (!document.querySelector('.prologue:not(.transit) :is(.press-key, .start-actions)')) return;
    if (canGoBack) history.back();
    else location.replace('../');
  });
}
