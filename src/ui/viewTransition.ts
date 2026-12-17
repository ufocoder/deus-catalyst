// Only animate the incoming scene after a manual mode switch.
// Returning from a decision and automatic focus changes never trigger a click here.
export function viewTransition(panels: HTMLElement) {
  let pending = 0;
  let entrance: Animation | undefined;

  function cancel() {
    cancelAnimationFrame(pending);
    entrance?.cancel();
    entrance = undefined;
  }

  function switchView(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('.view-switch button[aria-pressed="false"], .home-world');
    if (!button) return;
    cancel();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const viewport = panels.querySelector<HTMLElement>('.viewport');
    if (!viewport) return;
    const fromSystem = viewport.classList.contains('system');
    const fromPlanet = !!viewport.querySelector('.planet:not(.system-map)');

    pending = requestAnimationFrame(() => {
      const scene = viewport.firstElementChild;
      if (!scene || !viewport.offsetWidth) return cancel();
      const toPlanet = fromSystem && scene.classList.contains('planet');
      const zoom = toPlanet || (fromPlanet && scene.classList.contains('specimen'));
      const duration = zoom ? 850 : 560;
      const scale = toPlanet ? 0.24 : zoom ? 0.42 : viewport.classList.contains('system') ? 1.55 : 0.8;
      entrance = scene.animate([
        { transform: `scale(${scale})`, opacity: toPlanet ? 1 : 0 },
        { transform: 'scale(1)', opacity: 1 },
      ], { duration, easing: 'ease-out' });
    });
  }

  panels.addEventListener('click', switchView, true);
  return {
    cancel,
    dispose() {
      panels.removeEventListener('click', switchView, true);
      cancel();
    },
  };
}
