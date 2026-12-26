import test from 'node:test';
import assert from 'node:assert/strict';
import { samples } from '../scripts/form-samples.mjs';
import { replayCommunity } from '../src/game/flightCheck.ts';
import { firstSettlement, foundationStory, settle, foundationBonuses } from '../src/game/foundation.ts';
import { civilizationStory, startFate } from '../src/game/civilizations.ts';
import { settlementPlan } from '../src/game/settlements.ts';
import { livingStrategies, foundationStrategy } from '../src/game/preview.ts';
import { msg } from '../src/locales/index.ts';
import { memoryNotes, rememberedTurns } from '../src/game/retrospective.ts';

const strategies = { ...livingStrategies, engineer: foundationStrategy };

test('Workshop choices carry exactly one point into every final path', () => {
  assert.equal(new Set(Object.values(msg.pioneers.inventions)).size, 46);
  for (const { home, cell, path, id, name } of samples) {
    const { mind, community, body } = replayCommunity(home, cell, path, name);
    const initial = firstSettlement(mind, community);
    const base = foundationStory(settlementPlan(home, body).medium, mind, initial.charter, name);
    for (const [way, strategy] of Object.entries(strategies)) {
      let town = initial;
      for (const key of strategy.slice(0, 9)) {
        town = settle(town, civilizationStory(base, mind, town), Number(key) - 1).next;
      }
      const story = civilizationStory(base, mind, town);
      assert.equal(town.way, way);
      assert.ok(story[9].workshop);
      assert.ok(story[9].story.toLowerCase().includes(msg.pioneers.inventions[id].toLowerCase()), id);
      assert.equal(settle(town, story, 3).next.workshop, undefined);
      const scores = state => way === 'engineer' ? foundationBonuses(state) : startFate(state, way, mind).scores;
      for (const choice of [0, 1, 2]) {
        const { next } = settle(town, story, choice);
        assert.equal(next.workshop, choice);
        const legacy = scores({ ...next, workshop: undefined });
        assert.deepEqual(scores(next).map((n, i) => n - legacy[i]).filter(Boolean), [1], id + ' ' + way);
      }
    }
  }
});

test('Retrospective skips missing stages and has six distinct musical themes', () => {
  assert.deepEqual(rememberedTurns([]), []);
  assert.deepEqual(rememberedTurns([{ heir: true }, {}]), [0, 1]);
  assert.deepEqual(rememberedTurns([{ cell: {} }, {}, {}, {}]), [0, 1, 3]);
  const themes = Object.keys(strategies).map(way => memoryNotes(way, [], [], 0));
  assert.ok(themes.flat().every(Number.isFinite));
  assert.equal(new Set(themes.map(notes => notes.join())).size, 6);
});
