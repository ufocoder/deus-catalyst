// The APK already contains the game. No install prompt or service worker.
export default function InstallGame() {
  return null;
}

declare global {
  interface Window {
    deusBack?: () => void;
  }
}

// Called by MainActivity only. Keep the same dialog, trial and menu semantics
// as the TV remote. Never navigate the WebView away from a running game.
window.deusBack = () => {
  const event = new KeyboardEvent('keydown', {
    key: 'BrowserBack', bubbles: true, cancelable: true,
  });
  if (!(document.activeElement ?? document.body).dispatchEvent(event)) return;
  if (document.querySelector('.prologue:not(.transit) :is(.press-key, .start-actions)')) {
    location.replace('../');
  }
};
