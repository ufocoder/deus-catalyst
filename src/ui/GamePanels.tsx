import { msg } from '../locales/index.ts';
import { createContext, createEffect, createSignal, on, onCleanup, onMount, type JSX } from 'solid-js';
import { fitPanels } from './panelLayout';
import { viewTransition } from './viewTransition';
import type { Report } from '../game/turnReport';

export const MobileDetailsSlot = createContext<(slot?: 'details' | 'lineage') => HTMLDivElement | undefined>();

export default function GamePanels(props: { turn?: Report; children: JSX.Element }) {
  const mobile = matchMedia('(max-width: 820px)');
  const [deciding, setDeciding] = createSignal(false);
  const [slot, setSlot] = createSignal<HTMLDivElement>();
  const [lineageSlot, setLineageSlot] = createSignal<HTMLDivElement>();
  const [compact, setCompact] = createSignal(mobile.matches);
  let panels!: HTMLDivElement;
  let next!: HTMLButtonElement;

  let transition: ReturnType<typeof viewTransition>;
  onMount(() => {
    transition = viewTransition(panels);
    onCleanup(transition.dispose);
    const fit = () => fitPanels(panels);
    const sizes = new ResizeObserver(fit);
    sizes.observe(panels);
    const changes = new MutationObserver(fit);
    changes.observe(panels, { subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ['open', 'aria-expanded'] });
    createEffect(() => { deciding(); fit(); });
    document.fonts.addEventListener('loadingdone', fit);
    onCleanup(() => {
      sizes.disconnect();
      changes.disconnect();
      document.fonts.removeEventListener('loadingdone', fit);
    });
  });

  function switchPanel(showQuestion: boolean) {
    transition.cancel();
    setDeciding(showQuestion);
    window.scrollTo(0, 0);
    const target = showQuestion ? panels.querySelector<HTMLElement>('.story-panel') : next;
    target?.focus({ preventScroll: true });
  }

  // A new report marks a completed choice, including repairs in the last episode.
  createEffect(on(() => props.turn, () => {
    if (mobile.matches && deciding()) switchPanel(false);
    else {
      transition.cancel();
      setDeciding(false);
    }
  }, { defer: true }));

  // Wide layouts show both panels. Remember the narrow panel until the turn changes.
  const resize = () => {
    transition.cancel();
    setCompact(mobile.matches);
  };
  mobile.addEventListener('change', resize);
  onCleanup(() => mobile.removeEventListener('change', resize));

  return (
    <div ref={panels} class="game-panels" classList={{ deciding: compact() && deciding() }}>
      <MobileDetailsSlot.Provider value={name => compact() ? (name === 'lineage' ? lineageSlot() : slot()) : undefined}>
        {props.children}
      </MobileDetailsSlot.Provider>
      <div class="decision-bar">
        <button class="back-to-world" onClick={() => switchPanel(false)}>
          <span aria-hidden="true">←</span> {msg.gamePanels.observe}</button>
        <div class="mobile-details" ref={setSlot} />
        <div class="mobile-details" ref={setLineageSlot} />
        <button ref={next} class="primary-action" onClick={() => switchPanel(true)}>{msg.gamePanels.act} <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
