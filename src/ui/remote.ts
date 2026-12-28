import './remote.css';

const controls = 'button, a[href], select, input, textarea, summary, [tabindex="0"]';
const boards = '.journey-map, .meeting-map';
const directions = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

function available(el: HTMLElement) {
  return (
    !el.matches(':disabled') &&
    !el.closest('[hidden],[inert],[aria-hidden="true"]') &&
    el.getClientRects().length > 0 &&
    getComputedStyle(el).visibility === 'visible'
  );
}

function candidates(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>(controls)).filter(available);
}

function preferred(items: HTMLElement[], choice: number) {
  const answers = items.filter((el) => el.matches('.choice'));
  if (answers.length) return answers[Math.min(choice, answers.length - 1)];
  for (const selector of [
    '.press-key, .start-actions button, .difficulty-options button, nav a.recommended',
    '.journey-map button:not([data-link="early"]), .meeting-map button, .signal-parts button',
    '.trial-answers button, .dispatch-row button:last-child, .discovery-option',
    '.primary-action:not(.secondary), .trial-undo',
    '.decision-bar .primary-action, nav a',
  ]) {
    const item = items.find((el) => el.matches(selector));
    if (item) return item;
  }
  return items.find((el) => !el.closest('.topbar-actions, .update-notice, .discovery-toast'));
}

// Prefer aligned neighbours over a closer diagonal control in another panel.
function neighbour(from: HTMLElement, items: HTMLElement[], key: string) {
  const horizontal = key === 'ArrowLeft' || key === 'ArrowRight';
  const sign = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
  const a = from.getBoundingClientRect();
  let best: HTMLElement | undefined,
    distance = Infinity;
  for (const el of items) {
    if (el === from) continue;
    const b = el.getBoundingClientRect();
    const dx = (b.left + b.right - a.left - a.right) / 2;
    const dy = (b.top + b.bottom - a.top - a.bottom) / 2;
    const forward = sign * (horizontal ? dx : dy);
    if (forward < 2) continue;
    const cross = Math.abs(horizontal ? dy : dx);
    const gap = horizontal
      ? Math.max(a.top - b.bottom, b.top - a.bottom)
      : Math.max(a.left - b.right, b.left - a.right);
    const score = forward + cross * 0.65 + Math.max(0, gap) * 3;
    if (score < distance) {
      best = el;
      distance = score;
    }
  }
  return best;
}

