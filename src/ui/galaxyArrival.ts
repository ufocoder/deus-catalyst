import { animateSpark } from './firstSpark';

export function fromLanguagePicker() {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (!document.referrer || navigation?.type !== 'navigate') return false;
  const from = new URL(document.referrer);
  const home = new URL('../', location.href);
  return from.origin === home.origin && from.pathname.replace(/index\.html$/, '') === home.pathname;
}

// Align the two centres after layout. The existing galaxy keeps rotating beneath
// the fading spark, so there is no hand-off to a different frame at the end.
export function revealGalaxy(sky: HTMLCanvasElement, cover: HTMLElement) {
  const layer = document.createElement('div');
  layer.className = 'first-light';
  layer.setAttribute('aria-hidden', 'true');
  const spark = document.createElement('canvas');
  spark.className = 'spark-art';
  layer.append(spark);
  sky.after(layer);
  const stopSpark = animateSpark(spark);

  const start = spark.getBoundingClientRect();
  const end = sky.getBoundingClientRect();
  const heading = cover.querySelector('h1')!.getBoundingClientRect();
  const dy = end.top + end.height / 2 - start.top - start.height / 2;
  const titleOffset = start.top - parseFloat(getComputedStyle(layer).rowGap) - heading.bottom;
  const timing = { duration: 1600, easing: 'cubic-bezier(.42,0,.36,1)' };
  const moveTitle = cover.animate([
    { transform: 'translateY(' + titleOffset + 'px)' }, { transform: 'translateY(0)' },
  ], timing);
  // Keep the cores together for the entire glide. Independent opacity tracks
  // let the arms brighten before the spark fades, without a dark dip.
  const fade = spark.animate({
    transform: ['translateY(0)', `translateY(${dy}px)`],
    opacity: [1, .94, .55, .12, 0],
  }, timing);
  const expand = sky.animate({
    transform: [`translateY(${-dy}px)`, 'translateY(0)'],
    opacity: [0, .48, .9, 1, 1],
    maskSize: ['10% 10%', '45% 45%', '85% 85%', '160% 160%', '300% 300%'],
  }, timing);
  function removeSpark() {
    stopSpark();
    layer.remove();
  }
  fade.onfinish = removeSpark;
  return () => {
    removeSpark();
    moveTitle.cancel();
    fade.cancel();
    expand.cancel();
  };
}
