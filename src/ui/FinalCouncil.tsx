import { ScienceText } from './Glossary';
import { For } from 'solid-js';
import { msg } from '../locales/index.ts';
import { ambition } from '../game/civilizations';
import type { Game } from '../game/createGame';
import Community from './Community';

export default function FinalCouncil({ game }: { game: Game }) {
  const fate = game.fate()!;
  const goal = msg.culture.destinies[ambition(fate)];
  return (
    <section class="legacy-screen first-cell discovery">
      <header class="cell-intro">
        <div class="eyebrow">{msg.culture.ways[fate.path].name}</div>
        <h1>{msg.council.title}</h1>
        <p><ScienceText text={msg.council.story} /></p>
      </header>
      <figure class="cell-portrait">
        <Community game={game} mind={game.heritage()!} social={game.community()?.choices} path={fate.path} final />
      </figure>
      <div class="cell-summary episode-actions">
        <button class="discovery-option" onClick={() => game.resolveFate()}>
          {goal.label}
        </button>
        <For each={game.futures()}>
          {(id) => (
            <button class="discovery-option" onClick={() => game.resolveFate(id)}>
              {msg.futures[id].action}
            </button>
          )}
        </For>
      </div>
    </section>
  );
}
