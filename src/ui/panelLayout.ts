// The same slots are used on every turn. Measure only visible content, never
// the hidden prompt catalogue or a dialog opened by the player.
export function fitPanels(panels: HTMLElement) {
  const mobile = matchMedia('(max-width:820px)').matches;
  const height = panels.clientHeight - parseFloat(getComputedStyle(panels).paddingTop);
  if (!height) return;
  const world = panels.querySelector<HTMLElement>('.world-panel')!;
  const controls = panels.querySelector<HTMLElement>('.control-panel')!;
  const bar = panels.querySelector<HTMLElement>('.decision-bar')!;
  const scene = world.querySelector<HTMLElement>('.viewport');
  function fit(el: HTMLElement, available: number, min = .8) {
    el.style.removeProperty('zoom');
    const size = () => el.getBoundingClientRect().height;
    if (size() <= available) return;
    let scale = 1;
    for (let i=0; i<4 && scale>min; i++) {
      scale = Math.max(min, Math.floor(100*scale*Math.pow(available/size(),.65))/100);
      el.style.zoom = String(scale);
      if (size() <= available) break;
    }
  }
  if (world.offsetHeight && scene && !world.querySelector('details[open]')) {
    const room = height - bar.offsetHeight;
    world.style.maxHeight = room+'px';
    world.style.removeProperty('--notes-scale');
    // Keep an illustration even on the longest observations.
    if (world.scrollHeight > room+1) {
      for (const scale of ['.94', '.88', '.82']) {
        world.style.setProperty('--notes-scale',scale);
        if (world.scrollHeight <= room+1) break;
      }
    }
  }
  if (!controls.offsetHeight || controls.querySelector('[aria-expanded=true]')) return;
  const prompt = panels.querySelector<HTMLElement>('.active-prompt')!;
  const answers = controls.querySelector<HTMLElement>('.decision-area')!;
  const stats = controls.querySelector<HTMLElement>('.stats-row')!;
  const warning = controls.querySelector<HTMLElement>('.strategic-warning');
  const top = controls.getBoundingClientRect().top;
  fit(prompt, top - prompt.getBoundingClientRect().top - 5);
  const remaining = controls.clientHeight;
  const meters = mobile ? 106 : panels.closest('.civilization') ? 144 : 110;
  const reserve = Math.min(meters, remaining*.32);
  controls.style.setProperty('--meters',reserve+'px');
  if (warning) fit(warning, 46);
  const note = warning ? warning.getBoundingClientRect().height + 4 : 0;
  fit(answers, remaining - reserve - note - 2, .76);
  fit(stats, reserve-2, .76);
}
