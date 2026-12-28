/* @refresh reload */
import { render } from 'solid-js/web';
import App from './App';
import { installRemote } from './ui/remote';
import './base.css';
import './ui/InstallGame';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Не найден элемент #root');
}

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
installRemote();
const url = new URL(location.href);
const resume = url.searchParams.get('resume') === '1';
if (resume) {
  url.searchParams.delete('resume');
  history.replaceState(history.state, '', url);
}
if (import.meta.env.DEV && import.meta.env.MODE === 'test' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
  import('./testing/TestMenu').then(({ default: TestMenu }) => {
    document.getElementById('startup')?.remove();
    render(() => <TestMenu />, root);
  });
} else {
  render(() => <App resumeOnLoad={resume} />, root);
}
