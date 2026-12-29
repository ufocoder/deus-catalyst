import { createSignal, onCleanup, onMount, Show } from 'solid-js';
import type { DiscoveryNotice } from '../game/collection';
import type { Game } from '../game/createGame';
import { msg } from '../locales/index.ts';
import { paint } from '../render/paint';
import { playEffect } from '../soundEffects';
import CollectionIcon from './CollectionIcon';
import { collectionIcon } from './collectionIcons';
import './discoveryToasts.css';

const duration = 4000;

function Thumbnail(p: { game: Game; item: DiscoveryNotice }) {
  const { biology, group, id, label } = p.item;
  if (!biology) return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
      <path data-entry={id} fill-rule="evenodd" d={collectionIcon(group, id)} />
    </svg>
  );
  let canvas!: HTMLCanvasElement;
  onMount(() => {
    paint(canvas.getContext('2d')!, {
      home: p.game.origin(), chemistry: p.game.decisions(), biology, title: label,
      kind: 'creature', stage: 4, phase: 0, intellect: 0, solitary: true, portrait: true,
    }, .8);
  });
  return <canvas ref={canvas} width="180" height="180" aria-hidden="true" />;
}

// One instance lasts for the whole queue, including interruptions by scenes and dialogs.
export default function DiscoveryToasts(p: {
  game: Game; item: DiscoveryNotice; open: (key: string) => void; next: () => void;
}) {
  const [blocked, setBlocked] = createSignal(true);
  let sounded = false;
  onMount(() => {
    const sync = () => setBlocked(document.hidden || !!document.querySelector('dialog[open]'));
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
    document.addEventListener('visibilitychange', sync);
    document.addEventListener('close', sync, true);
    sync();
    onCleanup(() => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      document.removeEventListener('close', sync, true);
    });
  });
  // Rare encounters have their own sound. Wait for the player's response.
  const ready = () => !blocked() && !p.game.panel() && !p.game.scene() && !p.game.motion.pending() && !p.game.rare();
  return <div class="discovery-live" aria-live="polite" aria-atomic="true">
    <Show when={ready() && p.item} keyed>{item => {
      onMount(() => {
        if (!sounded) {
          sounded = true;
          playEffect('collection');
        }
        const timer = window.setTimeout(p.next, duration);
        onCleanup(() => clearTimeout(timer));
      });
      return (
        <button type="button" class="discovery-toast" style={{ '--lifetime': duration + 'ms' }}
          aria-haspopup="dialog" onClick={() => p.open(item.key)}>
          <span class="discovery-thumb"><Thumbnail game={p.game} item={item} /></span>
          <span class="discovery-text">
            <span><CollectionIcon />{item.achieved ? msg.collection.achieved : msg.collection.toast}</span>
            <strong>{item.label}</strong>
          </span>
          <svg width="12" height="16" viewBox="0 0 12 16" aria-hidden="true">
            <path d="M3 2l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5" />
          </svg>
        </button>
      );
    }}</Show>
  </div>;
}
