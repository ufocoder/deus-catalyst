import type { Difficulty } from '../game/types';
import type { msg } from '../locales/index.ts';

export default function DifficultyButtons(props: {
  text: typeof msg.prologue;
  disabled?: boolean;
  onChoose: (difficulty: Difficulty) => void;
}) {
  return (
    <>
      <button type="button" class="primary-action" disabled={props.disabled} onClick={() => props.onChoose('normal')}>
        <span>{props.text.easy} <small>{props.text.hints}</small></span>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M7 14v-4H4V9H2V7H1V4h3v1h2v1h1v2h1V5h1V3h2V2h4v3h-1v2h-2v1H9v6z" />
        </svg>
      </button>
      <button type="button" class="primary-action" disabled={props.disabled} onClick={() => props.onChoose('hard')}>
        <span>{props.text.hard}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M7 1h2v2h2v2h1v3h1V6h1v6h-1v2h-2v1H9v-1h1v-3H9V9H8v2H7v1H6v2h1v1H5v-1H3v-2H2V8h1V6h1v2h1V6h1V4h1z" />
        </svg>
      </button>
    </>
  );
}
