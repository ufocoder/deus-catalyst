import { For, type JSX } from 'solid-js';

// Let the browser size one grid cell from all variants at the current width.
// Only the active copy is visible and announced by assistive technology.
export default function StableText(props: { variants: readonly string[]; children: JSX.Element }) {
  return (
    <span class="stable-text">
      <For each={props.variants}>{text => <span aria-hidden="true">{text}</span>}</For>
      <span>{props.children}</span>
    </span>
  );
}
