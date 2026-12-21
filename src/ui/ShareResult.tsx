import { msg, formatText } from '../locales/index.ts';
import { createSignal, Show } from 'solid-js';
import { projectLink, victoryMessage, type Victory } from '../game/victory';
import { victoryCard, type Portrait } from '../render/victoryCard';

export default function ShareResult(
  props: Victory & { artwork: () => HTMLCanvasElement; creature: Portrait },
) {
  let dialog!: HTMLDialogElement;
  const [notice, setNotice] = createSignal('');
  const [card, setCard] = createSignal('');
  const link = projectLink(import.meta.env.VITE_PROJECT_URL || location.href);
  const message = () => victoryMessage(props, link);
  const text = () => encodeURIComponent(message());
  const filename = () => 'deus-' + (props.destiny ?? props.alternate ?? props.horizon) + '.png';

  function open() {
    setNotice('');
    setCard(victoryCard(props, props.artwork(), props.creature));
    dialog.showModal();
  }
  async function share(instagram = false) {
    if (typeof navigator.share !== 'function')
      return setNotice(msg.shareResult.unsupported);
    setNotice('');
    try {
      const data: ShareData = { text: message() };
      if (navigator.canShare) {
        const png = Uint8Array.from(atob(card().split(',')[1]), (byte) => byte.charCodeAt(0));
        const files = [new File([png], filename(), { type: 'image/png' })];
        if (navigator.canShare({ ...data, files })) data.files = files;
        else if (instagram && navigator.canShare({ files })) return await navigator.share({ files });
      }
      if (instagram && !data.files)
        return setNotice(msg.shareResult.instagramUnsupported);
      await navigator.share(data);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        setNotice(msg.shareResult.failed);
    }
  }
  return (
    <>
      <button class="share-result" aria-haspopup="dialog" onClick={open}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
          <path d="M12 1h5v5h-5V5L6 8v2l6 3v-1h5v5h-5v-2l-6-3H1V6h5l6-3z" />
        </svg>{msg.shareResult.title}</button>
      <dialog
        ref={dialog}
        class="final-log share-dialog"
        aria-labelledby="share-title"
        onClick={(e) => {
          if (e.target === dialog) dialog.close();
        }}
        onClose={() => setCard('')}
      >
        <header>
          <h2 id="share-title">{msg.shareResult.title}</h2>
          <button aria-label={msg.actions.close} onClick={() => dialog.close()}>
            ×
          </button>
        </header>
        <div class="journal-content">
          <div class="share-preview">
            <Show when={card()}>
              <img src={card()} alt={formatText(msg.shareResult.image, { species: props.species })} />
            </Show>
            <div>{message()}</div>
          </div>
          <div class="share-options">
            <a href={'https://x.com/intent/tweet?text=' + text()} target="_blank" rel="noopener noreferrer">{msg.shareResult.twitter}</a>
            <a
              href={'https://www.threads.com/intent/post?text=' + text()}
              target="_blank"
              rel="noopener noreferrer"
            >{msg.shareResult.threads}</a>
            <button onClick={() => share(true)} title={msg.shareResult.instagramHint}>{msg.shareResult.instagram}</button>
            <a
              href={'https://vk.com/share.php?url=' + encodeURIComponent(link) + '&comment=' + text()}
              target="_blank"
              rel="noopener noreferrer"
            >{msg.shareResult.vk}</a>
            <button class="share-more" onClick={() => share()}>{msg.shareResult.more}</button>
          </div>
          <div role="status">{notice()}</div>
        </div>
      </dialog>
    </>
  );
}
