import { msg, formatText } from '../locales/index.ts';
import { projects } from '../game/horizons';
import type { Victory } from '../game/victory';
import type { SpecimenState } from './specimen';
import { paint } from './paint';

export type Portrait = Pick<SpecimenState, 'home' | 'chemistry' | 'biology' | 'intellect'>;

// A square snapshot for sharing the ending without exporting the game journal.
export function victoryCard(result: Victory, scene: HTMLCanvasElement, creature: Portrait) {
  const card = document.createElement('canvas');
  card.width = card.height = 1080;
  const c = card.getContext('2d')!;
  const center = card.width / 2;
  const sceneTop = 156;
  const sceneHeight = (card.width * scene.height) / scene.width;
  c.fillStyle = '#030609';
  c.fillRect(0, 0, card.width, card.height);
  c.imageSmoothingEnabled = false;
  c.drawImage(scene, 0, sceneTop, card.width, sceneHeight);
  const fade = c.createLinearGradient(0, sceneTop, 0, sceneTop + sceneHeight);
  fade.addColorStop(0, '#030609');
  fade.addColorStop(0.18, '#03060900');
  fade.addColorStop(0.72, '#03060900');
  fade.addColorStop(1, '#030609');
  c.fillStyle = fade;
  c.fillRect(0, sceneTop, card.width, sceneHeight);
  const portrait = document.createElement('canvas');
  portrait.width = portrait.height = 180;
  const ctx = portrait.getContext('2d')!;
  paint(
    ctx,
    {
      ...creature,
      title: result.species,
      kind: 'creature',
      stage: 10,
      phase: 4,
      solitary: true,
    },
    0,
  );
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(90, 90, 60, 90, 90, 90);
  mask.addColorStop(0, 'black');
  mask.addColorStop(1, 'transparent');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, 180, 180);
  const size = portrait.width * 2;
  c.drawImage(portrait, center - size / 2, 510, size, size);
  c.textAlign = 'center';
  function line(text: string, y: number, size: number, color: string) {
    c.fillStyle = color;
    c.font = `600 ${size}px system-ui, sans-serif`;
    c.fillText(text, center, y, card.width - 96);
  }
  line(msg.brand.title, 64, 32, '#80e6ac');
  line(result.ending ?? projects[result.horizon].title, 154, 76, '#f3f5f8');
  line(result.species, 918, 52, '#86dff6');
  line(formatText(msg.victoryCard.duration, { elapsed: result.elapsed }), 1008, 40, '#f3f5f8');
  return card.toDataURL('image/png');
}