export function installRemote() {
  const html = document.documentElement;
  let choice = 0;
  let boardTarget: HTMLElement | undefined;
  let active = false;
  let frame = 0;
  const scope = () =>
    (current()?.closest('dialog[open]') as HTMLDialogElement | null) ??
    document.querySelector<HTMLDialogElement>('dialog[open]') ??
    document.body;
  const current = () => document.activeElement as HTMLElement | null;

  function focus(el?: HTMLElement) {
    if (!el) return;
    el.focus({ preventScroll: true });
    if (el.closest('dialog')) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function restore() {
    frame = 0;
    if (!active) return;
    const root = scope();
    const el = current();
    if (el && root.contains(el) && el.matches(controls) && available(el)) return;
    const items = candidates(root);
    focus(root === document.body ? preferred(items, choice) : items[0]);
  }
  function schedule() {
    if (active && !frame) frame = requestAnimationFrame(restore);
  }
  // Watch control replacement and the inert interval during a decision, not canvas frames.
  const observer = new MutationObserver((changes) => {
    // When the demonstration ends, start on the map rather than replaying it.
    if (
      current()?.matches('.journey-trial .primary-action') &&
      changes.some(
        (change) => change.attributeName === 'disabled' && (change.target as Element).matches('.landmark:enabled'),
      )
    ) {
      focus(document.querySelector<HTMLElement>('.landmark:enabled') ?? undefined);
    }
    schedule();
  });
  function leave() {
    if (!active) return;
    active = false;
    observer.disconnect();
    delete html.dataset.remote;
    choice = 0;
    boardTarget = undefined;
  }
  function enter() {
    if (active) return;
    active = true;
    html.dataset.remote = '';
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'inert', 'hidden', 'open', 'data-panel', 'aria-hidden'],
    });
  }
  function back(root: HTMLElement) {
    if (root instanceof HTMLDialogElement) {
      if (root.dispatchEvent(new Event('cancel', { cancelable: true }))) root.close();
      return true;
    }
    const target = document.querySelector<HTMLElement>(
      '.game-intro, .result-difficulty .back-to-result, .planet-picker .cosmos-actions > .secondary:last-child, .deciding .back-to-world',
    );
    if (target?.matches('.game-intro')) return false; // Prologue owns the cover.
    const action =
      target ??
      document.querySelector<HTMLElement>('.trial-undo:enabled, .topbar-actions .tool[aria-haspopup="dialog"]');
    if (!action || !available(action)) return false;
    action.click();
    return true;
  }
  function move(el: HTMLElement, items: HTMLElement[], key: string) {
    const board = el.closest<HTMLElement>(boards);
    if (board) {
      if (board.matches('.colony-map')) {
        const i = Number(board.dataset.origin);
        const j = i + [-1, 1, -3, 3][directions.indexOf(key)];
        const next = board.querySelectorAll('button')[j];
        // A second deliberate press beyond the selected cell exits to the controls.
        if (next && available(next) && !(next === el && boardTarget === el && key === 'ArrowDown')) {
          boardTarget = next;
          return focus(next);
        }
        boardTarget = undefined;
      } else {
        const next = neighbour(el, candidates(board), key);
        if (next) return focus(next);
      }
      // Leave the board deliberately via its lower edge, never sideways into Undo.
      if (key === 'ArrowDown') focus(items.find((item) => item.matches('.cell-summary button')));
      if (key === 'ArrowUp') focus(items.find((item) => item.matches('.topbar-actions .tool[aria-haspopup]')));
      return;
    }
    if (
      key === 'ArrowUp' &&
      el.closest('.cell-summary') &&
      !neighbour(
        el,
        items.filter((i) => i.closest('.cell-summary')),
        key,
      )
    ) {
      const field = items.find((item) => item.closest(boards));
      if (field) return focus(field);
    }
    if (el.matches('.choice') && (key === 'ArrowUp' || key === 'ArrowDown')) {
      const answers = items.filter((item) => item.matches('.choice'));
      const next = answers[answers.indexOf(el) + (key === 'ArrowUp' ? -1 : 1)];
      if (next) return focus(next);
    }
    focus(neighbour(el, items, key));
  }
  function onKey(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.defaultPrevented) return;
    if (e.key === 'Tab') return leave();
    const key = e.key;
    if (key !== 'ArrowDown') boardTarget = undefined;
    if (key === 'ArrowDown' && e.repeat && current()?.closest('.colony-map')) {
      e.preventDefault();
      return;
    }
    const arrow = directions.includes(key);
    const ok = key === 'Enter' || key === 'Select' || key === 'OK';
    const cancel = ['Escape', 'BrowserBack', 'GoBack'].includes(key) || [461, 10009].includes(e.keyCode);
    if (!arrow && !ok && !cancel) return;
    const el = current();
    const root = scope();
    if (
      el?.matches('textarea, input:not([type=range]), [contenteditable=true]') &&
      !cancel &&
      (!active || !['ArrowUp', 'ArrowDown'].includes(key))
    )
      return;
    if (el?.matches('select') && (ok || (!active && !cancel))) return;
    if (el?.matches('input[type=range]') && (key === 'ArrowLeft' || key === 'ArrowRight')) return;
    if (cancel && key === 'Escape' && (el?.closest('.stat[aria-expanded=true]') || root instanceof HTMLDialogElement))
      return;
    if (document.querySelector('.cinema, .rupture')) {
      if (arrow) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }
    enter();
    if (cancel) {
      if (e.repeat || back(root)) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }
    const valid = el && root.contains(el) && el.matches(controls) && available(el);
    if (ok && valid && key === 'Enter' && !e.repeat) return; // Native button and link activation.
    e.preventDefault();
    e.stopPropagation();
    if (ok && e.repeat) return;
    if (!valid) {
      restore();
      if (ok && current()?.matches('.press-key, .start-actions .primary-action')) current()?.click();
      return;
    }
    if (
      el.matches('.planet-start > button, .planet-carousel button') &&
      (key === 'ArrowLeft' || key === 'ArrowRight')
    ) {
      const buttons = document.querySelectorAll<HTMLButtonElement>('.planet-carousel button');
      buttons[key === 'ArrowLeft' ? 0 : 1]?.click();
      return;
    }
    if (ok) el.click();
    else move(el, candidates(root), key);
  }
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('focusin', (e) => {
    const el = e.target;
    if (!active || !(el instanceof HTMLElement)) return;
    if (el.matches('.choice')) choice = Math.max(0, Number(el.getAttribute('aria-keyshortcuts')) - 1);
    if (!el.matches(controls)) schedule();
  });
  document.addEventListener('pointerdown', leave, true);
  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') leave();
    },
    true,
  );
  window.addEventListener('resize', schedule);
}
