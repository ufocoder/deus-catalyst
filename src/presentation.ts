import { msg, formatText } from './locales/index.ts';
// Fictional elapsed time, in millions of years. A crisis is brief compared with speciation.
const chemistry = [
  12, 26, 44, 8, 24, 15, 9, 6, 18, 12, 42, 27, 8, 65, 16, 25, 7, 21, 14, 53, 38, 72, 43, 29, 61,
];
const biology = [410, 335, 170, 82, 16, 96, 56, 38, 24, 12];

export function elapsedTime(index: number, stage?: number, phase?: number) {
  if (stage === undefined) return chemistry[index];
  if (!stage) return 0.1;
  return biology[stage - 1] * [0.34, 0.18, 0.24, 0.16, 0.08][phase ?? 0];
}

export function formatAge(millions: number) {
  const scale = millions >= 1000 ? 1000 : 1;
  const count = (millions / scale).toLocaleString(msg.meta.numberLocale, { maximumFractionDigits: scale === 1 ? 1 : 3 });
  return scale === 1 ? formatText(msg.time.millions, { count }) : formatText(msg.time.billions, { count });
}

export function splitPrompt(text: string) {
  const parts = text.match(/^(.*(?:[.!?](?=\s)|[。！？]))\s*([^.!?。！？]+[?？])$/);
  if (parts) return { story: parts[1], question: parts[2] };
  return /[?？]$/.test(text) ? { story: '', question: text } : { story: text, question: msg.presentation.question };
}

// Pixel silhouettes on a 16 × 16 grid.
export const symbols = {
  energy: 'M8 0h5L9 6h5L5 16l2-7H2z',
  concentration: 'M7 0h2v3h2v3h2v3h1v4h-2v2H4v-2H2V9h1V6h2V3h2zM5 9v3h3v-1H6V9z',
  complexity: 'M1 1h5v2h4V1h5v5h-5V5H6v1H5v4h1v1h4v-1h1V8h2v2h2v5h-5v-2H6v2H1v-5h2V6H1z',
  stability: 'M7 0h2v1h3v1h3v7h-2v3h-2v2H9v2H7v-2H5v-2H3V9H1V2h3V1h3zM8 3v10h1v-2h2V8h2V4h-3V3z',
  vitality: 'M3 2h4v2h2V2h4v2h2v5h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1V4h2z',
  mutability: 'M2 1h2v2h8V1h2v4h-2v2H9v2h3v2h2v4h-2v-2H4v2H2v-4h2V9h3V7H4V5H2zM5 5v1h6V5zM5 10v1h6v-1z',
  intellect: 'M5 1h6v2h2v2h2v4h-2v2h-2v2H5v-2H3V9H1V5h2V3h2zM5 14h6v2H5zM4 5v3h2V5z',
  ecosystem: 'M10 1h5v5h-1v3h-2v2H9v1H6l-3 3H1v-2l3-3V7h1V5h2V3h3zM6 9h2V7h2V5H8v2H6z',
};
