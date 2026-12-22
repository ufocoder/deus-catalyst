import test from 'node:test';
import assert from 'node:assert/strict';
import ru from '../src/locales/ru.json' with { type: 'json' };
import en from '../src/locales/en.json' with { type: 'json' };
import zh from '../src/locales/zh.json' with { type: 'json' };
import { formatText } from '../src/locales/index.ts';
import { localizeProgress } from '../src/game/localizeProgress.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';

function fixture(d) {
  const { title, choice1 } = d.chemistry.planetBirth;
  const time = formatText(d.time.billions, { count: d === ru ? '7,891' : '7.891' });
  const history = [
    { text: formatText(d.createGame.journalStar, { star: d.stars.G.name, time }) },
    { text: formatText(d.createGame.journalPlanet, { planet: d.indicators.planetNames.rocky, orbit: 2 }) },
    { text: title + ' · ' + choice1.label + ' — ' + choice1.outcome, age: 24 },
    { text: d.createGame.chapter.cells, chapter: 'cells' },
    { text: formatText(d.neighbourEvents.pioneers, { species: d.species.singers }),
      disaster: d.hazards.catastrophe, legacy: d.regroup.title },
  ];
  return {
    language: d.prologue.storage.language,
    history, checkpoint: { number: 2, history: structuredClone(history) },
    origin: { star: { type: 'G', ...d.stars.G }, forecast: { planets: new Map([[2, 0.6]]) } },
    // These names deliberately coincide with dictionary entries.
    names: { planet: ru.tabs.planet },
    lineage: [{ choice: choice1.label, successor: { previousName: ru.species.singers } }],
    stats: { energy: 40 }, decisions: [0], age: 24,
    last: {
      label: choice1.label, note: choice1.outcome, event: title, mode: d.tabs.planet,
      changes: [d.indicators.stats.energy.short + ' 48 → 40'], deltas: [-8], duration: 24,
      advice: formatText(d.awakening.skillAdvice, { skill: d.awakening.intellect }),
    },
  };
}

for (const source of [ru, en, zh]) {
  for (const target of [ru, en, zh]) {
    if (source === target) continue;
    test('saved reports, journal and replay checkpoint ' + source.meta.numberLocale + ' → ' + target.meta.numberLocale, () => {
      const saved = fixture(source);
      localizeProgress(saved, [source], target);
      assert.deepEqual(saved, fixture(target));
    });
  }
}

test('untagged mixed-language saves keep unknown text, names and the original game state', () => {
  const saved = fixture(ru);
  delete saved.language;
  saved.last = fixture(en).last;
  const unknown = { text: 'Energy from an older release', age: 1 };
  saved.history.push(unknown);
  localizeProgress(saved, [ru, en], zh);
  const expected = fixture(zh);
  expected.history.push({ text: 'Energy from an older release', age: 1 });
  assert.deepEqual(saved, expected);
});

test('translate every early planet route and compound reports without losing stat changes', () => {
  const saved = fixture(ru);
  for (const route of Object.values(planetRoutes)) {
    for (const step of route) {
      for (const choice of step.choices) {
        saved.history.push({ text: step.title + ' · ' + choice.label + ' — ' + choice.note });
      }
    }
  }
  const note = d => d.chemistry.planetBirth.choice1.outcome + ' ' + formatText(d.turn.cold, { loss: 3 }) + '.';
  saved.last.note = note(ru);
  localizeProgress(saved, [ru], en);
  assert.equal(saved.last.note, note(en));
  for (const entry of saved.history) assert.doesNotMatch(entry.text, /[а-яё]/i);
  localizeProgress(saved, [en], zh);
  assert.equal(saved.last.note, note(zh));
  localizeProgress(saved, [zh], ru);
  assert.equal(saved.last.note, note(ru));
  for (const entry of saved.history) assert.doesNotMatch(entry.text, /\p{Script=Han}/u);
});

test('trial bonuses and skipped trials keep their meaning across language changes', () => {
  const data = fixture(ru);
  const records = d => ['membrane', 'senses', 'rescue', 'lesson'].flatMap(trial => [
    { trial, text: formatText(d.trials[trial].journal, { bonus: 4 }) },
    { trial, text: d.trials[trial].skipped },
  ]);
  data.history = records(ru);
  localizeProgress(data, [ru], en);
  assert.deepEqual(data.history, records(en));
  localizeProgress(data, [en], zh);
  assert.deepEqual(data.history, records(zh));
});
