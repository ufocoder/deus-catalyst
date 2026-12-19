import test from 'node:test';
import assert from 'node:assert/strict';
import { biologyRoutes } from '../src/scenarios/biology.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { evolutionRoutes } from '../src/scenarios/evolution.ts';
import { animationSubject, canBlendFrames, crisisMode, decisionMode, eventMode, eventSource, evolutionFocus, observationEra, lifeStage, mindMode, turnFocus } from '../src/game/observation.ts';

test('После защиты от вспышки фокус возвращается к существу, если нет новой угрозы', () => {
  const tabs = ['star', 'planet', 'creature'];
  for (const steps of Object.values(evolutionRoutes)) {
    const i = steps.findIndex(step => step.era === 'radiation');
    const flare = steps[i];
    assert.equal(eventSource(flare.era), 'star');
    const completed = decisionMode(2, flare.era, flare.view ?? 'planet');
    const focus = source => evolutionFocus(2, steps, i + 1, turnFocus(tabs, source, completed), 'star');
    assert.equal(focus(undefined), 'creature');
    assert.equal(focus('star'), 'star');
    assert.equal(focus('planet'), 'planet');
  }
  assert.equal(decisionMode(2, 'eruption', 'planet'), 'creature');
  assert.equal(decisionMode(2, 'comet', 'planet'), 'planet');
  assert.equal(decisionMode(1, 'radiation', 'planet'), 'star');
});

test('После решения виден его объект, пока новое событие не требует внимания', () => {
  for (const tabs of [
    ['star', 'planet', 'cell'], ['star', 'planet', 'creature'],
    ['Система', 'Планета', 'Существо', 'Группа', 'Поселение'],
    ['Система', 'Планета', 'Общины', 'Города'],
  ]) {
    for (const mode of tabs) {
      assert.equal(turnFocus(tabs, undefined, mode), mode);
      for (const event of tabs) assert.equal(turnFocus(tabs, event, mode), event);
    }
    assert.equal(turnFocus(tabs, undefined, 'недоступно'), undefined);
  }
  const steps = evolutionRoutes.rocky;
  assert.equal(evolutionFocus(2, steps, 29, 'creature', 'star'), 'creature');
  assert.equal(evolutionFocus(2, steps, 31, 'planet'), 'planet');
});

test('первое открытие клетки имеет приоритет даже перед угрозой в системе', () => {
  for (const steps of Object.values(planetRoutes)) {
    const turn = steps.findIndex(step => step.choices.some(c => c.label === 'Закрепить цепочки на минералах'));
    assert.ok(turn >= 0);
    for (const index of steps.keys()) {
      const unlock = index === turn + 1;
      assert.equal(evolutionFocus(1, steps, index), index > turn ? 'cell' : undefined);
      assert.equal(evolutionFocus(1, steps, index, undefined, 'planet'), index > turn ? 'cell' : 'planet');
      assert.equal(evolutionFocus(1, steps, index, 'star'), unlock ? 'cell' : 'star');
    }
    assert.equal(evolutionFocus(2, steps, turn + 1, 'planet'), 'planet');
  }
});

test('новость об уходе планеты не отвлекает от вопроса о размере колонии', () => {
  for (const steps of Object.values(evolutionRoutes)) {
    const index = steps.findIndex(step => step.title === 'Размер колонии');
    assert.ok(index > 0);
    assert.equal(evolutionFocus(2, steps, index, undefined, 'star'), 'cell');
    assert.equal(evolutionFocus(2, steps, index, undefined, 'planet'), 'cell');
    assert.equal(evolutionFocus(2, steps, index, 'star'), 'star');
    assert.equal(evolutionFocus(2, steps, index, 'planet', 'star'), 'planet');
    assert.equal(evolutionFocus(2, steps, index + 1), 'cell');
  }
});

test('предупреждение указывает на источник события независимо от предыдущего действия', () => {
  assert.equal(eventMode('radiation'), 'star');
  assert.equal(eventSource('radiation', undefined, true), 'star');
  assert.equal(eventSource('comet', { danger: true }), 'planet');
  assert.equal(eventSource('eruption'), 'planet');
  assert.equal(eventSource(undefined, { danger: true }), 'star');
  assert.equal(eventSource(undefined, { danger: true, tidal: true }), 'planet');
  assert.equal(eventSource(undefined, undefined, true), 'planet');
  assert.equal(eventSource(undefined, { danger: false }), undefined);
});

test('later episodes associate scarcity and crises with the relevant tab', () => {
  assert.equal(mindMode(1), 'Существо');
  assert.equal(mindMode(2), 'Группа');
  assert.equal(mindMode(20), 'Поселение');
  assert.equal(mindMode(20, true), 'Группа');
  assert.equal(crisisMode('storm'), 'Система');
  assert.equal(crisisMode('disaster'), 'Планета');
  assert.equal(crisisMode('war'), 'Города');
  assert.equal(crisisMode('blackout'), 'Города');
  assert.equal(crisisMode('coalition'), 'Общины');
  assert.equal(crisisMode(), undefined);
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

test('катастрофа не запускает полноэкранную анимацию после предыдущего решения', () => {
  assert.equal(animationSubject('cell', 'creature', 'biosphere'), 'creature');
  assert.equal(animationSubject('cell', 'cell', 'comet'), undefined);
  assert.equal(animationSubject('creature', 'creature', 'eruption'), undefined);
  assert.equal(animationSubject('creature', 'creature', 'radiation'), undefined);
});

test('выбор места обитания и накопление жировых запасов показывают существо', () => {
  for (const label of ['В перемешиваемой течениями воде', 'Накопление жировых запасов']) {
    const step = biologyRoutes.rocky.find(step => step.choices.some(choice => choice.label === label));
    assert.equal(step.view, 'creature', label);
  }
});

for (const [event, tab] of [['comet', 'planet'], ['eruption', 'planet'], ['radiation', 'star']]) {
  test(`эффект ${event} виден только на вкладке ${tab}`, () => {
    for (const view of ['star', 'planet', 'creature', 'cell']) {
      assert.equal(observationEra(event, view), view === tab ? event : 'biosphere');
    }
  });
}
