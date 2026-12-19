/* @refresh reload */
import { render } from 'solid-js/web';
import App from './App';
import './base.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Не найден элемент #root');
}

try {
  localStorage.setItem('deus.language', document.documentElement.lang);
} catch { /* The language URL also works when storage is disabled. */ }

// Safari and desktop browsers can send zoom gestures outside the touch-action API.
document.addEventListener('gesturestart', (event) => event.preventDefault(), { passive: false });
document.addEventListener('wheel', (event) => {
  if (event.ctrlKey || event.metaKey) event.preventDefault();
}, { passive: false });
document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && !event.altKey && ['+', '=', '-', '_', '0'].includes(event.key)) {
    event.preventDefault();
  }
});

// Prologue reuses the pre-rendered header when it mounts the animated galaxy.
root.replaceChildren();
render(() => <App />, root);
