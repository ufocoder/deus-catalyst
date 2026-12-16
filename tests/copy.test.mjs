import test from 'node:test';
import assert from 'node:assert/strict';
import { decisionText } from '../src/game/observation.ts';
import { splitPrompt } from '../src/presentation.ts';
import { biologyRoutes } from '../src/scenarios/biology.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { novaSteps } from '../src/game/supernova.ts';

test('У каждой сцены есть описание и отдельный вопрос', () => {
  for (const route of [...Object.values(planetRoutes), ...Object.values(biologyRoutes), novaSteps]) {
    for (const step of route) {
      const { story, question } = splitPrompt(step.text);
      assert.ok(story.trim(), step.title);
      assert.notEqual(question, 'Как поступить?', step.title);
      assert.ok(question.endsWith('?'), step.title);
      for (const choice of step.choices) {
        assert.ok(choice.label.trim() && choice.note.trim(), step.title);
        assert.doesNotMatch(decisionText(choice), /\d|undefined/, step.title);
      }
    }
  }
});

test('Подпись о выборе сохраняет падеж и регистр, включая аббревиатуры', () => {
  for (const label of ['Гибкий слой слизи', 'На глинистых отмелях', 'РНК и пептиды', 'Сохранить воду']) {
    assert.equal(decisionText({ label, note: '' }), 'Твой выбор — «' + label + '».');
  }
  assert.equal(decisionText({ label: 'Не вмешиваться', note: '' }), 'На этот раз всё шло своим чередом.');
});
