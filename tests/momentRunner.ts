import { createRoot } from 'solid-js';
import { createGame } from '../src/game/createGame';
import { initialPreview, walk, type Moment, type Scenario } from '../src/testing/moments';
export { catalogue } from '../src/testing/moments';

export function visit({ scenario, moment }: { scenario: Scenario; moment: Moment }) {
  return createRoot(dispose => {
    try {
      const game = createGame(initialPreview(scenario), undefined, 'hard', true);
      walk(game, scenario, moment);
      game.finishRehearsal();
      return {
        goal: game.goal(), failure: game.deathCause(), screen: game.screen(),
        active: game.trial() || game.rare()?.id || game.tradition() || 'step',
        call: game.history().find(e => e.tradition?.kind === 'call')?.tradition,
      };
    } finally { dispose(); }
  });
}
