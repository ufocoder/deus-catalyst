import test from 'node:test';
import assert from 'node:assert/strict';
import { biologyRoutes } from '../src/scenarios/biology.ts';
import { evolutionRoutes } from '../src/scenarios/evolution.ts';
import { animationSubject, canBlendFrames, crisisMode, decisionMode, eventMode, eventSource, cityMode, observationEra, lifeStage, mindMode, turnFocus } from '../src/game/observation.ts';

test('Угроза важнее открытия вкладки, новая вкладка важнее объекта вопроса только в момент открытия', () => {
  for (const tabs of [
    ['star', 'planet', 'cell'], ['star', 'planet', 'creature'],
    ['Система', 'Планета', 'Существо', 'Группа'],
    ['Система', 'Планета', 'Общины', 'Города'],
  ]) {
    const before = tabs.slice(0, -1);
    for (const subject of before) {
      for (const threat of tabs) {
        assert.equal(turnFocus(tabs, subject, threat, before), threat);
        assert.equal(turnFocus(tabs, subject, threat, tabs), threat);
      }
      assert.equal(turnFocus(tabs, subject, undefined, before), tabs.at(-1));
      assert.equal(turnFocus(tabs, subject, undefined, tabs), subject);
      assert.equal(turnFocus(tabs, subject), subject);
      assert.equal(turnFocus(tabs, subject, 'недоступно', tabs), subject);
    }
  }
  assert.equal(turnFocus(['star', 'planet', 'creature'], 'planet', undefined, ['star', 'planet', 'cell']), 'creature');
});

test('Объект предыдущего решения сохраняется для отчёта, но не перехватывает следующий вопрос', () => {
  assert.equal(decisionMode(2, 'radiation', 'planet'), 'creature');
  assert.equal(decisionMode(2, 'eruption', 'planet'), 'creature');
  assert.equal(decisionMode(2, 'comet', 'planet'), 'planet');
  assert.equal(decisionMode(1, 'radiation', 'planet'), 'star');
  for (const steps of Object.values(evolutionRoutes)) {
    const index = steps.findIndex(step => step.era === 'comet');
    assert.ok(index >= 0);
    assert.equal(turnFocus(['star', 'planet', 'creature'], steps[index + 1].view), 'creature');
    const colony = steps.find(step => step.title === 'Размер колонии');
    assert.equal(turnFocus(['star', 'planet', 'cell'], colony.view), 'cell');
  }
  assert.equal(mindMode(8), 'Группа');
  assert.equal(cityMode(2), 'Общины');
  for (const turn of [3, 6, 8, 12]) assert.equal(cityMode(turn), 'Города');
});

test('Стихийное бедствие открывает вкладку с его анимацией', () => {
  for (const hazard of ['tsunami', 'fracture', 'flood', 'vortex', 'lightning', 'meteor'])
    assert.equal(crisisMode('disaster', hazard), 'Города');
  assert.equal(crisisMode('disaster', 'eruption'), 'Планета');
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
  assert.equal(mindMode(20), 'Группа');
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
  for (const label of ['В перемешиваемой течениями воде', 'Накапливать жир в сытые дни']) {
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
