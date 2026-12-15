import { createEffect, onCleanup } from 'solid-js';

export function Alert(props: { threat: string; title?: string }) {
  createEffect(() => {
    document.dispatchEvent(new Event('deus-alert'));
    const scene = document.querySelector('.play-screen .viewport');
    if (!scene || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const pulse = scene.animate([{filter:'brightness(1)'},{filter:'brightness(1.35) sepia(.55)'},{filter:'brightness(1)'}], 1100);
    onCleanup(() => pulse.cancel());
  });
  return <div class="threat" role="alert">⚠ {props.title || 'Критическое событие'} · Под угрозой {props.threat}</div>;
}
