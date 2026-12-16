import test from 'node:test';
import assert from 'node:assert/strict';
import { biologyRoutes } from '../src/scenarios/biology.ts';
import { animationSubject, canBlendFrames, crisisMode, eventMode, focusAfterTurn, lifeStage, mindMode } from '../src/game/observation.ts';

test('ordinary turns return to the subject of the completed decision', () => {
  for (const mode of ['star', 'planet', 'cell', 'creature']) {
    assert.equal(focusAfterTurn(mode, { influence: { danger: false } }), mode);
  }
});

test('a new emergency changes focus without reassigning the previous action', () => {
  const action = eventMode('radiation');
  assert.equal(action, 'star');
  assert.equal(focusAfterTurn(action, { era: 'eruption' }), 'planet');
  assert.equal(focusAfterTurn(action, {}), 'star');
  assert.equal(focusAfterTurn('creature', { era: 'comet', influence: { danger: true } }), 'creature');
  assert.equal(focusAfterTurn('planet', { era: 'radiation' }), 'star');
});

test('focus follows the source of a hazard', () => {
  for (const warning of [{ impact: true }, { planetWarning: true }, { influence: { tidal: true, danger: true } }]) {
    assert.equal(focusAfterTurn('planet', warning), 'planet');
  }
  assert.equal(focusAfterTurn('planet', { influence: { danger: true } }), 'star');
  assert.equal(focusAfterTurn('creature', { stellarWarning: true }), 'creature');
});

test('later episodes associate scarcity and crises with the relevant tab', () => {
  assert.equal(mindMode(1), 'Существо');
  assert.equal(mindMode(2), 'Группа');
  assert.equal(mindMode(20), 'Поселение');
  assert.equal(mindMode(20, true), 'Группа');
  assert.equal(crisisMode('storm'), 'Система');
  assert.equal(crisisMode('disaster'), 'Планета');
  assert.equal(crisisMode('war'), 'Города');
  assert.equal(crisisMode('council'), 'Общины');
});

test('переход к организму не накладывает клетку поверх новой формы', () => {
  for (const steps of Object.values(biologyRoutes)) {
    const first = steps.findIndex(step => step.view === 'creature');
    assert.ok(first > 0);
    assert.equal(lifeStage(steps, first - 1), 'cell');
    assert.equal(lifeStage(steps, first), 'creature');
    assert.equal(canBlendFrames('cell', 'creature'), false);
    for (let i = first; i < steps.length; i++) {
      assert.equal(lifeStage(steps, i), 'creature', steps[i].title);
    }
  }
});

test('после планетарного события показывается только текущая форма', () => {
  for (const mode of ['cell', 'creature']) {
    assert.equal(canBlendFrames('planet', mode), false);
    assert.equal(canBlendFrames(mode, mode), true);
    assert.equal(canBlendFrames(mode, 'planet'), true);
  }
});

test('обычный вопрос о планете не меняет объект анимации завершённого хода', () => {
  for (const life of ['cell', 'creature']) {
    assert.equal(animationSubject(life, life, 'biosphere'), life);
    assert.equal(animationSubject(life, life, 'ice'), life);
    assert.equal(animationSubject('planet', life, 'biosphere'), 'planet');
  }
  for (const steps of Object.values(biologyRoutes)) {
    for (let i = 1; i < steps.length; i++) {
      const completed = steps[i - 1].view;
      if (completed !== 'cell' && completed !== 'creature') continue;
      const life = lifeStage(steps, i);
      const next = steps[i];
      if (!next.era) assert.equal(animationSubject(completed, life, 'biosphere'), life, next.title);
    }
  }
});

test('эволюция меняет форму, а катастрофы получают собственный приоритет', () => {
  assert.equal(animationSubject('cell', 'creature', 'biosphere'), 'creature');
  assert.equal(animationSubject('cell', 'cell', 'comet'), 'planet');
  assert.equal(animationSubject('creature', 'creature', 'eruption'), 'planet');
  assert.equal(animationSubject('creature', 'creature', 'radiation'), undefined);
});

test('выбор места обитания и накопление жировых запасов показывают существо', () => {
  for (const label of ['В перемешиваемой течениями воде', 'Накопление жировых запасов']) {
    const step = biologyRoutes.rocky.find(step => step.choices.some(choice => choice.label === label));
    assert.equal(step.view, 'creature', label);
  }
});

test('life decisions keep focus despite the next environmental prompt', () => {
  for (const action of ['cell', 'creature']) {
    assert.equal(focusAfterTurn(action, { era: 'eruption', planetWarning: true }), action);
    assert.equal(focusAfterTurn(action, { impact: true }), 'planet');
  }
});
