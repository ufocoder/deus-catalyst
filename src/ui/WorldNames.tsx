import { For } from 'solid-js';
import type { Game } from '../game/createGame';
import { nameLimit, type Names } from '../game/names';
import { msg } from '../locales/index.ts';

export default function WorldNames(props: { game: Game; back: () => void }) {
  const copy = msg.naming;
  const keys = props.game.visibleNames();
  function save(form: HTMLFormElement) {
    const data = new FormData(form);
    const values: Partial<Names> = {};
    for (const key of keys) {
      const value = String(data.get(key) ?? '').trim();
      values[key] = value === props.game.defaultNames()[key] ? '' : value;
    }
    props.game.rename(values);
    props.back();
  }
  return (
    <form class="world-names" autocomplete="off" onSubmit={event => {
      event.preventDefault();
      save(event.currentTarget);
    }}>
      <p>{copy.hint}</p>
      <For each={keys}>{key => (
        <label>{copy.labels[key]}
          <input name={key} type="text" maxlength={nameLimit} spellcheck={false}
            value={props.game.names()[key]} placeholder={props.game.defaultNames()[key]} />
        </label>
      )}</For>
      <button type="submit">{copy.save}</button>
      <button type="button" onClick={props.back}>{copy.cancel}</button>
    </form>
  );
}
