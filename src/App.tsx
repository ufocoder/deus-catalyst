import { createSignal, Show } from 'solid-js';
import type { Difficulty } from './game/types';
import { readProgress } from './game/progress';
import Prologue from './ui/Prologue';
import { updated } from './ui/updateService';
import { UpdateStatus } from './ui/GameUpdate';

export default function App(props: { resumeOnLoad?: boolean }) {
  const [game, setGame] = createSignal<typeof import('./GameScreen')>();
  const [failed, setFailed] = createSignal(false);
  const saved = readProgress();
  const [start, setStart] = createSignal<Difficulty | 'resume' | undefined>((props.resumeOnLoad || updated === 'resume') && saved ? 'resume' : undefined);
  const mode = () => (game()?.preview.episode ? 'normal' : start());

  // Resolve the saved text before createGame starts its autosave effect.
  async function loadGame() {
    const module = await import('./GameScreen');
    if (saved && !module.preview.episode && saved.language !== document.documentElement.lang) {
      const { translateSavedGame } = await import('./game/localizeProgress');
      await translateSavedGame(saved);
    }
    return module;
  }

  loadGame()
    .then(
      (module) => setGame(module),
      () => setFailed(true),
    )
    .finally(() => document.getElementById('startup')?.remove());

  const [searching, setSearching] = createSignal(false);
  let findSystem: (() => void) | undefined;
  function search(next: () => void) {
    if (searching()) return;
    findSystem = next;
    setSearching(true);
  }
  function arrive(difficulty?: Difficulty) {
    findSystem?.();
    findSystem = undefined;
    if (difficulty) setStart(difficulty);
    setSearching(false);
  }
  return (
    <>
      <Prologue
        introText={game()?.introText}
        failed={failed()}
        resume={saved && (() => setStart('resume'))}
        started={!!mode()}
        searching={searching()}
        onArrival={arrive}
      />
      <Show when={game()?.introText.update}>{text => <UpdateStatus text={text()} />}</Show>
      <Show when={game()} keyed>
        {(module) => (
          <Show when={mode()} keyed>
            {(mode) => (
              <module.GameScreen
                saved={mode === 'resume' ? saved : undefined}
                difficulty={mode === 'resume' ? undefined : mode}
                searching={searching()}
                search={search}
              />
            )}
          </Show>
        )}
      </Show>
    </>
  );
}
