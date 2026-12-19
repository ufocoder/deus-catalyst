import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cellProfile, cellStage, competitionTurn, partnerTurn, attackTurn, divisionTurn, impulseTurn, cavityTurn, heartbeatTurn,
} from '../src/game/cellProfile.ts';
import { inheritedTraits } from '../src/game/turn.ts';
import { evolutionRoutes } from '../src/scenarios/evolution.ts';
import { cellLayout, foldOrder } from '../src/render/cellLayout.ts';

test('к моменту распределения ролей у колонии есть два отдельных слоя клеток', () => {
  const roles = evolutionRoutes.rocky.findIndex(step => step.title === 'Разделение ролей');
  assert.ok(roles > 0);
  for (let turn = roles; turn < 25; turn++) {
    const layout = cellLayout(turn);
    const inner = layout.filter(cell => cell.core);
    const outer = layout.filter(cell => !cell.core);
    assert.ok(inner.length >= 3 && outer.length > inner.length);
    assert.ok(inner.every(cell => cell.orbit > cell.radius && cell.orbit < outer[0].orbit));
    for (const layer of [inner, outer]) {
      assert.equal(new Set(layer.map(cell => cell.angle)).size, layer.length);
    }
  }
});

test('при образовании полости обе группы клеток переходят в складку без потерь', () => {
  const previous = cellLayout(cavityTurn - 1);
  assert.deepEqual([...foldOrder].sort((a, b) => a - b), previous.map((_, i) => i));
});

const first = Array.from('1121111111111112131111111', digit => Number(digit) - 1);
test('конкуренция начинается при появлении соседней линии на каждой планете', () => {
  for (const route of Object.values(evolutionRoutes)) {
    assert.equal(route[competitionTurn].title, 'Соседняя линия');
    assert.equal(route[competitionTurn].chapter, 2);
    assert.equal(route[competitionTurn].hazard, 'competition');
    assert.equal(cellStage(competitionTurn - 1), 0);
    assert.equal(cellStage(competitionTurn), 1);
  }
});
test('поглощение показывается на вопросе о симбиозе во втором эпизоде', () => {
  for (const route of Object.values(evolutionRoutes)) {
    assert.equal(route[partnerTurn].title, 'Партнёр внутри');
    assert.equal(route[partnerTurn].chapter, 2);
    assert.equal(route[partnerTurn].view, 'cell');
  }
});
test('сцены клеток совпадают с вопросами на всех типах планет', () => {
  const scenes = [
    [divisionTurn, 'Ритм деления'],
    [attackTurn, 'Общая граница', 'predator'],
    [impulseTurn, 'Передача импульса'],
    [cavityTurn, 'Внутренняя полость'],
    [heartbeatTurn, 'Общий ритм'],
  ];
  for (const route of Object.values(evolutionRoutes)) {
    for (const [turn, title, hazard] of scenes) {
      const step = route[turn];
      assert.equal(step.chapter, 2);
      assert.equal(step.view, 'cell');
      assert.equal(step.title, title);
      assert.equal(step.hazard, hazard);
    }
  }
});

const facts = (choices, traits = []) => Object.fromEntries(cellProfile(first, { choices, traits }).attributes);

test('the cell shows only acquired traits, from its first shell to DNA', () => {
  const forming = cellProfile(first.slice(0, 15));
  assert.deepEqual(forming.caption, ['Оболочка формируется']);
  assert.deepEqual(forming.attributes, [['Организация', 'Протоклетка']]);
  assert.deepEqual(cellProfile(first.slice(0, 16)).caption, ['Кристаллическая оболочка']);
  assert.deepEqual(cellProfile(first.slice(0, 17)).caption, ['Кристаллическая оболочка', 'РНК']);
  assert.deepEqual(cellProfile(first.slice(0, 22)).caption, ['Кристаллическая оболочка', 'ДНК']);
  const other = first.slice();
  other[15] = 0;
  other[21] = 2;
  other[22] = 1;
  other[23] = -1;
  const profile = cellProfile(other);
  assert.deepEqual(profile.caption, ['Липидная мембрана', 'РНК']);
  assert.equal(Object.fromEntries(profile.attributes)['Источник энергии'], 'Органика');
  assert.equal(Object.fromEntries(profile.attributes)['Частота мутаций'], undefined);
});

test('cell choices update existing traits and waiting preserves the last known value', () => {
  const choices = [];
  const decide = (title, option) => {
    const index = evolutionRoutes.rocky.findIndex(step => step.title === title);
    assert.ok(index >= 0);
    choices[index] = option;
    return facts(choices);
  };
  assert.equal(facts([])['Деление'], 'Надвое');
  assert.equal(decide('Ритм деления', 0)['Ритм деления'], 'Быстрый');
  assert.equal(facts(choices)['Деление'], undefined);
  assert.equal(decide('Граница клетки', -1)['Проницаемость'], 'Избирательная');
  assert.equal(decide('Граница клетки', 1)['Проницаемость'], 'Регулируемая');
  assert.equal(decide('Ориентация', 0)['Движение'], 'По следу пищи');
  assert.equal(decide('Партнёр внутри', -1)['Симбиоз'], undefined);
  assert.equal(decide('Партнёр внутри', 1)['Симбиоз'], 'Временный');
  assert.equal(decide('Совместное движение', 2)['Движение'], 'Дрейф');
});

test('organization follows the drawing and inherited protection comes from chapter one', () => {
  for (const [turn, label] of [[0, 'Одиночная клетка'], [5, 'Группа клеток'], [10, 'Группа клеток'],
    [11, 'Колония'], [16, 'Специализация клеток'], [20, 'Ткани']]) {
    assert.equal(facts(Array(turn).fill(-1))['Организация'], label);
  }
  const traits = inheritedTraits({ energy: 90, concentration: 90, stability: 90, complexity: 70 });
  assert.equal(facts([], traits)['Устойчивость'], 'К жаре и излучению');
  assert.equal(facts([], traits)['Защита'], 'Прочная оболочка');
  assert.equal(facts([])['Устойчивость'], undefined);
  const old = cellProfile(first, { choices: [1, 0], traits: [], legacy: true });
  assert.equal(Object.fromEntries(old.attributes)['Ритм деления'], undefined);
});
