import { formatText, msg } from '../locales/index.ts';
import type { EpisodeNumber } from './preview.ts';

const copy = msg.choiceContext;
// In the same order as the visible meters. Living civilizations keep settlement resources.
const contexts = {
  1: copy.chemistry, 2: copy.biology, 3: copy.biology, 4: copy.mind,
  5: copy.community, 6: copy.settlement, 7: copy.cities,
};

function sentence(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function discoveryContext(episode: EpisodeNumber, index: number, gain: number) {
  return gain > 0 ? sentence(contexts[episode][index][0]) : msg.rare.limit;
}

// Explain the main trade-off without listing every modifier or quantifying the outcome.
export function choiceContext(episode: EpisodeNumber, changes: readonly number[]) {
  const effects = changes.flatMap((delta, i) => delta
    ? [{ delta, text: contexts[episode][i][delta > 0 ? 0 : 1] }] : []);
  effects.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const gain = effects.find(e => e.delta > 0);
  const cost = effects.find(e => e.delta < 0);
  if (gain && cost) return sentence(formatText(copy.trade, { gain: gain.text, cost: cost.text }));
  if (effects.length > 1) return sentence(formatText(copy.pair, { first: effects[0].text, second: effects[1].text }));
  if (effects.length) return sentence(effects[0].text);
}

// Keep the specific cause where possible. A flare, a past decision or a full meter
// can cancel a benefit, reverse an effect or introduce a cost absent from the script.
export function turnContext(episode: EpisodeNumber, why: string | undefined, base: readonly number[], changes: readonly number[]) {
  const changed = changes.some((d, i) =>
    (d < 0 && base[i] >= 0) || (base[i] !== 0 && Math.sign(d) !== Math.sign(base[i])));
  if (why && !changed) return why;
  return choiceContext(episode, changes) ?? (changed ? copy.unchanged : why);
}
