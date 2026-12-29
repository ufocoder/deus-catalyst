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
    // Separators sit in the flex gap, so hiding one cannot change line breaks.
    const facts = world.querySelectorAll<HTMLElement>('.scene-caption.scene-facts > span');
    facts.forEach((fact, i) => {
      fact.classList.toggle('starts-line', i > 0 && fact.offsetTop !== facts[i - 1].offsetTop);
    });
    const room = height - bar.offsetHeight;
    world.style.maxHeight = room+'px';
    world.style.removeProperty('--notes-scale');
    // First reclaim vertical gaps, then let unusually long notes
    // borrow room from the scene before reducing readability.
    delete world.dataset.tight;
    delete world.dataset.dense;
    const crowded = () => world.scrollHeight > room + 1;
    if (crowded()) world.dataset.dense = '';
    for (const scale of ['.94', '.88', '.82']) {
      if (!crowded()) break;
      world.style.setProperty('--notes-scale', scale);
    }
    if (crowded()) world.dataset.tight = '';
    if (crowded()) world.style.setProperty('--notes-scale', '.78');
  }
  if (!controls.offsetHeight || controls.querySelector('[aria-expanded=true]')) return;
  const prompt = panels.querySelector<HTMLElement>('.active-prompt')!;
  const answers = controls.querySelector<HTMLElement>('.decision-area')!;
  const stats = controls.querySelector<HTMLElement>('.stats-row')!;
  const warning = controls.querySelector<HTMLElement>('.strategic-warning');
  const top = controls.getBoundingClientRect().top;
  // Spend unused room on spacing before considering any text scaling.
  // Keep the prompt and the choices independent so a long story does not
  // compress a short list of answers (or vice versa).
  function space(el: HTMLElement, available: number, min: number) {
    el.style.removeProperty('zoom');
    if (mobile) {
      for (const density of ['roomy', 'regular']) {
        el.dataset.spacing = density;
        if (el.getBoundingClientRect().height <= available) return;
      }
    }
    delete el.dataset.spacing;
    fit(el, available, min);
  }
  space(prompt, top - prompt.getBoundingClientRect().top - 5, mobile ? .76 : .8);
  const remaining = controls.clientHeight;
  const meters = mobile ? Math.min(106, Math.max(96, height * .18)) : panels.closest('.civilization') ? 144 : 110;
  // Short phones need room for six actions. Keep the same track for every
  // turn, even when the current decision offers only two short answers.
  const compactCreature = mobile && height < 560 && panels.closest('[data-chapter="3"]');
  const shortCreature = !mobile && height < 575 && panels.closest('[data-chapter="3"]');
  const reserve = Math.min(meters, remaining*.32, compactCreature ? 82 : shortCreature ? 90 : Infinity);
  controls.style.setProperty('--meters',reserve+'px');
  if (warning) fit(warning, 46);
  const note = warning ? warning.getBoundingClientRect().height + 4 : 0;
  space(answers, remaining - reserve - note - 2, .76);
  fit(stats, reserve-2, .76);
}
