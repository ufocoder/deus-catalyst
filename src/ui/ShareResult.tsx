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
  const filename = () => 'deus-' + props.horizon + '.png';

  function open() {
    setNotice('');
    setCard(victoryCard(props, props.artwork(), props.creature));
    dialog.showModal();
  }
  async function share(instagram = false) {
    if (typeof navigator.share !== 'function')
      return setNotice('Этот браузер не поддерживает отправку в приложения.');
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
        return setNotice('Этот браузер не поддерживает отправку картинок в Instagram.');
      await navigator.share(data);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        setNotice('Не удалось открыть меню отправки.');
    }
  }
  return (
    <>
      <button class="share-result" aria-haspopup="dialog" onClick={open}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
          <path d="M12 1h5v5h-5V5L6 8v2l6 3v-1h5v5h-5v-2l-6-3H1V6h5l6-3z" />
        </svg>
        Поделиться результатом
      </button>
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
          <h2 id="share-title">Поделиться результатом</h2>
          <button aria-label="Закрыть" onClick={() => dialog.close()}>
            ×
          </button>
        </header>
        <div class="journal-content">
          <div class="share-preview">
            <Show when={card()}>
              <img src={card()} alt={props.species + ' и финал игры'} />
            </Show>
            <div>{message()}</div>
          </div>
          <div class="share-options">
            <a href={'https://x.com/intent/tweet?text=' + text()} target="_blank" rel="noopener noreferrer">
              X (Twitter) ↗
            </a>
            <a
              href={'https://www.threads.com/intent/post?text=' + text()}
              target="_blank"
              rel="noopener noreferrer"
            >
              Threads ↗
            </a>
            <button onClick={() => share(true)} title="Выбери Instagram для отправки картинки">
              Instagram
            </button>
            <a
              href={'https://vk.com/share.php?url=' + encodeURIComponent(link) + '&comment=' + text()}
              target="_blank"
              rel="noopener noreferrer"
            >
              VK ↗
            </a>
            <button class="share-more" onClick={() => share()}>
              Другие приложения
            </button>
          </div>
          <div role="status">{notice()}</div>
        </div>
      </dialog>
    </>
  );
}
