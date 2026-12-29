import type { Way } from '../game/civilizations';
import { practiceFilm } from '../render/habitatFilm/practice';
import type { Mind } from '../game/mind';
import { learningFilm, learningCaption } from '../render/habitatFilm/learning';
import { discoveryFilm } from '../render/habitatFilm/discovery';
import { escapeFilm } from '../render/habitatFilm/escape';
import { escapeCaption } from '../game/creatureLife';
import { msg } from '../locales/index.ts';
import { feedingExample } from '../game/feedingLesson';
import { onCleanup, onMount } from 'solid-js';
import { filmSeconds, type Film } from '../game/films';
import type { SpecimenState } from '../render/specimen';
import { W, H } from '../render/habitatFilm/landscape';
import { lineage } from '../render/habitatFilm/lineage';
import { firstFlight } from '../render/habitatFilm/flight';
import { firstShore } from '../render/habitatFilm/shore';
import { evolutionFilm } from '../render/habitatFilm/evolution';
import { foundationFilm } from '../render/habitatFilm/foundation';
import { societyFilm } from '../render/habitatFilm/society';

export default function HabitatFilm(props: {
  scene: Film;
  mind?: Mind;
  way?: Way;
  specimen: SpecimenState;
  choices?: readonly number[];
  finish: () => void;
}) {
  let canvas!: HTMLCanvasElement;
  const scene = props.scene;
  const timeline = scene === 'lineage' ? 12 : scene === 'first-shore' || scene === 'first-flight' ? 10 : 0;
  const duration = filmSeconds[scene];
  onMount(() => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const specimen = props.specimen;
    function renderer() {
      switch (scene) {
        case 'insertion':
        case 'transit':
        case 'radio-scan':
          return discoveryFilm(ctx, scene);
        case 'alarm-call':
        case 'foraging':
        case 'signs':
        case 'passing-on':
          return learningFilm(ctx, specimen, scene, props.mind!);
        case 'escape': return escapeFilm(ctx, specimen);
        case 'lineage': return lineage(ctx, specimen);
        case 'first-shore': return firstShore(ctx, specimen);
        case 'first-flight': return firstFlight(ctx, specimen);
        case 'gathering':
        case 'sharing':
        case 'succession':
        case 'settling':
          return societyFilm(ctx, specimen, scene, props.choices!);
        case 'first-practice':
        case 'pact':
          return practiceFilm(ctx, specimen, scene, props.way!, props.choices!.at(-1)!);
        case 'harvest':
        case 'crossing':
        case 'beacons':
          return foundationFilm(ctx, specimen, scene, props.choices!.at(-1)!);
        default: return evolutionFilm(ctx, specimen, scene);
      }
    }
    const paint = renderer();
    const start = performance.now();
    let frame = -1;
    let request = 0;
    function tick(now: number) {
      const elapsed = Math.max(0, now - start) / 1000;
      if (elapsed >= duration) return props.finish();
      const next = Math.floor(elapsed * 30);
      if (next !== frame) {
        // Fit the full keyframe sequence into the in-game time limit.
        paint(timeline ? (elapsed * timeline) / duration : elapsed);
        frame = next;
      }
      request = requestAnimationFrame(tick);
    }
    request = requestAnimationFrame(tick);
    onCleanup(() => cancelAnimationFrame(request));
  });
  const share = msg.community.huntingRights;
  const answer = props.choices?.at(-1) ?? 0;
  const treaty = msg.culture.chapters.treaty;
  const caption = scene === 'insertion' || scene === 'transit' || scene === 'radio-scan'
    ? msg.habitatFilm[scene]
    : scene === 'first-practice' && props.way && props.way !== 'engineer'
    ? msg.practices[props.way].outcomes[answer]
    : scene === 'pact' ? [treaty.x, treaty.y, treaty.z][answer]
    : scene === 'sharing' ? [share.choice1, share.choice2, share.choice3][props.choices![2]].outcome
    : scene === 'escape' ? escapeCaption(props.specimen.biology).join(' · ')
    : props.mind && learningCaption(scene, props.mind);
  return (
    <>
    <canvas
      ref={canvas}
      class="habitat-film"
      width={W}
      height={H}
      role="img"
      aria-label={caption ?? (scene === 'imitation'
        ? `${feedingExample(props.specimen.home, props.specimen.biology)} ${msg.habitatFilm.imitation}`
        : msg.habitatFilm[scene])}
    />
    {caption && <div class="escape-caption">{caption}</div>}
    </>
  );
}
